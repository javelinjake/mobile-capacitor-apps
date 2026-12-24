import type { ReactNode } from 'react'

function Icon({ children, className = 'h-7 w-7' }: { children: ReactNode, className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  )
}

export const BackIcon = () => <Icon><path d="M15 5l-7 7 7 7" /></Icon>
export const GoIcon = () => <Icon className="h-6 w-6"><path d="M9 5l7 7-7 7" /></Icon>
export const PauseIcon = () => <Icon><path d="M8.5 6v12M15.5 6v12" /></Icon>
export const TickIcon = () => <Icon className="h-6 w-6 text-accent"><path d="M5 13l4 4L19 7" /></Icon>
