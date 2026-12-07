import { useEffect, useState } from "react"

import { readNodesSnapshot, recordNodesSnapshot } from "./admin.ts"
import {
  cachedServers,
  fetchConfig,
  fetchHistory,
  fetchServers,
  historyWindow,
  mergeServer,
  toHistory,
  toNode,
  uuidOf,
  websocketUrl,
} from "./cfsm.ts"
import { whenStill } from "./still.ts"

export type Metrics = {
  uptime: number
  cpu: number
  load: [number, number, number]
  mem_total: number
  mem_used: number
  swap_total: number
  swap_used: number
  disk_total: number
  disk_used: number
  net_rx: number
  net_tx: number
  total_rx: number
  total_tx: number
  month_rx: number
  month_tx: number
  tcp: number
  udp: number
  procs: number
}

export type Node = {
  id: number
  name: string
  sort: number
  public: boolean
  online: boolean
  country: string
  group?: string
  public_remark?: string
  last_seen: number
  last_seen_ago?: number | null
  metrics: Metrics | null
  os: string
  kernel: string
  arch: string
  virt: string
  cpu_name: string
  cpu_cores: number
  mem_total: number
  swap_total: number
  disk_total: number
  agent_version: string
  price: number
  currency: string
  billing_cycle: string
  expires_at: string | null
  expires_in?: number | null
  traffic_limit: number
  traffic_mode: string
  traffic_reset_day: number
  traffic_base?: number
  total_rx: number
  total_tx: number
  month_rx: number
  month_tx: number
  month_used?: number
  month_start: string
  day_rx: number
  day_tx: number
  hostname?: string
  ip?: string
  remark?: string
}

export function groupsOf(nodes: Pick<Node, "group">[]): string[] {
  return [...new Set(nodes.map((n) => n.group ?? "").filter(Boolean))]
}

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

/** The status page's public endpoints, mapped onto CF-Server-Monitor's API. */
export async function api<T>(path: string): Promise<T> {
  try {
    if (path === "/me") {
      const config = await fetchConfig()
      return {
        authed: false,
        github: false,
        site_name: config.site_title || "Cloudflare Server Monitor",
        public_page: config.is_public !== false,
        history_days: 7,
      } as T
    }

    if (path === "/nodes") {
      const list = await fetchServers()
      return { nodes: list.map(toNode) } as T
    }

    const detail = path.match(/^\/nodes\/(\d+)\/metrics/)
    if (detail) {
      let uuid = uuidOf(Number(detail[1]))
      // A cached node list paints before /api/servers returns on a reload; the
      // UUID map is filled by that response, so wait for it instead of failing
      // the card's first history request.
      if (!uuid) {
        await fetchServers()
        uuid = uuidOf(Number(detail[1]))
      }
      if (!uuid) throw new ApiError(404, "找不到这个节点")
      const { hours } = historyWindow(path)
      const [rows, config] = await Promise.all([fetchHistory(uuid, hours), fetchConfig()])
      return toHistory(rows, config) as T
    }

    if (path.startsWith("/themes/") && path.endsWith("/config")) {
      const config = await fetchConfig()
      return (config.theme_options || {}) as T
    }
  } catch (error) {
    if (error instanceof ApiError) throw error
    const status = typeof (error as { status?: unknown }).status === "number" ? (error as { status: number }).status : 0
    const message = error instanceof Error ? error.message : "网络连接失败，稍后再试"
    throw new ApiError(status, status === 401 ? "需要登录后才能查看" : message)
  }

  throw new ApiError(404, `不支持的接口：${path}`)
}

export const SPEED_WINDOW = 10 * 60_000
type Speeds = Map<number, { rx: number; tx: number }>
export const speedHistory: { at: number; speeds: Speeds }[] = []

function trimSpeeds(now: number) {
  while (speedHistory.length && speedHistory[0].at < now - SPEED_WINDOW) speedHistory.shift()
}

