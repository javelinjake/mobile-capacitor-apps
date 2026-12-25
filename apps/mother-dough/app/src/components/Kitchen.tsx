import type { ReactNode } from 'react'

/**
 * The tablecloth on the wall and the shelf under it, right across the screen. What is given stands on the shelf.
 * `isPink` is for when he has doubled.
 */
export function Kitchen({ children, isPink = false, className = '' }: { children: ReactNode, isPink?: boolean, className?: string }) {
  return (
    <div className={`relative flex min-h-0 flex-col ${className}`}>
      <div className={`flex min-h-0 flex-1 flex-col ${isPink ? 'gingham gingham-blush' : 'gingham'}`}>{children}</div>
      <div className="h-[1.625rem] shrink-0 bg-shelf" />
      <div className="h-2.5 shrink-0 bg-shelf-edge" />
    </div>
  )
}
