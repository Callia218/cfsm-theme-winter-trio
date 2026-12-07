import { memo, type SVGProps } from "react"

/**
 * The theme's own icons, drawn for it on one 24-unit grid with one stroke: a
 * 1.6 line, round at the ends and the joins, and here and there a solid dot --
 * matching the ink-wash theme's seal dots and strokes.
 * Everything takes the colour of the text around it.
 *
 * Each sits centred on the grid, measured by its drawn box: an icon whose
 * shape leans one way (the moon's stars, the plum blossom's 5-fold symmetry)
 * is shifted back by a `translate`, so in a round button it reads as centred.
 *
 * Each is memoised: a card draws several, and the live figures re-render every
 * card each tick, while an icon's props -- a class name -- never change.
 */
type Props = SVGProps<SVGSVGElement> & { size?: number | string }

function Icon({ size, className, children, ...props }: Props & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      width={size ?? "1em"}
      height={size ?? "1em"}
      className={className}
      {...props}
    >
      {children}
    </svg>
  )
}

const Dot = ({ x, y, r = 1.15 }: { x: number; y: number; r?: number }) => (
  <circle cx={x} cy={y} r={r} fill="currentColor" stroke="none" />
)

/** A slender bamboo stalk with two nodes and sweeping leaves: the scroll bamboo form. */
export const BambooIcon = memo(function BambooIcon(p: Props) {
  return (
    <Icon {...p}>
      <path d="M12 20V4.5" />
      <path d="M9.8 14.5h4.4M10.2 9.2h3.6" />
      <path d="M12 13.5c2.5-1.8 5.2-2.2 7.2-1.8-1.4 1.9-3.9 3.1-7.2 2.8" />
      <path d="M12 9.8C9.7 8 7.2 7.6 5.2 8c1.4 1.8 3.6 2.9 6.8 2.6" />
    </Icon>
  )
})

/** A five-petal winter plum blossom (梅): the second friend of 岁寒三友. */
export const PlumIcon = memo(function PlumIcon(p: Props) {
  return (
    <Icon {...p}>
      <g transform="translate(0 0.45)">
        <path d="M10.18 9.49A3.15 3.15 0 1 1 13.82 9.49A3.15 3.15 0 1 1 14.95 12.96A3.15 3.15 0 1 1 12 15.1A3.15 3.15 0 1 1 9.05 12.96A3.15 3.15 0 1 1 10.18 9.49Z" />
        <Dot x={12} y={12} r={1.45} />
      </g>
    </Icon>
  )
})

/** A three-tier ancient Chinese pine tree (松): the third friend of 岁寒三友. */
export const PineIcon = memo(function PineIcon(p: Props) {
  return (
    <Icon {...p}>
      <path d="M12 19.8V5.2M9.2 19.8h5.6" />
      <path d="M8.5 8.8C9.8 6.4 11 5.2 12 4.6c1 .6 2.2 1.8 3.5 4.2" />
      <path d="M6.4 13c1.9-2.2 3.7-3.3 5.6-3.3s3.7 1.1 5.6 3.3" />
      <path d="M4.8 17c2.2-2.4 4.6-3.5 7.2-3.5s5 1.1 7.2 3.5" />
    </Icon>
  )
})

/** A sun ringed with dots rather than rays. */
export const SunIcon = memo(function SunIcon(p: Props) {
  return (
    <Icon {...p}>
      <circle cx={12} cy={12} r={4} />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <Dot key={a} x={12 + 8 * Math.cos((a * Math.PI) / 180)} y={12 + 8 * Math.sin((a * Math.PI) / 180)} r={a % 90 ? 0.95 : 1.2} />
      ))}
    </Icon>
  )
})

/** A crescent, two stars beside it as dots. */
export const MoonIcon = memo(function MoonIcon(p: Props) {
  return (
    <Icon {...p}>
      <g transform="translate(-0.25 -0.15)">
        <path d="M19.2 14.6A7.6 7.6 0 0 1 9.4 4.8a7.6 7.6 0 1 0 9.8 9.8Z" />
        <Dot x={16.6} y={5.4} r={1.1} />
        <Dot x={20} y={9} r={0.8} />
      </g>
    </Icon>
  )
})

