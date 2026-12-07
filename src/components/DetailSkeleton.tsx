import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

function FactSkeletonRow({ labelW, valueW }: { labelW: string; valueW: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-dashed border-border/75 py-2.5 last:border-b-0">
      <Skeleton className={cn("h-3 rounded-[3px] bg-accent/80", labelW)} />
      <Skeleton className={cn("h-3.5 rounded-[3px] bg-accent/85", valueW)} />
    </div>
  )
}

function SectionSkeleton({ rows }: { rows: readonly [string, string][] }) {
  return (
    <div className="min-w-0">
      <div className="mb-2 flex items-center gap-2">
        <span className="h-3 w-[2px] rounded-full bg-marker/45" aria-hidden />
        <Skeleton className="h-3.5 w-10 rounded-[3px] bg-accent/90" />
      </div>
      <div>
        {rows.map(([lw, vw], i) => (
          <FactSkeletonRow key={i} labelW={lw} valueW={vw} />
        ))}
      </div>
    </div>
  )
}

/** One recessed Xuan-paper chart album leaf skeleton (replacing flat solid slabs). */
export function ChartLeafSkeleton({
  height = "h-40",
  titleW = "w-24",
  className,
}: {
  height?: string
  titleW?: string
  className?: string
}) {
  return (
    <div className={cn("min-w-0 rounded-[6px] border border-border/75 bg-background p-3.5 sm:p-4", className)}>
      <div className="mb-2.5 flex h-5 items-center justify-between gap-3">
        <Skeleton className={cn("h-3.5 rounded-[3px] bg-accent/85", titleW)} />
        <Skeleton className="h-3 w-14 rounded-[3px] bg-accent/65" />
      </div>
      <div className={cn("relative flex flex-col justify-between py-2", height)}>
        <div className="h-px w-full border-t border-dashed border-border/60" />
        <div className="h-px w-full border-t border-dashed border-border/60" />
        <div className="h-px w-full border-t border-dashed border-border/60" />
        <div className="h-px w-full border-t border-border/70" />
        <Skeleton className="absolute inset-x-8 top-1/2 h-8 -translate-y-1/2 rounded-[4px] bg-accent/45" />
      </div>
    </div>
  )
}

/** Recessed Xuan-paper uptime strip leaf skeleton. */
export function UptimeLeafSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("rounded-[6px] border border-border/75 bg-background p-3.5 sm:p-4", className)}>
      <div className="mb-2.5 flex h-5 items-center justify-between gap-3">
        <Skeleton className="h-3.5 w-12 rounded-[3px] bg-accent/85" />
        <Skeleton className="h-3.5 w-16 rounded-[3px] bg-accent/70" />
      </div>
      <div className="flex h-5 gap-[2px] px-1">
        {Array.from({ length: 32 }, (_, i) => (
          <Skeleton key={i} className="h-full flex-1 rounded-[2px] bg-accent/65" />
        ))}
      </div>
    </div>
  )
}

/** Lightweight header skeleton shown while a direct `/node/{id}` load awaits `/nodes`. */
export function NodeHeadSkeleton() {
  return (
    <section className="relative mx-auto w-full max-w-[1320px] px-4 pt-2 pb-8 sm:px-6 sm:pb-10 lg:pt-4 lg:pb-11" aria-busy>
      <Skeleton className="mb-3.5 h-4 w-28 rounded-[3px] bg-accent/70 sm:mb-4" />
      <div className="flex flex-wrap items-center gap-3.5">
        <Skeleton className="h-5 w-[30px] rounded-[3px] bg-accent/80" />
        <Skeleton className="h-8 w-44 rounded-[4px] bg-accent/90 sm:w-52" />
        <Skeleton className="h-6 w-20 rounded-full bg-accent/70" />
      </div>
      <Skeleton className="mt-2.5 h-3.5 w-60 rounded-[3px] bg-accent/65" />
      <hr className="ink-divider mt-5 sm:mt-6" />
      <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4 sm:mt-5 lg:grid-cols-4 lg:gap-x-0 lg:divide-x lg:divide-border/75">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className={cn("space-y-2", i === 0 ? "lg:pr-7" : i === 3 ? "lg:pl-7" : "lg:px-7")}>
            <div className="flex justify-between">
              <Skeleton className="h-3 w-10 rounded-[3px] bg-accent/75" />
              <Skeleton className="h-3 w-9 rounded-[3px] bg-accent/80" />
            </div>
            <Skeleton className="h-1.5 w-full rounded-[2px] bg-accent/70" />
            <Skeleton className="h-3 w-28 rounded-[3px] bg-accent/60" />
          </div>
        ))}
      </div>
    </section>
  )
}

const MACHINE_ROWS: readonly [string, string][] = [
  ["w-10", "w-36"],
  ["w-10", "w-40"],
  ["w-16", "w-28"],
  ["w-10", "w-32"],
  ["w-10", "w-24"],
  ["w-16", "w-44"],
]

const TRAFFIC_ROWS: readonly [string, string][] = [
  ["w-14", "w-32"],
  ["w-14", "w-36"],
  ["w-14", "w-32"],
  ["w-10", "w-40"],
]

const COST_ROWS: readonly [string, string][] = [
  ["w-10", "w-36"],
  ["w-14", "w-32"],
]

/**
 * Structured Xuan-paper ledger & album-leaf skeleton for the NodeDetail card,
 * matching the real spec sheet, tab bar and chart grid so hydration lands smoothly.
 */
export function DetailSkeleton() {
  return (
    <div className="space-y-5" aria-busy>
      <div className="grid gap-x-10 gap-y-6 md:grid-cols-2">
        <SectionSkeleton rows={MACHINE_ROWS} />
        <div className="min-w-0 space-y-6 md:border-l md:border-border/75 md:pl-10">
          <SectionSkeleton rows={TRAFFIC_ROWS} />
          <SectionSkeleton rows={COST_ROWS} />
        </div>
      </div>

      <hr className="ink-divider" />

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/80 pb-2">
        <div className="flex gap-6">
          <Skeleton className="h-4 w-10 rounded-[3px] bg-accent/90" />
          <Skeleton className="h-4 w-16 rounded-[3px] bg-accent/70" />
        </div>
        <div className="flex gap-1.5">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-6 w-11 rounded-[5px] bg-accent/70" />
          ))}
        </div>
      </div>

      <div className="grid gap-5 sm:gap-6 lg:grid-cols-2">
        <UptimeLeafSkeleton className="lg:col-span-2" />
        <ChartLeafSkeleton titleW="w-28" />
        <ChartLeafSkeleton titleW="w-24" />
      </div>
    </div>
  )
}
