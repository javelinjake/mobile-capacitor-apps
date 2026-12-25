import type { Moment, Sprite } from './types'
import { paintLifebelt } from '../art/kit/harbour-things'
import { paintBeachHuts, paintBuoy, paintFoldedDeckchairs, paintSailingBoat, paintSailingBoatLit } from '../art/street/beach'
import { paintDeckchair, paintSandcastle } from '../art/street/things'
import { catSprite } from './common'
import { takeTurns } from './types'

/** The bit of beach below the high street, and what goes by on the water. */

export const HUTS_AT = { x: 13, feet: 364 }

/** Seconds for the sailing boat to go all the way across. Nobody aboard is in a hurry. */
const CROSSING = 110
const FROM = 770
const TO = -60
const BOAT = { x: 520, feet: 407 }

/** From the harbour towards your house, with the swell under it. */
export function boatAt({ now, isCalm }: Pick<Moment, 'now' | 'isCalm'>): { x: number, y: number } {
  if (isCalm)
    return { x: 0, y: 0 }
  // It starts part of the way over, so there is a sail to see the first time you look.
  const along = (now / CROSSING + 0.3) % 1
  return { x: Math.round((TO - FROM) * along + FROM - BOAT.x), y: Math.round(Math.sin(now * 1.3)) }
}

export const beach: Sprite[] = [
  { name: 'beach-huts', ...HUTS_AT, looks: { plain: paintBeachHuts } },
  { name: 'folded-deckchairs', x: 93, feet: 320, looks: { plain: paintFoldedDeckchairs } },
  { name: 'lifebelt', x: 456, feet: 336, looks: { plain: paintLifebelt } },
  { name: 'deckchair', x: 188, feet: 350, looks: { plain: paintDeckchair } },
  // In the deckchair, not under it.
  { ...catSprite(192, 350.5), at: () => ({ x: 0, y: -7 }) },
  { name: 'sandcastle', x: 122, feet: 368, looks: { plain: paintSandcastle } },
  { name: 'buoy', x: 330, feet: 402, looks: { plain: paintBuoy }, at: moment => ({ x: 0, y: moment.isCalm ? 0 : Math.round(Math.sin(moment.now * 1.7) * 1.2) }) },
  { name: 'boat', ...BOAT, looks: { one: () => paintSailingBoat(0), two: () => paintSailingBoat(1) }, now: moment => ['one', 'two'][takeTurns(moment, 2, 0.5)]!, at: boatAt },
  { name: 'boat-lit', ...BOAT, looks: { plain: paintSailingBoatLit }, isLit: true, at: boatAt },
]
