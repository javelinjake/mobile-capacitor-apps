import type { ReactNode } from 'react'

function Line({ children, size = 24 }: { children: ReactNode, size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className="block flex-none" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  )
}

export const SettingsIcon = () => <Line><path d="M12 8.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" /></Line>
export const BackIcon = () => <Line><path d="M15 5l-7 7 7 7" /></Line>
export const CloseIcon = () => <Line><path d="M6 6l12 12M18 6L6 18" /></Line>
export const ShareIcon = () => <Line><path d="M12 15V4M8 8l4-4 4 4M5 13v7h14v-7" /></Line>

export function TickIcon() {
  return <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" className="block flex-none fill-none stroke-ink" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l5 5L20 7" /></svg>
}

export function MoreIcon() {
  return <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" className="block flex-none fill-none stroke-ink" strokeWidth="3.5"><path d="M9 5l7 7-7 7" /></svg>
}

/** What an upgrade does: a cup for more money, two people for more of them. */
export function KindIcon({ kind }: { kind: 'people' | 'money' }) {
  return (
    <svg viewBox="0 0 30 28" width="30" height="28" role="img" aria-label={kind === 'people' ? 'More people' : 'More money'} className="block flex-none fill-ink">
      {kind === 'people'
        ? (
            <>
              <circle cx="9" cy="8" r="4.5" />
              <path d="M2 26V17Q2 14 5 14H13Q16 14 16 17V26Z" />
              <circle cx="22" cy="8" r="4.5" />
              <path d="M18 26V17Q18 14 21 14H25Q28 14 28 17V26Z" />
            </>
          )
        : (
            <>
              <path d="M3 10H21V20Q21 26 15 26H9Q3 26 3 20Z" />
              <path d="M21 13q7 0 7 4.5t-7 4.5" className="fill-none stroke-ink" strokeWidth="3" />
              <path d="M9 6q-2-2 0-4M15 6q-2-2 0-4" className="fill-none stroke-ink" strokeWidth="2.5" strokeLinecap="round" />
            </>
          )}
    </svg>
  )
}
