import type { Metrics, Node } from "./api"

/**
 * The slice of CF-Server-Monitor this theme reads. Kept deliberately small:
 * /api/config, /api/servers, /api/server and /api/history/all are public on a
 * public site, and the WebSocket carries the same server objects as the REST
 * list.
 */
export type CfsmConfig = {
  version?: string
  is_public?: boolean
  site_title?: string
  custom_ct_name?: string
  custom_cu_name?: string
  custom_cm_name?: string
  custom_bd_name?: string
  node_1_name?: string
  node_2_name?: string
  node_3_name?: string
  node_4_name?: string
  theme_options?: Record<string, unknown>
  latency_window?: { points?: number; hours?: number }
}

export type CfsmServer = {
  id: string
  name?: string
  server_group?: string
  region?: string
  tags?: string
  price?: string | number
  billing_cycle?: string
  currency?: string
  expire_date?: string
  traffic_limit?: string | number
  traffic_calc_type?: string
  reset_day?: number
  report_interval?: number
  is_hidden?: string
  sort_order?: number
  cpu?: number
  load_avg?: string
  net_in_speed?: number
  net_out_speed?: number
  net_rx?: number
  net_tx?: number
  net_rx_monthly?: number
  net_tx_monthly?: number
  processes?: number
  tcp_conn?: number
  udp_conn?: number
  ping_ct?: number | null | false
  ping_cu?: number | null | false
  ping_cm?: number | null | false
  ping_bd?: number | null | false
  ping_node_1?: number | null | false
  ping_node_2?: number | null | false
  ping_node_3?: number | null | false
  ping_node_4?: number | null | false
  loss_ct?: number | null | false
  loss_cu?: number | null | false
  loss_cm?: number | null | false
  loss_bd?: number | null | false
  loss_node_1?: number | null | false
  loss_node_2?: number | null | false
  loss_node_3?: number | null | false
  loss_node_4?: number | null | false
  ram_total?: number
  ram_used?: number
  swap_total?: number
  swap_used?: number
  disk_total?: number
  disk_used?: number
  cpu_cores?: number
  cpu_info?: string
  gpu_info?: string | Array<{ id: string; name: string; info: number | null }>
  arch?: string
  os?: string
  kernel_version?: string
  boot_time?: string | number
  last_updated?: number
  timestamp?: number
  agent_version?: string
  [key: string]: unknown
}

export type CfsmHistoryRow = CfsmServer & {
  timestamp: number
  disk?: {
    read_bps: number
    write_bps: number
    read_iops: number
    write_iops: number
    await_ms: number
    util: number
  }
}

type Probe = { id: number; key: string; name: string; lossKey: string }

const MB = 1024 * 1024
const GB = 1024 * 1024 * 1024
const ONLINE_MS = 5 * 60_000

const DEFAULTS: CfsmConfig = {
  is_public: true,
  site_title: "Cloudflare Server Monitor",
  custom_ct_name: "电信",
  custom_cu_name: "联通",
  custom_cm_name: "移动",
  custom_bd_name: "BGP",
  node_1_name: "Node 1",
  node_2_name: "Node 2",
  node_3_name: "Node 3",
  node_4_name: "Node 4",
  theme_options: {},
}

let configPromise: Promise<CfsmConfig> | null = null
const servers = new Map<string, CfsmServer>()
const idByUuid = new Map<string, number>()
const uuidById = new Map<number, string>()

function timeout(ms: number) {
  return AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined
}

async function getJson<T>(path: string, ms = 45_000): Promise<T> {
  const res = await fetch(path, {
    credentials: "same-origin",
    signal: timeout(ms),
    headers: { Accept: "application/json" },
  })
  if (!res.ok) {
    const text = res.headers.get("content-type")?.includes("application/json")
      ? await res.json().catch(() => null)
      : await res.text().catch(() => "")
    const message =
      (text && typeof text === "object" && "error" in text && String((text as { error?: unknown }).error)) ||
      (typeof text === "string" && text.trim()) ||
      `HTTP ${res.status}`
    const error = new Error(message) as Error & { status?: number }
    error.status = res.status
    throw error
  }
  return res.json() as Promise<T>
}

export function fetchConfig(force = false): Promise<CfsmConfig> {
  if (!configPromise || force) {
    configPromise = getJson<CfsmConfig>("/api/config", 20_000)
      .then((config) => ({ ...DEFAULTS, ...config, theme_options: config?.theme_options || {} }))
      .catch(() => DEFAULTS)
  }
  return configPromise
}

