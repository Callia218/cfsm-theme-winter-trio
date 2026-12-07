import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react"

import type { OpenNode } from "@/components/CardPing"
import { EmptyState } from "@/components/EmptyState"
import { Flag } from "@/components/Flag"
import { SearchIcon, ServerIcon } from "@/components/icons"
import { NodeCard } from "@/components/NodeCard"
import { NodeTable } from "@/components/NodeTable"
import { Toolbar, type View } from "@/components/Toolbar"
import type { Node } from "@/lib/api"
import { countryName } from "@/lib/countries"
import type { Rates } from "@/lib/cost"
import { NO_FILTERS, STATUSES, type Filters, type Status } from "@/lib/filter"
import { cn } from "@/lib/utils"

// The table is 68 rem wide; below 1280 px it was cut off at its right edge, so
// there the table view falls back to cards.
const WIDE = matchMedia("(min-width: 1280px)")

/**
 * Whether the window is wide enough for the table. Read in script rather than
 * left to CSS: hiding the view not in use with `hidden lg:block` kept both
 * mounted, and every push re-rendered thirty cards nobody could see.
 */
function useWide() {
  return useSyncExternalStore(
    (notify) => {
      WIDE.addEventListener("change", notify)
      return () => WIDE.removeEventListener("change", notify)
    },
    () => WIDE.matches,
  )
}

/**
 * Segmented group tabs with a smoothly gliding Xuan-paper active pill:
 * measures the active tab's offset within the scroll track so transitions glide
 * without shifting neighbouring tab widths or clipping when horizontally scrolled.
 */
