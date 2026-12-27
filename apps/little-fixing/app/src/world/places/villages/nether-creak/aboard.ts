import type { Direction, Tile } from '@ld/little-fixing-core'
import type { Crossing } from '@/game/crossing'
import { rooms, TILE } from '@ld/little-fixing-core'
import { FERRY } from '../../../art/villages/nether-creak/layout'

/** Where the ferry is, and the feet of whoever is on it, in art pixels. `turned` is the way they all face as it goes round. */
export interface Aboard { ferry: Tile, you: Tile | null, osk: Tile | null, turned: Direction | null }

/** From the left end of the deck, and up from the bottom of it. Osk has the end with the oar. */
const DECK = { osk: 12, you: 29, up: 8 }
/** How big a circle it goes round in, and how much flatter it looks from here. */
const CIRCLE = { x: 16, y: 10 }
/** Which way they face, a quarter of the way round at a time. */
const ROUND: Record<'left' | 'right', Direction[]> = { right: ['right', 'down', 'left', 'up'], left: ['left', 'down', 'right', 'up'] }

/** Slow to leave and slow to arrive. */
const ease = (share: number) => share * share * (3 - 2 * share)
const between = (from: Tile, to: Tile, share: number): Tile => ({ x: Math.round(from.x + (to.x - from.x) * share), y: Math.round(from.y + (to.y - from.y) * share) })

/** The middle of the bottom of a tile. */
const feetOn = ({ x, y }: Tile): Tile => ({ x: x * TILE + TILE / 2, y: (y + 1) * TILE })

/** Null when it is tied up with nobody on. */
export function aboard(afloat: Crossing['afloat']): Aboard | null {
  if (!afloat)
    return null
  const { along, round, heading, shore, isShort } = afloat
  const angle = ease(round) * Math.PI * 2
  const way = heading === 'right' ? 1 : -1
  const ferry = {
    x: Math.round(ease(along) * (FERRY.goes - (isShort ? FERRY.short : 0)) + way * Math.sin(angle) * CIRCLE.x),
    y: Math.round((1 - Math.cos(angle)) * CIRCLE.y),
  }
  const deck = (across: number) => ({ x: FERRY.home + ferry.x + across, y: FERRY.feet - DECK.up + ferry.y })
  return {
    ferry,
    turned: round > 0 && round < 1 ? ROUND[heading][Math.floor((ease(round) * 4 + 0.5) % 4)]! : null,
    you: afloat.you === null ? null : between(feetOn(shore), deck(DECK.you), afloat.you),
    osk: afloat.osk === null ? null : between(feetOn(along === 1 ? rooms['nether-creak'].entrances['off-the-ferry-mill']!.at : rooms['nether-creak'].spots.stage!.at), deck(DECK.osk), afloat.osk),
  }
}
