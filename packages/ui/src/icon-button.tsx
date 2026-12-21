import type { ReactNode } from 'react'

/**
 * The few pictures a screen's own controls need, drawn inline on a 24 by 24 grid in the text colour, so they take a
 * theme with no files to load. Add to the set here; do not paste an SVG into a screen.
 */
const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

const ICONS = {
  // A tray with an arrow leaving it.
  share: <path {...stroke} d="M12 15V3.5M7.5 8 12 3.5 16.5 8M5 12v7.5h14V12" />,
  info: (
    <>
      <circle {...stroke} cx="12" cy="12" r="9" />
      <path {...stroke} d="M12 11v5.5" />
      <circle fill="currentColor" cx="12" cy="7.6" r="1.3" />
    </>
  ),
  // A house: a roof over a box with a door.
  home: <path {...stroke} d="M3.5 11 12 3.5l8.5 7.5M5.5 9.5V20h5v-5.5h3V20h5V9.5" />,
  // A cog: eight teeth round a hub.
  settings: (
    <>
      <path {...stroke} strokeWidth={1.8} d="M10.5 5.6L10.7 2.7L13.3 2.7L13.5 5.6L15.5 6.4L17.7 4.5L19.5 6.3L17.6 8.5L18.4 10.5L21.3 10.7L21.3 13.3L18.4 13.5L17.6 15.5L19.5 17.7L17.7 19.5L15.5 17.6L13.5 18.4L13.3 21.3L10.7 21.3L10.5 18.4L8.5 17.6L6.3 19.5L4.5 17.7L6.4 15.5L5.6 13.5L2.7 13.3L2.7 10.7L5.6 10.5L6.4 8.5L4.5 6.3L6.3 4.5L8.5 6.4z" />
      <circle {...stroke} cx="12" cy="12" r="2.8" />
    </>
  ),
} satisfies Record<string, ReactNode>

export type IconName = keyof typeof ICONS

export const ICON_NAMES = Object.keys(ICONS) as IconName[]

/** One of the shared pictures. Decorative: whatever it sits in carries the name. */
export function Icon({ name, className = 'size-6' }: { name: IconName, className?: string }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={className}>{ICONS[name]}</svg>
}

/**
 * A button that is only a picture: share in a header, a cog beside the main actions, an (i) beside a heading. It is
 * 44px square whatever the picture's size, and `label` is required: it is the button's name for a screen reader and
 * the tooltip for a mouse (docs/mobile-ux.md, "Choices and safety").
 */
export function IconButton({ icon, label, onClick, disabled = false, className = 'btn-ghost' }: {
  icon: IconName
  /** What the button does, in words: "Share who's played", "League settings". */
  label: string
  onClick: () => void
  disabled?: boolean
  /** The button's colour (`btn-ghost`, `btn-outline`, `btn-neutral`). */
  className?: string
}) {
  return (
    <button type="button" className={`btn btn-square min-h-11 min-w-11 shrink-0 ${className}`} aria-label={label} title={label} disabled={disabled} onClick={onClick}>
      <Icon name={icon} />
    </button>
  )
}