/** A disc half dark, half light: follow the system. */
export const AutoIcon = memo(function AutoIcon(p: Props) {
  return (
    <Icon {...p}>
      <circle cx={12} cy={12} r={7.5} />
      <path d="M12 4.5a7.5 7.5 0 0 1 0 15Z" fill="currentColor" stroke="none" />
    </Icon>
  )
})

/** A doorway with an arrow going in: sign in, or the panel. */
export const DoorIcon = memo(function DoorIcon(p: Props) {
  return (
    <Icon {...p}>
      <path d="M13.5 4.5h3.8a1.7 1.7 0 0 1 1.7 1.7v11.6a1.7 1.7 0 0 1-1.7 1.7h-3.8" />
      <path d="M4.5 12h9.5M10.8 8.6 14.2 12l-3.4 3.4" />
    </Icon>
  )
})

/** Down, the way data comes in. Plain and a little heavier: it is mostly drawn at 12px. */
export const InIcon = memo(function InIcon(p: Props) {
  return (
    <Icon strokeWidth={2.1} {...p}>
      <path d="M12 4.5v15M6.5 14 12 19.5l5.5-5.5" />
    </Icon>
  )
})

/** Up, the way data goes out. */
export const OutIcon = memo(function OutIcon(p: Props) {
  return (
    <Icon strokeWidth={2.1} {...p}>
      <path d="M12 19.5v-15M6.5 10 12 4.5l5.5 5.5" />
    </Icon>
  )
})

/** A price tag. */
export const TagIcon = memo(function TagIcon(p: Props) {
  return (
    <Icon {...p}>
      <path d="M4.5 5.9v5.2c0 .5.2.9.5 1.2l7.2 7.2a1.6 1.6 0 0 0 2.3 0l4.8-4.8a1.6 1.6 0 0 0 0-2.3L12.1 5a1.7 1.7 0 0 0-1.2-.5H5.9c-.8 0-1.4.6-1.4 1.4Z" />
      <Dot x={8.6} y={8.6} r={1.2} />
    </Icon>
  )
})

/** A lens. */
export const SearchIcon = memo(function SearchIcon(p: Props) {
  return (
    <Icon {...p}>
      <circle cx={10.8} cy={10.8} r={5.8} />
      <path d="m15.2 15.2 4.3 4.3" />
    </Icon>
  )
})

/** Up and down: an order to pick. */
export const SortIcon = memo(function SortIcon(p: Props) {
  return (
    <Icon {...p}>
      <path d="m8 9.5 4-4 4 4M8 14.5l4 4 4-4" />
    </Icon>
  )
})

/** Four tiles: the cards. */
export const GridIcon = memo(function GridIcon(p: Props) {
  return (
    <Icon {...p}>
      <rect x={4.5} y={4.5} width={6.2} height={6.2} rx={1.6} />
      <rect x={13.3} y={4.5} width={6.2} height={6.2} rx={1.6} />
      <rect x={4.5} y={13.3} width={6.2} height={6.2} rx={1.6} />
      <rect x={13.3} y={13.3} width={6.2} height={6.2} rx={1.6} />
    </Icon>
  )
})

/** Rows, a dot leading each: the table. */
export const RowsIcon = memo(function RowsIcon(p: Props) {
  return (
    <Icon {...p}>
      <Dot x={5.5} y={7} />
      <Dot x={5.5} y={12} />
      <Dot x={5.5} y={17} />
      <path d="M9.5 7h9M9.5 12h9M9.5 17h9" />
    </Icon>
  )
})

/** Back to the list. */
export const BackIcon = memo(function BackIcon(p: Props) {
  return (
    <Icon {...p}>
      <path d="M19 12H5.5M10.5 7 5.5 12l5 5" />
    </Icon>
  )
})

/** A server, two units stacked: the list before any node has reported. */
export const ServerIcon = memo(function ServerIcon(p: Props) {
  return (
    <Icon {...p}>
      <rect x="4.5" y="4.5" width="15" height="6" rx="1.5" />
      <rect x="4.5" y="13.5" width="15" height="6" rx="1.5" />
      <path d="M8 7.5h.01M8 16.5h.01" />
    </Icon>
  )
})

/** A small check, for the chosen item of a menu. */
export const CheckIcon = memo(function CheckIcon(p: Props) {
  return (
    <Icon {...p}>
      <path d="m5.5 12.5 4 4 9-9" />
    </Icon>
  )
})
