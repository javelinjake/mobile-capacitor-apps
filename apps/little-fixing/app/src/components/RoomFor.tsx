import type { ReactElement } from 'react'

/** Words that change, with room kept for the longest of them, or for each of the longest few, so that nothing round them ever moves. */
export function RoomFor({ longest, className = '', children }: { longest: string | readonly string[], className?: string, children: ReactElement }) {
  return (
    <div className={`grid items-center [&>*]:[grid-area:1/1] ${className}`}>
      {[longest].flat().map(words => <p key={words} className="invisible" aria-hidden="true">{words}</p>)}
      {children}
    </div>
  )
}