/** FNV-1a over the UUID: stable across reloads, so a detail URL survives one. */
function hashId(uuid: string): number {
  let h = 2166136261
  for (let i = 0; i < uuid.length; i++) {
    h ^= uuid.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  let id = h >>> 0
  if (id === 0) id = 1
  while (uuidById.has(id) && uuidById.get(id) !== uuid) {
    id = (id + 1) >>> 0 || 1
  }
  return id
}

export function registerServer(server: CfsmServer): number {
  if (!server?.id) return 0
  servers.set(server.id, server)
  let id = idByUuid.get(server.id)
  if (id === undefined) {
    id = hashId(server.id)
    idByUuid.set(server.id, id)
    uuidById.set(id, server.id)
  }
  return id
}

export function idOf(uuid: string): number | undefined {
  return idByUuid.get(uuid)
}

export function uuidOf(id: number): string | undefined {
  return uuidById.get(id)
}

export function cachedServers(): CfsmServer[] {
  return [...servers.values()]
}

export function mergeServer(uuid: string, patch: Partial<CfsmServer>): CfsmServer | undefined {
  const current = servers.get(uuid)
  if (!current) return undefined
  const next = { ...current, ...patch }
  servers.set(uuid, next)
  return next
}

export async function fetchServers(): Promise<CfsmServer[]> {
  const data = await getJson<{ servers?: CfsmServer[] }>("/api/servers", 60_000)
  const list = Array.isArray(data?.servers) ? data.servers : []
  servers.clear()
  for (const server of list) registerServer(server)
  return list
}

export async function fetchServer(uuid: string): Promise<CfsmServer> {
  const server = await getJson<CfsmServer>(`/api/server?id=${encodeURIComponent(uuid)}`, 30_000)
  registerServer(server)
  return server
}

export async function fetchHistory(uuid: string, hours: number): Promise<CfsmHistoryRow[]> {
  const safeHours = [0.167, 0.5, 1, 6, 12, 24, 48, 96, 168].includes(hours) ? hours : 24
  const rows = await getJson<CfsmHistoryRow[]>(
    `/api/history/all?id=${encodeURIComponent(uuid)}&hours=${safeHours}`,
    45_000,
  )
  return Array.isArray(rows) ? rows : []
}

function number(value: unknown, fallback = 0): number {
  const n = typeof value === "number" ? value : Number(value)
  return Number.isFinite(n) ? n : fallback
}

function priceOf(value: unknown): number {
  const n = typeof value === "number" ? value : Number.parseFloat(String(value ?? ""))
  return Number.isFinite(n) && n > 0 ? n : 0
}

function currencyCode(value: unknown): string {
  const raw = String(value ?? "").trim()
  if (!raw) return "CNY"
  const symbols: Record<string, string> = {
    "¥": "CNY",
    "￥": "CNY",
    "$": "USD",
    "US$": "USD",
    "HK$": "HKD",
    "€": "EUR",
    "£": "GBP",
    "JP¥": "JPY",
    "円": "JPY",
  }
  if (symbols[raw]) return symbols[raw]
  if (/^[A-Za-z]{3}$/.test(raw)) return raw.toUpperCase()
  return raw
}

function cycleName(value: unknown): string {
  const raw = String(value ?? "").trim().toLowerCase()
  const map: Record<string, string> = {
    month: "monthly",
    monthly: "monthly",
    quarter: "quarterly",
    quarterly: "quarterly",
    half_year: "semiannual",
    semiannual: "semiannual",
    year: "yearly",
    yearly: "yearly",
    two_year: "biennial",
    biennial: "biennial",
    three_year: "triennial",
    triennial: "triennial",
    once: "once",
  }
  return map[raw] || raw
}

function trafficMode(value: unknown): string {
  const raw = String(value ?? "").trim().toLowerCase()
  return ({ total: "sum", sum: "sum", dl: "down", down: "down", ul: "up", up: "up", max: "max" } as Record<string, string>)[raw] || "sum"
}

/** CF-Server-Monitor stores quota in GB; the theme counts bytes. */
function quotaBytes(value: unknown): number {
  if (typeof value === "number") return Math.max(0, value) * GB
  const raw = String(value ?? "").trim()
  if (!raw) return 0
  const match = raw.match(/^([\d.]+)\s*(B|KB|MB|GB|TB|PB)?$/i)
  if (!match) return 0
  const n = Number(match[1])
  if (!Number.isFinite(n)) return 0
  const unit = (match[2] || "GB").toUpperCase()
  const factors: Record<string, number> = { B: 1, KB: 1024, MB: MB, GB, TB: 1024 * GB, PB: 1024 * 1024 * GB }
  return Math.max(0, n) * (factors[unit] ?? GB)
}

function monthStart(resetDay: unknown): string {
  const day = Math.min(28, Math.max(1, number(resetDay, 1)))
  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth(), day)
  if (start.getTime() > now.getTime()) start.setMonth(start.getMonth() - 1)
  return `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}-${String(start.getDate()).padStart(2, "0")}`
}

