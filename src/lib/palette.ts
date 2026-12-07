import { setBambooTheme, stirBreeze } from "@/lib/bamboo"
import { hush } from "@/lib/still"

/**
 * The page's palette, and how it changes: the page switches at once under a
 * snapshot of how it looked, and the snapshot fades away over FADE -- opacity
 * only, on the compositor (`.palette-swap`, index.css) -- while a gentle breeze
 * sweeps through the ink bamboo from the toggle.
 *
 * Where view transitions do not exist, the tokens and canvas blend smoothly
 * over the same duration and ease. With reduced motion it switches at once.
 */

const root = document.documentElement
const reduced = matchMedia("(prefers-reduced-motion: reduce)")

/** How long the blend takes; index.css's `.palette-fade` matches it. */
export const FADE = 560

type Point = { x: number; y: number }

let fading: ReturnType<typeof setTimeout> | undefined
let swapSeq = 0
let mapSync: (() => void) | null = null

/** Registers the mounted InkMap's immediate repaint hook without eagerly bundling InkMap.tsx. */
export function registerMapSync(fn: (() => void) | null) {
  mapSync = fn
}

export function syncMapTheme() {
  mapSync?.()
}

/** Whether view-transition snapshots are available for palette cross-fades. */
export function canCrossFade(): boolean {
  return typeof document.startViewTransition === "function" && !reduced.matches && !document.hidden
}

/** Switches `toggle` in at once, everything held still. */
function atOnce(toggle: () => void) {
  clearTimeout(fading)
  root.classList.remove("palette-fade")
  const hold = document.createElement("style")
  hold.textContent = "*,*::before,*::after{transition:none!important}"
  document.head.append(hold)
  toggle()
  void document.body.offsetWidth
  hold.remove()
}

/**
 * The snapshot way: `toggle` applied at once inside a view transition, so the
 * new page dissolves cleanly over the old snapshot (`mix-blend-mode: normal`).
 * Sequence-guarded so rapid toggles never strip `.palette-swap` from a newer swap.
 */
function crossFade(toggle: () => void): boolean {
  if (!canCrossFade()) return false
  const seq = ++swapSeq
  root.classList.add("palette-swap")
  const swap = document.startViewTransition(() => atOnce(toggle))
  void swap.finished
    .finally(() => {
      if (swapSeq === seq) root.classList.remove("palette-swap")
    })
    .catch(() => {})
  return true
}

/** Switches the palette: blended over FADE when `animate`, otherwise at once. */
export function applyPalette(dark: boolean, animate = false, afterToggle?: () => void) {
  if (root.classList.contains("dark") === dark) {
    afterToggle?.()
    return
  }
  const blend = animate && !reduced.matches
  const toggle = () => {
    root.classList.toggle("dark", dark)
    afterToggle?.()
    syncMapTheme()
  }
  if (blend && crossFade(() => {
    setBambooTheme(dark, 0)
    toggle()
  })) return
  setBambooTheme(dark, blend ? FADE : 0)
  if (!blend) {
    atOnce(toggle)
    return
  }
  root.classList.add("palette-fade")
  root.classList.toggle("dark", dark)
  afterToggle?.()
  clearTimeout(fading)
  fading = setTimeout(() => root.classList.remove("palette-fade"), FADE + 80)
}

/**
 * Changes the palette with a blend. `update` brings the rest of the page into
 * the new state -- the toggle's own icon among it. Live figures that arrive
 * meanwhile wait until the blend is done, so no long frame lands in it.
 */
export function transitionPalette(dark: boolean, at: Point | undefined, update: () => void) {
  hush(FADE + 80)
  applyPalette(dark, true, update)
  if (at && !reduced.matches) stirBreeze(at)
}
