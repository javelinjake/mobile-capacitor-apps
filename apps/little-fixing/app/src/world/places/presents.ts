import type { RoomId, ThanksId, Who } from '@ld/little-fixing-core'
import type { Moment, Place, Sprite } from './types'
import { copyKey, hasHadTheirs, hasReward, presentWords, rooms, village, wishers, wishOf } from '@ld/little-fixing-core'
import { paintEverybody, paintThankYouShelf } from '../art/home/thanks'
import { icon, ICON_SIZE } from '../art/icons'
import { paintBunting } from '../art/months/seaside'

/**
 * Presents, where they ended up. Each one stands on something in its owner's place from the day you give it, so that you see
 * it every time you go by, and so does what everybody gives you back. What it stands on is said in `core/src/story/presents.ts`, and this is only how high that is.
 */

const TILE = 16
/** Pixels in front of what it stands on, so that it is never drawn behind that. Anybody at it is a whole tile further out. */
const IN_FRONT = 6

/** How far up the thing it stands on, and to the side of the middle of it, in art pixels. */
const STANDS: Partial<Record<Who, { up: number, aside?: number }>> = {
  'Arthur': { up: 9, aside: -3 },
  'Bex': { up: 15, aside: 4 },
  'Dev': { up: 21 },
  'Fitz': { up: 12 },
  'Ida': { up: 24, aside: -4 },
  'Ines': { up: 11, aside: 9 },
  'Joyce': { up: 25 },
  'Kit': { up: 0, aside: 3 },
  'Len': { up: 9, aside: -11 },
  'Mrs Lall': { up: 48, aside: -11 },
  'Noor': { up: 23, aside: 3 },
  'Olwen': { up: 14, aside: 6 },
  'Pat': { up: 23 },
  'Sunita': { up: 15, aside: -8 },
  'Tomasz': { up: 13, aside: -3 },
  'Wren': { up: 27, aside: 8 },
}

const given = (reward: ThanksId) => ({ save }: Pick<Moment, 'save'>) => hasReward(save, reward) ? 'plain' : null

/** What everybody gives you back between them, and where it goes. */
const THANKS: Partial<Record<RoomId, Sprite[]>> = {
  // Over the poster, which was only ever there until there was something better.
  'bedroom': [{ name: 'everybody', x: 1, feet: -20, looks: { plain: paintEverybody }, now: given('everybody') }],
  // Under the clock, on the panelling.
  'post-office': [{ name: 'thank-you-shelf', x: 34, feet: -2, looks: { plain: paintThankYouShelf }, now: given('thank-you-shelf') }],
  // Along the front of your table, from one post to the other.
  'pier': [{ name: 'stall-bunting', x: 160, feet: 208.3, looks: { plain: () => paintBunting(64, 4) }, now: ({ save }) => save.fitted['stall-pegs'] ? given('bunting')({ save }) : null, at: () => ({ x: 0, y: -10 }) }],
}

function standing(who: Who): Sprite {
  const { room, on } = presentWords[who]!.stands
  const { at } = rooms[room].things.find(({ id }) => id === on)!
  const [left, right] = [Math.min(...at.map(({ x }) => x)), Math.max(...at.map(({ x }) => x))]
  const { design, in: finish } = wishOf(village, who)!
  const { up, aside = 0 } = STANDS[who] ?? { up: 0 }
  return {
    name: `present-${who}`,
    x: Math.round((left + right + 1) / 2 * TILE - ICON_SIZE / 2) + aside,
    // In front of what it is on, and behind anybody who is standing at that.
    feet: (Math.max(...at.map(({ y }) => y)) + 1) * TILE + IN_FRONT,
    looks: { plain: () => icon(copyKey({ item: design, finish })) },
    now: ({ save }) => hasHadTheirs(save, who) ? 'plain' : null,
    at: () => ({ x: 0, y: -up - IN_FRONT }),
  }
}

/** The same places, with what you have given people in them. */
export function withPresentSprites(places: Record<RoomId, Place>): Record<RoomId, Place> {
  const all = wishers(village)
  return Object.fromEntries(Object.entries(places).map(([id, place]) => {
    const own = [...all.filter(who => presentWords[who]!.stands.room === id).map(standing), ...THANKS[id as RoomId] ?? []]
    return [id, own.length > 0 ? { ...place, sprites: [...place.sprites, ...own] } : place]
  })) as Record<RoomId, Place>
}