function daysUntil(value: unknown): number | null {
  const text = String(value ?? "").trim()
  if (!text) return null
  const target = new Date(`${text}T00:00:00`).getTime()
  if (Number.isNaN(target)) return null
  return Math.ceil((target - Date.now()) / 86_400_000)
}

function pingProbes(config: CfsmConfig): Probe[] {
  return [
    { id: 1, key: "ct", name: config.custom_ct_name || "电信", lossKey: "loss_ct" },
    { id: 2, key: "cu", name: config.custom_cu_name || "联通", lossKey: "loss_cu" },
    { id: 3, key: "cm", name: config.custom_cm_name || "移动", lossKey: "loss_cm" },
    { id: 4, key: "bd", name: config.custom_bd_name || "BGP", lossKey: "loss_bd" },
    { id: 5, key: "node_1", name: config.node_1_name || "Node 1", lossKey: "loss_node_1" },
    { id: 6, key: "node_2", name: config.node_2_name || "Node 2", lossKey: "loss_node_2" },
    { id: 7, key: "node_3", name: config.node_3_name || "Node 3", lossKey: "loss_node_3" },
    { id: 8, key: "node_4", name: config.node_4_name || "Node 4", lossKey: "loss_node_4" },
  ]
}

function metricsOf(server: CfsmServer): Metrics | null {
  if (!server || typeof server.cpu !== "number" || !Number.isFinite(server.cpu)) return null
  const load = String(server.load_avg || "")
    .trim()
    .split(/\s+/)
    .map((v) => number(v))
  const boot = number(server.boot_time)
  return {
    uptime: boot > 0 ? Math.max(0, (Date.now() - boot) / 1000) : 0,
    cpu: server.cpu,
    load: [load[0] || 0, load[1] || 0, load[2] || 0],
    mem_total: number(server.ram_total) * MB,
    mem_used: number(server.ram_used) * MB,
    swap_total: number(server.swap_total) * MB,
    swap_used: number(server.swap_used) * MB,
    disk_total: number(server.disk_total) * MB,
    disk_used: number(server.disk_used) * MB,
    net_rx: number(server.net_in_speed),
    net_tx: number(server.net_out_speed),
    total_rx: number(server.net_rx),
    total_tx: number(server.net_tx),
    month_rx: number(server.net_rx_monthly),
    month_tx: number(server.net_tx_monthly),
    tcp: number(server.tcp_conn),
    udp: number(server.udp_conn),
    procs: number(server.processes),
  }
}

function monthUsage(server: CfsmServer): number {
  const rx = number(server.net_rx_monthly)
  const tx = number(server.net_tx_monthly)
  switch (trafficMode(server.traffic_calc_type)) {
    case "down":
      return rx
    case "up":
      return tx
    case "max":
      return Math.max(rx, tx)
    default:
      return rx + tx
  }
}

/** A CF-Server-Monitor server as the node this theme's components expect. */
export function toNode(server: CfsmServer): Node {
  const id = registerServer(server)
  const last = number(server.last_updated ?? server.timestamp)
  const metrics = metricsOf(server)
  return {
    id,
    name: String(server.name || server.id),
    sort: number(server.sort_order),
    public: true,
    online: last > 0 && Date.now() - last < ONLINE_MS,
    country: String(server.region || "").toUpperCase(),
    group: String(server.server_group || "").trim() || undefined,
    public_remark: String(server.tags || "").trim() || undefined,
    last_seen: last > 0 ? last / 1000 : 0,
    last_seen_ago: last > 0 ? Math.max(0, (Date.now() - last) / 1000) : null,
    metrics,
    os: String(server.os || ""),
    kernel: String(server.kernel_version || ""),
    arch: String(server.arch || ""),
    virt: "",
    cpu_name: String(server.cpu_info || ""),
    cpu_cores: number(server.cpu_cores),
    mem_total: number(server.ram_total) * MB,
    swap_total: number(server.swap_total) * MB,
    disk_total: number(server.disk_total) * MB,
    agent_version: String(server.agent_version || ""),
    price: priceOf(server.price),
    currency: currencyCode(server.currency),
    billing_cycle: cycleName(server.billing_cycle),
    expires_at: String(server.expire_date || "").trim() || null,
    expires_in: daysUntil(server.expire_date),
    traffic_limit: quotaBytes(server.traffic_limit),
    traffic_mode: trafficMode(server.traffic_calc_type),
    traffic_reset_day: number(server.reset_day, 1),
    traffic_base: 1024,
    total_rx: number(server.net_rx),
    total_tx: number(server.net_tx),
    month_rx: number(server.net_rx_monthly),
    month_tx: number(server.net_tx_monthly),
    month_used: monthUsage(server),
    month_start: monthStart(server.reset_day),
    // CF-Server-Monitor keeps monthly and lifetime counters; it has no daily
    // counter to read without a history query, so the today line stays at zero.
    day_rx: 0,
    day_tx: 0,
    remark: String(server.tags || "").trim() || undefined,
  }
}

