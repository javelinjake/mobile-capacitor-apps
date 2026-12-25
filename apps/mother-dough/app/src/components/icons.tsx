import type { ReactNode } from 'react'

function Icon({ children, className = 'h-6 w-6' }: { children: ReactNode, className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  )
}

export const BackIcon = () => <Icon><path d="M15 5l-7 7 7 7" /></Icon>
export const CloseIcon = () => <Icon><path d="M6 6l12 12M18 6L6 18" /></Icon>
export const GoIcon = () => <Icon className="h-5 w-5"><path d="M9 5l7 7-7 7" /></Icon>
export const SettingsIcon = () => <Icon><path d="M12 8.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" /></Icon>
export const ShareIcon = () => <Icon><path d="M12 15V4M8 8l4-4 4 4M5 13v7h14v-7" /></Icon>
export const TickIcon = () => <Icon className="h-6 w-6 text-jam"><path d="M5 13l4 4L19 7" /></Icon>
