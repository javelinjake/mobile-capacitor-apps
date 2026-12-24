import type { ReactNode } from 'react'

interface IconProps { size?: number }

function Line({ size, width = 2.4, children }: { size: number, width?: number, children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
      {children}
    </svg>
  )
}

export const BackIcon = ({ size = 26 }: IconProps) => <Line size={size}><path d="M15 5l-7 7 7 7" /></Line>
export const ForwardIcon = ({ size = 26 }: IconProps) => <Line size={size} width={3}><path d="M9 5l7 7-7 7" /></Line>
export const CloseIcon = ({ size = 24 }: IconProps) => <Line size={size}><path d="M6 6l12 12M18 6L6 18" /></Line>
export const PauseIcon = ({ size = 24 }: IconProps) => <Line size={size} width={3}><path d="M9 5v14M15 5v14" /></Line>
export const ShareIcon = ({ size = 22 }: IconProps) => <Line size={size}><path d="M12 15V4M8 8l4-4 4 4M5 13v6h14v-6" /></Line>
export const LessIcon = ({ size = 22 }: IconProps) => <Line size={size} width={3}><path d="M6 12h12" /></Line>
export const MoreIcon = ({ size = 22 }: IconProps) => <Line size={size} width={3}><path d="M6 12h12M12 6v12" /></Line>

export function SettingsIcon({ size = 24 }: IconProps) {
  return <Line size={size} width={2.2}><path d="M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" /></Line>
}

/** A small yellow bolt, for a list of good things. */
export function BoltIcon({ size = 24 }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className="shrink-0">
      <path d="M13 2L5 14h6l-1 8 8-12h-6z" className="fill-filament stroke-night" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