export type WinterPingPoint = {
  task_id: number
  ts: number
  latency: number | null
  band?: [number, number]
  loss?: number
}

export type WinterHistory = {
  metrics: Array<{
    ts: number
    cpu: number
    mem_used: number
    disk_used: number
    net_rx: number
    net_tx: number
    swap_used?: number
    tcp?: number
    udp?: number
    procs?: number
  }>
  ping: WinterPingPoint[]
  probes: Record<string, string>
  loss?: Record<string, number>
  step?: number
}

function latencyValue(value: unknown): number | null | undefined {
  if (value === false || value === undefined || value === "" || value === null) {
    return value === null ? null : undefined
  }
  const n = number(value, Number.NaN)
  return Number.isFinite(n) ? n : undefined
}

function lossValue(value: unknown): number | undefined {
  if (value === false || value === null || value === undefined || value === "") return undefined
  const n = number(value, Number.NaN)
  return Number.isFinite(n) ? n : undefined
}

/** Flat /api/history/all rows as the metrics + per-probe series the theme draws. */
export function toHistory(rows: CfsmHistoryRow[], config: CfsmConfig): WinterHistory {
  const probes = pingProbes(config)
  const names: Record<string, string> = {}
  const lossTotals = new Map<number, { sum: number; count: number }>()
  const ping: WinterPingPoint[] = []

  const metrics = rows.map((row) => ({
    ts: number(row.timestamp) / 1000,
    cpu: number(row.cpu),
    mem_used: number(row.ram_used) * MB,
    disk_used: number(row.disk_used) * MB,
    net_rx: number(row.net_in_speed),
    net_tx: number(row.net_out_speed),
    swap_used: number(row.swap_used) * MB,
    tcp: number(row.tcp_conn),
    udp: number(row.udp_conn),
    procs: number(row.processes),
  }))

  for (const row of rows) {
    const ts = number(row.timestamp) / 1000
    for (const probe of probes) {
      const latency = latencyValue(row[`ping_${probe.key}`])
      if (latency === undefined) continue
      names[String(probe.id)] = probe.name
      const loss = lossValue(row[probe.lossKey])
      ping.push({ task_id: probe.id, ts, latency, ...(loss !== undefined ? { loss } : {}) })
      if (loss !== undefined) {
        const total = lossTotals.get(probe.id) || { sum: 0, count: 0 }
        total.sum += loss
        total.count++
        lossTotals.set(probe.id, total)
      }
    }
  }

  const loss: Record<string, number> = {}
  for (const [id, total] of lossTotals) {
    if (total.count > 0) loss[String(id)] = total.sum / total.count
  }

  const gaps = metrics
    .slice(1)
    .map((row, i) => row.ts - metrics[i].ts)
    .filter((gap) => Number.isFinite(gap) && gap > 0)
    .sort((a, b) => a - b)
  const step = gaps.length ? gaps[(gaps.length - 1) >> 1] : undefined

  return { metrics, ping, probes: names, loss, step }
}

export function historyWindow(path: string): { hours: number; series: "metrics" | "ping" } {
  const query = path.includes("?") ? path.slice(path.indexOf("?") + 1) : ""
  const params = new URLSearchParams(query)
  const hours = Number(params.get("hours")) || 1
  return { hours, series: params.get("series") === "ping" ? "ping" : "metrics" }
}

export function websocketUrl(): string {
  const url = new URL("/api/ws", location.href)
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:"
  url.searchParams.set("subscribe", "all")
  return url.toString()
}
