import type { regattaGame } from '@ld/little-fixing-core'
import type { BigDayPageProps } from '../page-props'
import { regattaGame as game, halfDone } from '@ld/little-fixing-core'
import { useState } from 'react'
import { Heats } from './Heats'
import { Slip } from './Slip'

/** What came off your printer, as a hull. */
const HULL_OF: Record<string, regattaGame.HullId> = { 'hull-wide': 'wide', 'hull-long': 'long', 'hull-twin': 'twin' }

/**
 * The Regatta. You get a boat ready for this morning’s water, and then there are three heats, and all you can do about each
 * is set the sail to the flag, let go, and shout. Whatever you printed is yours, and there is a bucket with the other two in it.
 */
export function RegattaPage({ save, brought, style, isCalm, soFar, done, leave }: BigDayPageProps) {
  const [regatta] = useState(() => game.regattaFor(save))
  const yours = brought ? HULL_OF[brought] ?? null : null
  /** What there is to go on from, if the app was shut between two heats. */
  const [begun] = useState(() => game.fromBookmark(halfDone(save, 'regatta')?.bookmark))
  const [boat, setBoat] = useState<regattaGame.Boat>(begun?.boat ?? { hull: yours ?? 'wide', weight: 'middle' })
  const [isReady, setReady] = useState(begun !== null)
  const page = { save, regatta, boat, style, isCalm, leave }

  if (!isReady)
    return <Slip {...page} yours={yours} change={setBoat} ready={() => setReady(true)} />
  return <Heats {...page} been={begun?.sails.slice(0, game.HEATS - 1) ?? []} soFar={soFar} done={done} />
}
