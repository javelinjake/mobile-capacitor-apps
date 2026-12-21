import type { GameResponse } from '@ld/pixel-pitch-core'
import { useEffect, useRef } from 'react'
import { useServerNow } from './server-clock'

/**
 * Asks again a second after each of `moments` (server time) still to come, for a view that changes by itself then: a
 * kick-off, a reveal, a result coming in. Give every moment the view waits for, not just the next: an answer at the
 * first may not change the list, and the later ones must still be asked about. A moment already past is skipped (the
 * answer on screen came after it, or the query's own refetch covers it). Planned afresh whenever the club is read
 * again, since its server time is the clock kept here.
 */
export function useRefetchAt(moments: number | readonly number[] | undefined, refetch: () => unknown, game: GameResponse) {
  const now = useServerNow(game)
  const clockRef = useRef(now)
  useEffect(() => {
    clockRef.current = now
  }, [now])
  // A string, so the plan only changes when the moments do, not when a new array with the same ones is passed.
  const plan = moments === undefined ? '' : [moments].flat().join(',')
  useEffect(() => {
    if (plan === '')
      return
    // One timer at a time, each waiting from where the last one fired, all measured from the clock now.
    const start = clockRef.current
    const ahead = plan.split(',').map(Number).filter(moment => moment > start).sort((a, b) => a - b)
    let timer: ReturnType<typeof setTimeout> | undefined
    let waited = 0
    const next = () => {
      const moment = ahead.shift()
      if (moment === undefined)
        return
      const wait = moment - start + 1000 - waited
      waited += wait
      timer = setTimeout(() => {
        void refetch()
        next()
      }, wait)
    }
    next()
    return () => clearTimeout(timer)
  }, [plan, refetch, game.now])
}
