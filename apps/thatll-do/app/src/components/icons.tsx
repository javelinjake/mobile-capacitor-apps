import type { ReactNode } from 'react'

function Line({ size, width = 3, children }: { size: number, width?: number, children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
      {children}
    </svg>
  )
}

interface IconProps { size?: number }

export const BackIcon = ({ size = 24 }: IconProps) => <Line size={size}><path d="M15 5l-7 7 7 7" /></Line>
export const PauseIcon = ({ size = 24 }: IconProps) => <Line size={size} width={3.4}><path d="M9 5v14M15 5v14" /></Line>
export const HomeIcon = ({ size = 24 }: IconProps) => <Line size={size}><path d="M4 11.5L12 5l8 6.5M6.5 10.5V19h11v-8.5" /></Line>
export const TickIcon = ({ size = 26 }: IconProps) => <Line size={size} width={3.4}><path d="M5 13l5 5L19 7" /></Line>

export function SettingsIcon({ size = 24 }: IconProps) {
  return (
    <Line size={size} width={2.6}>
      <path d="M4 7h7M17 7h3M4 17h3M13 17h7" />
      <circle cx="14" cy="7" r="2.6" />
      <circle cx="10" cy="17" r="2.6" />
    </Line>
  )
}
