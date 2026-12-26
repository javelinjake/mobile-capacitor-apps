import type { ReactElement } from 'react'

/** Words that change, with room kept for the longest of them, so that nothing round them ever moves. */
export function RoomFor({ longest, className = '', children }: { longest: string, className?: string, children: ReactElement }) {
  return (
    <div className={`grid items-center [&>*]:[grid-area:1/1] ${className}`}>
      <p className="invisible" aria-hidden="true">{longest}</p>
      {children}
    </div>
  )
}
