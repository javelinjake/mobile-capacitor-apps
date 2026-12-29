import type { ReactNode } from 'react'
import { Link } from 'react-router'

/**
 * The bar across the top of a menu screen: a big orange back button, the title between two runs of cyan and orange
 * chevrons, and room on the right for one action. Every menu uses it, so they look like one game.
 */
export function ScreenHeader({ title, back, end }: { title: string, back?: string | (() => void), end?: ReactNode }) {
  return (
    <header className="flex items-center gap-2 px-3 py-2">
      {typeof back === 'string' && <Link to={back} className="btn-back" aria-label="Back">←</Link>}
      {typeof back === 'function' && <button type="button" onClick={back} className="btn-back" aria-label="Back">←</button>}
      {!back && <span className="w-12" />}
      <span className="chevrons chevrons-cyan" aria-hidden />
      <h1 className="flex-1 truncate text-center text-2xl sm:text-3xl">{title}</h1>
      <span className="chevrons chevrons-orange" aria-hidden />
      {end ?? <span className="w-12" />}
    </header>
  )
}
