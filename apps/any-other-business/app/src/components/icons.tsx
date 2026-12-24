import type { ReactNode } from 'react'

function LineIcon({ children, size = 24, width = 2.2 }: { children: ReactNode, size?: number, width?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
      {children}
    </svg>
  )
}

export const BackIcon = () => <LineIcon size={28} width={2.6}><path d="M15 5l-7 7 7 7" /></LineIcon>
export const CloseIcon = () => <LineIcon size={26} width={2.6}><path d="M6 6l12 12M18 6L6 18" /></LineIcon>
export const EndingsIcon = () => <LineIcon><path d="M6 3h12v18l-6-4-6 4z" /></LineIcon>
export const RegularsIcon = () => <LineIcon><path d="M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-5 4-7 8-7s8 2 8 7" /></LineIcon>
export const SettingsIcon = () => <LineIcon><path d="M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" /></LineIcon>
export const ShareIcon = () => <LineIcon size={22} width={2.4}><path d="M12 15V4M8 8l4-4 4 4M5 13v6h14v-6" /></LineIcon>
