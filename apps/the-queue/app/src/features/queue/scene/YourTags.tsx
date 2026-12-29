import { PICTURE, writeJoined, writeMoney } from '@ld/the-queue-core'
import { useEffect, useState } from 'react'
import { game, useGame } from '@/lib/game/game'
import { SCENE } from './layout'

/** From your feet to just over your head, and to just past the tea table, for a person of size 1. */
const HEAD = 51
const PAST_THE_TABLE = { across: 70, up: 12 }

/** True for a moment after a tap that counted. */
function useJustTapped(taps: number): boolean {
  const [seen, setSeen] = useState(taps)
  useEffect(() => {
    const timer = setTimeout(() => setSeen(taps), PICTURE.joinedFor * 1000)
    return () => clearTimeout(timer)
  }, [taps])
  return seen !== taps
}

/** Where something is in the picture, from the left and from the bottom. */
const at = (x: number, y: number) => ({ left: `${x / SCENE.width * 100}%`, bottom: `${(1 - y / SCENE.height) * 100}%` })

const TAG = 'pointer-events-none absolute z-20 whitespace-nowrap rounded-full bg-white px-2.5 py-0.5 text-[0.9375rem] font-extrabold leading-[1.35]'

/**
 * Which one's you, what your last tap did, and the money coming in for the tea. All of it can be read elsewhere on the
 * screen, so a screen reader skips it.
 */
export function YourTags({ you }: { you: { x: number, y: number, scale: number } }) {
  const { taps, brought, sales, sold } = useGame(view => view.now)
  const isStopped = useGame(() => game.isStopped())
  const isAway = useGame(view => view.save.away !== null)
  const justTapped = useJustTapped(taps)
  const label = isStopped ? 'They’ve stopped. Wave them on.' : justTapped ? writeJoined(brought) : 'You'
  return (
    <div aria-hidden="true">
      {isAway || sales === 0
        ? null
        : <p key={`sale ${sales}`} className={`${TAG} rises`} style={at(you.x + PAST_THE_TABLE.across * you.scale, you.y - PAST_THE_TABLE.up * you.scale)}>{`+${writeMoney(sold)}`}</p>}
      <p key={justTapped ? `tap ${taps}` : label} className={`${TAG} ${justTapped ? 'say' : ''}`} style={{ ...at(you.x, you.y - HEAD * you.scale), translate: 'max(-50%, -1.5rem)' }}>{label}</p>
    </div>
  )
}