export function sample(nodes: Node[], at = Date.now()) {
  const speeds: Speeds = new Map()
  for (const n of nodes) {
    if (n.online && n.metrics) speeds.set(n.id, { rx: n.metrics.net_rx, tx: n.metrics.net_tx })
  }
  speedHistory.push({ at, speeds })
  trimSpeeds(at)
}

export function throughput(ids: Iterable<number>): { at: number; rx: number; tx: number }[] {
  const wanted = [...ids]
  return speedHistory.map(({ at, speeds }) => {
    const total = { at, rx: 0, tx: 0 }
    for (const id of wanted) {
      const speed = speeds.get(id)
      if (speed) {
        total.rx += speed.rx
        total.tx += speed.tx
      }
    }
    return total
  })
}

const HISTORY_AT_ONCE = 2
const historyQueue: (() => void)[] = []
let historyRunning = 0
function historyPump() {
  while (historyRunning < HISTORY_AT_ONCE && historyQueue.length) {
    historyRunning++
    historyQueue.shift()!()
  }
}

export function history<T>(path: string, priority = false, attempt = 0): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const run = () => {
      api<T>(path)
        .then(resolve, (e: unknown) => {
          if (e instanceof ApiError && e.status === 503 && attempt < 3) {
            setTimeout(() => history<T>(path, priority, attempt + 1).then(resolve, reject), 1500 * (attempt + 1))
          } else reject(e)
        })
        .finally(() => {
          historyRunning--
          historyPump()
        })
    }
    if (priority) historyQueue.unshift(run)
    else historyQueue.push(run)
    historyPump()
  })
}

/** A malformed report must not remove every other node from the page. */
export function safeNodes(nodes: Node[]): Node[] {
  const number = (v: unknown) => typeof v === "number" && Number.isFinite(v) && v >= 0
  const fields = [
    "uptime", "cpu", "mem_total", "mem_used", "swap_total", "swap_used", "disk_total", "disk_used",
    "net_rx", "net_tx", "total_rx", "total_tx", "month_rx", "month_tx", "tcp", "udp", "procs",
  ] as const
  return nodes.map((node) => {
    const m = node.metrics
    return !m || (fields.every((key) => number(m[key])) && Array.isArray(m.load) && m.load.length === 3 && m.load.every(number))
      ? node
      : { ...node, metrics: null }
  })
}

