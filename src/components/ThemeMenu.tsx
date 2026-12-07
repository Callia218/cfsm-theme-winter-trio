import { ChoiceMenu } from "@/components/ChoiceMenu"
import { preloadInkMap, preloadPineStatus } from "@/components/Hero"
import { AutoIcon, BambooIcon, MoonIcon, PineIcon, PlumIcon, SunIcon } from "@/components/icons"
import { preloadBamboo } from "@/lib/bamboo"

export type ThemeChoice = "light" | "dark" | "auto"
export type HeroStyle = "scroll" | "map" | "pine"

const CHOICES = [
  { value: "light", label: "宣纸", Icon: SunIcon },
  { value: "dark", label: "玄墨", Icon: MoonIcon },
  { value: "auto", label: "系统", Icon: AutoIcon },
] as const

// A round icon button in the header, the menu's choice in force drawn on it.
const ICON_BUTTON =
  "inline-flex size-10 items-center sm:size-8 justify-center rounded-full text-muted-foreground transition-colors outline-none hover:bg-secondary hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"

/**
 * The visitor's palette: light, dark, or whatever the system is set to. A
 * button showing the choice in force, and under it a small menu of the three.
 * The menu reports where the button sits, which is where the breeze spreads from.
 */
export function ThemeMenu({ choice, onPick }: { choice: ThemeChoice; onPick: (choice: ThemeChoice, at: { x: number; y: number }) => void }) {
  const current = CHOICES.find((c) => c.value === choice)!
  return (
    <ChoiceMenu label="配色" title={current.label} value={choice} items={CHOICES} onPick={onPick} buttonClassName={ICON_BUTTON}>
      <current.Icon className="size-[18px]" />
    </ChoiceMenu>
  )
}

/**
 * One-click toggle cycling through the 岁寒三友 ink-wash hero forms:
 *   - "scroll": 墨竹手卷 · 竹（清风墨竹 + 竖排题跋）
 *   - "map": 红梅舆图 · 梅（疏影红梅 + 全球水墨舆图）
 *   - "pine": 苍松态势 · 松（绝壁迎客松 + 全网态势）
 */
export function HeroStyleToggle({ style, onToggle }: { style: HeroStyle; onToggle: () => void }) {
  const Icon = style === "map" ? PlumIcon : style === "pine" ? PineIcon : BambooIcon
  const tip = style === "map" ? "梅" : style === "pine" ? "松" : "竹"
  const warm = () => {
    preloadBamboo()
    preloadInkMap()
    preloadPineStatus()
  }
  return (
    <button
      type="button"
      aria-label={`切换画卷：${tip}`}
      data-tip={tip}
      onClick={onToggle}
      onPointerEnter={warm}
      onFocus={warm}
      className={ICON_BUTTON}
    >
      <Icon className="size-[18px]" />
    </button>
  )
}
