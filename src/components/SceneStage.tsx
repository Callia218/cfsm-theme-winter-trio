import { useLayoutEffect, useRef, useState, type RefObject } from "react"

import { Bamboo } from "@/components/Bamboo"
import type { BambooDensity, SceneKind } from "@/lib/bamboo"
import { FADE } from "@/lib/palette"

const REDUCED = matchMedia("(prefers-reduced-motion: reduce)")
const EASE = "cubic-bezier(0.37, 0, 0.63, 1)"

type StageKey = SceneKind | "off"

/**
 * Renders the active hero ink painting (`bamboo` or `landscape`) inside `.isolate`,
 * cross-fading a snapshot of the outgoing canvas across scene switches or toggles.
 */
export function SceneStage({ hostRef, shown, kind, density }: {
  hostRef: RefObject<HTMLDivElement | null>
  shown: boolean
  kind: SceneKind
  density: BambooDensity
}) {
  const target: StageKey = shown ? kind : "off"
  const [rendered, setRendered] = useState<StageKey>(target)
  const stillHostRef = useRef<HTMLDivElement>(null)
  const fadeEnter = useRef(false)

  useLayoutEffect(() => {
    if (target === rendered) return
    const host = hostRef.current
    const stillHost = stillHostRef.current
    if (host && stillHost) {
      stillHost.replaceChildren()
      const live = host.querySelector<HTMLCanvasElement>("canvas.bamboo")
      if (!REDUCED.matches && live && live.width > 0 && live.height > 0 && live.offsetParent) {
        const still = document.createElement("canvas")
        still.width = live.width
        still.height = live.height
        still.getContext("2d")?.drawImage(live, 0, 0)
        still.className = "scene-still-bamboo"
        stillHost.append(still)
        const anim = still.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE, easing: EASE, fill: "forwards" })
        let cleaned = false
        const cleanup = () => {
          if (cleaned) return
          cleaned = true
          still.remove()
        }
        anim.finished.then(cleanup, cleanup)
        setTimeout(cleanup, FADE + 100)
      }
    }
    fadeEnter.current = target !== "off"
    // oxlint-disable-next-line react/set-state-in-effect
    setRendered(target)
  }, [hostRef, rendered, target])

  useLayoutEffect(() => {
    if (!fadeEnter.current || rendered === "off" || REDUCED.matches) return
    fadeEnter.current = false
    const canvas = hostRef.current?.querySelector<HTMLCanvasElement>("canvas.bamboo")
    canvas?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE, easing: EASE })
  }, [hostRef, rendered])

  return (
    <>
      {rendered !== "off" ? <Bamboo key={rendered} kind={rendered} density={density} /> : null}
      <div ref={stillHostRef} className="pointer-events-none absolute inset-0 -z-1" aria-hidden />
    </>
  )
}