function same(a: unknown, b: unknown, depth = 2): boolean {
  if (Object.is(a, b)) return true
  if (!depth || typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false
  if (Array.isArray(a) !== Array.isArray(b)) return false
  const keys = Object.keys(a)
  if (keys.length !== Object.keys(b).length) return false
  return keys.every((k) => same((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], depth - 1))
}

/** Keeps unchanged cards' node objects, so a live push redraws only what moved. */
export function reuseNodes(previous: Map<number, Node>, next: Node[]): Node[] {
  return next.map((node) => {
    const old = previous.get(node.id)
    return old && same(old, node) ? old : node
  })
}

/**
 * CF-Server-Monitor pushes incremental samples over /api/ws, unlike the
 * snapshot-per-frame stream this theme was written for. The adapter merges each
 * sample into the cached server object and publishes the whole list on a short
 * timer, which is the contract the components already understand.
 */
export function useNodes() {
  const [nodes, setNodes] = useState<Node[] | null>(() => {
    const cached = readNodesSnapshot<Node>()
    if (!cached) return null
    const safe = safeNodes(cached)
    if (speedHistory.length === 0) sample(safe)
    return safe
  })
  const [error, setError] = useState<string | null>(null)
  const [closed] = useState(false)

  useEffect(() => {
    let stopped = false
    let socket: WebSocket | null = null
    let poll: ReturnType<typeof setInterval> | null = null
    let retry: ReturnType<typeof setTimeout> | null = null
    let silent: ReturnType<typeof setTimeout> | null = null
    let flush: ReturnType<typeof setTimeout> | null = null
    let previous = new Map<number, Node>()
    let ids: string[] = []
    let saved = false
    let unsaved: Node[] | null = null

    const save = () => {
      if (!saved) return
      if (unsaved) recordNodesSnapshot(unsaved)
      unsaved = null
    }

    const publish = () => {
      if (stopped) return
      const list = cachedServers().map(toNode)
      const safe = reuseNodes(previous, safeNodes(list))
      previous = new Map(safe.map((node) => [node.id, node]))
      sample(safe)
      if (!saved) {
        saved = true
        recordNodesSnapshot(safe)
      } else {
        unsaved = safe
      }
      whenStill("nodes", () => {
        setNodes(safe)
        setError(null)
      })
    }

    const schedule = () => {
      if (flush) return
      flush = setTimeout(() => {
        flush = null
        publish()
      }, 400)
    }

    const fetchOnce = async () => {
      try {
        const list = await fetchServers()
        ids = list.map((server) => server.id)
        if (stopped) return false
        publish()
        return true
      } catch (e) {
        if (!stopped) setError(e instanceof Error ? e.message : "网络连接失败，稍后再试")
        return false
      }
    }

    const startPolling = () => {
      poll ??= setInterval(() => {
        if (!document.hidden) void fetchOnce()
      }, 5000)
    }

    const connect = () => {
      if (stopped || !ids.length) return
      let opened: WebSocket
      try {
        opened = new WebSocket(websocketUrl())
      } catch {
        startPolling()
        return
      }
      socket = opened
      const watch = () => {
        if (silent) clearTimeout(silent)
        silent = setTimeout(() => {
          opened.close()
        }, 20_000)
      }
      watch()
      opened.onopen = () => {
        opened.send(JSON.stringify({ type: "subscribe", scope: "all", ids }))
        if (poll) {
          clearInterval(poll)
          poll = null
        }
      }
      opened.onmessage = (event) => {
        watch()
        try {
          const message = JSON.parse(String(event.data)) as {
            type?: string
            updates?: Array<{
              serverId: string
              samples?: Array<{ data?: Record<string, unknown>; payload?: Record<string, unknown>; metrics?: Record<string, unknown> }>
            }>
          }
          if (message.type !== "batchUpdate" || !Array.isArray(message.updates)) return
          for (const update of message.updates) {
            for (const sample of update.samples || []) {
              const patch = sample.data || sample.payload || sample.metrics
              if (patch) mergeServer(update.serverId, patch)
            }
          }
          schedule()
        } catch (e) {
          console.warn("live frame dropped:", e)
        }
      }
      opened.onerror = () => opened.close()
      opened.onclose = () => {
        if (silent) clearTimeout(silent)
        silent = null
        socket = null
        if (stopped) return
        startPolling()
        retry = setTimeout(connect, 5000)
      }
    }

    const resume = () => {
      void fetchOnce().then((ok) => {
        if (ok) connect()
        else {
          startPolling()
          retry = setTimeout(resume, 5000)
        }
      })
    }

    const visibility = () => {
      if (document.hidden) {
        save()
        if (socket) {
          socket.onclose = null
          socket.close()
          socket = null
        }
        if (poll) clearInterval(poll)
        if (retry) clearTimeout(retry)
        if (silent) clearTimeout(silent)
        if (flush) clearTimeout(flush)
        poll = retry = silent = flush = null
      } else {
        resume()
      }
    }

    document.addEventListener("visibilitychange", visibility)
    addEventListener("pagehide", save)
    resume()

    return () => {
      stopped = true
      document.removeEventListener("visibilitychange", visibility)
      removeEventListener("pagehide", save)
      save()
      if (socket) {
        socket.onclose = null
        socket.close()
      }
      if (poll) clearInterval(poll)
      if (retry) clearTimeout(retry)
      if (silent) clearTimeout(silent)
      if (flush) clearTimeout(flush)
    }
  }, [])

  return { nodes, error, closed }
}
