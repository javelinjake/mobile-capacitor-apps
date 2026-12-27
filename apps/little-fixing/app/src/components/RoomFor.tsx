import type { ReactElement } from 'react'

/**
 * Words that change, with room kept for the longest of them, so that nothing round them ever moves. Give it all of them when
 * they are close: the one with the most letters is not always the one that takes the most lines.
 */
export function RoomFor({ longest, className = '', children }: { longest: string | readonly string[], className?: string, children: ReactElement }) {
  return (
    <div className={`grid items-center [&>*]:[grid-area:1/1] ${className}`}>
      {[longest].flat().map(words => <p key={words} className="invisible" aria-hidden="true">{words}</p>)}
      {children}
    </div>
  )
}
