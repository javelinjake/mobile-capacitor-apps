import type { ReactNode } from 'react'

/** The game's own icons, drawn with the round-ended line the designs use. Decorative: the button beside them is named. */
function Icon({ children, size = 24, weight = 2.4 }: { children: ReactNode, size?: number, weight?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden="true"
      className="block shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={weight}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  )
}

export function BackIcon() {
  return <Icon size={26}><path d="M15 5l-7 7 7 7" /></Icon>
}

export function CloseIcon() {
  return <Icon size={26}><path d="M6 6l12 12M18 6L6 18" /></Icon>
}

export function HintIcon() {
  return <Icon><path d="M9 18h6M10 21h4M8 14a6 6 0 118 0c-1 1-1 2-1 3H9c0-1 0-2-1-3z" /></Icon>
}

export function UndoIcon() {
  return <Icon><path d="M9 7L4 12l5 5M4 12h10a5 5 0 010 10" transform="translate(1 -3)" /></Icon>
}

export function StandUpIcon() {
  return <Icon><path d="M12 5v13M6 13l6 6 6-6" /></Icon>
}

export function SettingsIcon() {
  return (
    <Icon weight={2.2}>
      <path d="M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" />
    </Icon>
  )
}

export function ShareIcon() {
  return <Icon size={22}><path d="M12 15V4M8 8l4-4 4 4M5 13v6h14v-6" /></Icon>
}

export function TickIcon({ size = 20 }: { size?: number }) {
  return <Icon size={size} weight={3.2}><path d="M5 13l4 4L19 7" /></Icon>
}

export function CrossIcon() {
  return <Icon size={20} weight={3}><path d="M6 6l12 12M18 6L6 18" /></Icon>
}

export function DotIcon() {
  return <Icon size={20} weight={7}><path d="M12 12h.01" /></Icon>
}

export function NextIcon() {
  return <Icon size={22}><path d="M9 5l7 7-7 7" /></Icon>
}

export function LockIcon() {
  return <Icon size={18}><path d="M7 11V8a5 5 0 0110 0v3M6 11h12v9H6z" /></Icon>
}

/** A calendar page with a tick on it, for the archive. */
export function CalendarPicture() {
  return (
    <svg viewBox="0 0 48 48" width="46" height="46" aria-hidden="true" className="block shrink-0" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="8" width="40" height="36" rx="7" className="fill-tablecloth" />
      <path d="M4 18H44" strokeWidth="7" strokeLinecap="butt" className="stroke-coral" />
      <path d="M14 4v9M34 4v9" strokeWidth="5" className="stroke-candle" />
      <path d="M15 31l6 6 12-12" strokeWidth="5" className="stroke-marquee" />
    </svg>
  )
}
