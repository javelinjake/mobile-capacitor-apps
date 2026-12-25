import type { ReactNode } from 'react'

/** Every small picture that is not a car. Each is decorative: the words beside it, or the button's name, say it. */
function Line({ children, width = 2.3 }: { children: ReactNode, width?: number }) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" className="shrink-0" fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round">{children}</svg>
  )
}

export const BackIcon = () => <Line><path d="M15 5l-7 7 7 7" /></Line>
export const OnIcon = () => <Line><path d="M9 5l7 7-7 7" /></Line>
export const CloseIcon = () => <Line><path d="M6 6l12 12M18 6L6 18" /></Line>
export const SettingsIcon = () => <Line><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" /></Line>
export const SendIcon = () => <Line><path d="M12 15V4M8 8l4-4 4 4M5 13v7h14v-7" /></Line>
export const LockIcon = () => <Line><path d="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3" /></Line>
export const TickIcon = () => <span className="text-pink"><Line width={3}><path d="M5 12.5l5 5L20 7" /></Line></span>
