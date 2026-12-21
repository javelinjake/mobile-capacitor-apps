import type { ReactNode } from 'react'
import { useSettle } from '@/hooks/use-settle'

/**
 * Wraps the buttons of a screen that appears straight after a game (a result, or the next try): they are dimmed and
 * take no taps for a moment, so a tap meant for the game does not land on them. `active: false` skips the wait.
 */
export function Settle({ children, active = true, className = 'flex flex-col gap-3' }: { children: ReactNode, active?: boolean, className?: string }) {
  const settled = useSettle(active)
  return (
    <div className={`${className} transition-opacity duration-200 ${settled ? '' : 'opacity-40'}`} inert={!settled} aria-busy={!settled}>
      {children}
    </div>
  )
}