function GroupTabs({
  tabs,
  active,
  onPick,
}: {
  tabs: readonly (readonly [string | null, string, number])[]
  active: string | null
  onPick: (value: string | null) => void
}) {
  const trackRef = useRef<HTMLDivElement>(null)
  const btnRefs = useRef<Map<string, HTMLButtonElement>>(new Map())
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null)
  const [animated, setAnimated] = useState(false)
  const activeKey = active === null ? "*" : `=${active}`
  const tabSig = tabs.map(([v, l, c]) => `${v ?? "*"}:${l}:${c}`).join("|")
  const prevKeyRef = useRef(activeKey)

  useLayoutEffect(() => {
    const measure = () => {
      const track = trackRef.current
      const btn = btnRefs.current.get(activeKey)
      if (!track || !btn) return
      const trackRect = track.getBoundingClientRect()
      const btnRect = btn.getBoundingClientRect()
      const left = btnRect.left - trackRect.left
      const width = btnRect.width
      setPill((prev) =>
        prev && Math.abs(prev.left - left) < 0.01 && Math.abs(prev.width - width) < 0.01
          ? prev
          : { left, width },
      )
    }

    measure()
    if (prevKeyRef.current !== activeKey) {
      prevKeyRef.current = activeKey
      btnRefs.current.get(activeKey)?.scrollIntoView({ inline: "nearest", block: "nearest", behavior: "smooth" })
    }

    const track = trackRef.current
    if (!track) return
    const ro = new ResizeObserver(measure)
    ro.observe(track)
    return () => ro.disconnect()
  }, [activeKey, tabSig])

  useEffect(() => {
    if (!pill || animated) return
    const id = requestAnimationFrame(() => setAnimated(true))
    return () => cancelAnimationFrame(id)
  }, [pill, animated])

  return (
    <div role="group" aria-label="分组" className="max-w-full min-w-0 overflow-x-auto rounded-lg bg-secondary/70 p-0.5">
      <div ref={trackRef} className="relative flex w-max gap-0.5">
        {pill && (
          <span
            aria-hidden
            style={{ width: `${pill.width}px`, transform: `translate3d(${pill.left}px, 0, 0)` }}
            className={cn(
              "pointer-events-none absolute inset-y-0 left-0 rounded-md bg-card shadow-xs will-change-[transform,width]",
              animated && "transition-[transform,width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
            )}
          />
        )}
        {tabs.map(([value, label, count]) => {
          const key = value === null ? "*" : `=${value}`
          const selected = active === value
          return (
            <button
              key={key}
              ref={(el) => {
                if (el) btnRefs.current.set(key, el)
                else btnRefs.current.delete(key)
              }}
              type="button"
              aria-pressed={selected}
              onClick={() => onPick(value)}
              className={cn(
                "relative z-10 inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-sm font-medium transition-colors duration-200 max-sm:h-9",
                selected ? "text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {label}
              <span className={cn("tnum text-xs font-normal transition-colors duration-200", selected ? "text-foreground/65" : "text-muted-foreground/80")}>
                {count}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

/**
 * The nodes, on the Xuan paper below the ink bamboo: a heading row -- the count,
 * the group tabs once the operator has grouped anything, search and order at
 * its end -- and the cards under it.
 */
export function NodeList({ nodes, groups, ungrouped, group, shown, counts, filters, onFilters, onOpen, onPrefetch, toolbar, price, ping, rates, primary, view, onView, seal = "竹" }: {
  /** How many nodes are in each state, of those the group and country leave. */
  counts: Record<Status, number>
  /** Every node, in the operator's order. */
  nodes: Node[]
  groups: string[]
  ungrouped: number
  /** The group tab in force: null for all of them, "" for the ungrouped. */
  group: string | null
  /** What the filters leave, in the order picked. */
  shown: Node[]
  filters: Filters
  onFilters: (filters: Filters) => void
  onOpen: OpenNode
  onPrefetch?: () => void
  toolbar: boolean
  price: boolean
  ping: boolean
  rates: Rates
  primary: "CNY" | "USD"
  view: View
  onView: (view: View) => void
  /** Cinnabar seal glyph reflecting the active 岁寒三友 scene (竹 / 梅 / 松). */
  seal?: string
}) {
  const narrowed = filters.group !== null || filters.region !== null || filters.query.trim() !== "" || filters.status !== null
  // A state no node is in has nothing to show, and is left out -- unless it is
  // the one picked, which stays so it can be let go of.
  const states = STATUSES.filter(([key]) => counts[key] > 0 || filters.status === key)
  const tabs = [
    [null, "全部", nodes.length] as const,
    ...groups.map((g) => [g, g, nodes.filter((n) => n.group === g).length] as const),
    ...(ungrouped && groups.length ? [["", "未分组", ungrouped] as const] : []),
  ]
  // A hub that has never filled in a price would otherwise show 免费 on every card.
  const priced = price && nodes.some((n) => n.price > 0)
  // Whether the cards keep a line for the operator's remark: on all of them if
  // any shown has one, so the rows line up, and on none otherwise.
  const remarks = shown.some((n) => n.public_remark)
  const wide = useWide()

  const hasControls = groups.length > 0 || filters.region !== null || states.length > 0 || (toolbar && nodes.length > 1)

  return (
    <>
      {hasControls && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5">
          <span className="ink-seal-solid shrink-0" aria-hidden>{seal}</span>
          {/* Group tabs appear only once the operator has grouped something, so
              a hub without groups keeps the page it always had. There may be
              dozens: the strip scrolls within itself. */}
          {groups.length > 0 && (
            <GroupTabs
              tabs={tabs}
              active={group}
              onPick={(value) => onFilters({ ...filters, group: value, region: null })}
            />
          )}
          {/* Active country filter chip, so a reader scrolled past the hero can
              see and clear the region filter in place. */}
          {filters.region !== null && (
            <button
              type="button"
              onClick={() => onFilters({ ...filters, region: null })}
              data-tip="清除地区筛选"
              className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md border border-foreground/50 bg-secondary px-2.5 text-xs text-foreground transition-colors hover:border-foreground/70 max-sm:h-9 max-sm:px-3"
            >
              <Flag code={filters.region} className="h-2.5 w-3.5 rounded-[2px]" />
              {countryName(filters.region)}
              <span className="ml-0.5 text-muted-foreground" aria-hidden>×</span>
            </button>
          )}
          {/* The chips grow to a fingertip's height on a phone; 28px is enough
              for a pointer, not for a thumb. */}
          {states.length > 0 && (
            <div role="group" aria-label="状态" className="flex flex-wrap items-center gap-1.5">
              {states.map(([key, label]) => {
                const on = filters.status === key
                return (
                  <button
                    key={key}
                    aria-pressed={on}
                    onClick={() => onFilters({ ...filters, status: on ? null : key })}
                    className={cn(
                      "inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-xs transition-colors max-sm:h-9 max-sm:px-3",
                      on
                        ? "border-marker/55 bg-marker/[0.08] text-foreground"
                        : "bg-card/70 text-muted-foreground hover:border-ring hover:text-foreground",
                    )}
                  >
                    <span className={cn("size-1.5 rounded-full", key === "offline" || key === "traffic" ? "bg-hot" : key === "expiring" ? "bg-warn" : "bg-muted-foreground")} />
                    {label}
                    <span className="tnum">{counts[key]}</span>
                  </button>
                )
              })}
            </div>
          )}
          {toolbar && nodes.length > 1 && (
            <Toolbar
              query={filters.query}
              sort={filters.sort}
              ping={ping}
              onQuery={(query) => onFilters({ ...filters, query })}
              onSort={(sort) => onFilters({ ...filters, sort })}
              view={view}
              onView={onView}
            />
          )}
        </div>
      )}

      {nodes.length === 0 ? (
        <div className="py-10">
          <EmptyState icon={ServerIcon} title="还没有节点">在 hub 后台添加节点并装好 agent，节点上报后会出现在这里。</EmptyState>
        </div>
      ) : shown.length === 0 ? (
        <div className="py-10">
          <EmptyState
            icon={SearchIcon}
            title={filters.query.trim() ? `没有名称或备注含「${filters.query.trim()}」的节点` : "没有符合条件的节点"}
            action={narrowed ? { label: "清除筛选", onClick: () => onFilters({ ...NO_FILTERS, sort: filters.sort }) } : undefined}
          >
            {narrowed ? `换个关键词或筛选条件，或清除筛选看全部 ${nodes.length} 台。` : undefined}
          </EmptyState>
        </div>
      ) : view === "table" && wide ? (
        // onOpen goes to every row as it is, never wrapped per row: App keeps it
        // stable, so a row whose node did not change is skipped on a push.
        <div onPointerEnter={onPrefetch} onFocus={onPrefetch}>
          <NodeTable nodes={shown} price={priced} ping={ping} rates={rates} primary={primary} onOpen={onOpen} />
        </div>
      ) : (
        <div className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" onPointerEnter={onPrefetch} onFocus={onPrefetch}>
          {shown.map((n) => (
            <NodeCard key={n.id} node={n} price={priced} remarks={remarks} rates={rates} primary={primary} onOpen={onOpen} />
          ))}
        </div>
      )}
    </>
  )
}
