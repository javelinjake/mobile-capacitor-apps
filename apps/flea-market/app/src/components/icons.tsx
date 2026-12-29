import type { ReactNode } from 'react'

function Icon({ children, className = 'h-7 w-7' }: { children: ReactNode, className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  )
}

export const BackIcon = () => <Icon><path d="M14.5 6l-6 6 6 6" /></Icon>
export const PauseIcon = () => <Icon><path d="M9 7.5v9M15 7.5v9" /></Icon>
export const TickIcon = () => <Icon className="mt-0.5 h-6 w-6 text-teal"><path d="M4 13l5 5L20 7" /></Icon>
export const LessIcon = () => <Icon><path d="M6 12h12" /></Icon>
export const MoreIcon = () => <Icon><path d="M6 12h12M12 6v12" /></Icon>
