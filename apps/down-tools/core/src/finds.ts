import type { Balance } from './config'
import { createRng, hashSeed } from '@ld/utils/random/rng'

/** Shelves, in the order they are on the wall. */
export const SHELF_IDS = ['garden', 'kitchen', 'pockets', 'street', 'old', 'extinct', 'boats', 'room', 'odd'] as const
export type ShelfId = typeof SHELF_IDS[number]

export interface FindKind {
  id: string
  shelf: ShelfId
  /** The courses it turns up between. */
  from: number
  to: number
  /** What it is worth against an ordinary find. */
  worth: number
}

function shelf(id: ShelfId, rows: [id: string, from: number, to: number, worth: number][]): FindKind[] {
  return rows.map(([find, from, to, worth]) => ({ id: find, shelf: id, from, to, worth }))
}

const LAST = Number.POSITIVE_INFINITY

export const FINDS: readonly FindKind[] = [
  ...shelf('garden', [['marbles', 2, 80, 0.8], ['gnome', 3, 90, 1.1], ['bone', 3, 100, 0.7], ['toy_car', 2, 80, 1], ['cricket_ball', 4, 90, 0.9], ['trowel', 6, 110, 0.9]]),
  ...shelf('kitchen', [['teapot', 2, 90, 1], ['jam_jar', 5, 100, 0.8], ['milk_bottle', 4, 100, 0.8], ['duck', 10, 130, 1.1], ['kettle', 30, 190, 1.1], ['bath', 40, 220, 1.9], ['loo', 50, 240, 1.6]]),
  ...shelf('pockets', [['boot', 6, 130, 0.9], ['specs', 8, 140, 1], ['coins', 8, 160, 1.4], ['clock', 12, 160, 1.2], ['pipe', 12, 170, 1.1], ['key', 18, 210, 1.3], ['umbrella', 28, 200, 1.1], ['suitcase', 32, 220, 1.3]]),
  ...shelf('street', [['cone', 18, 420, 0.8], ['wireless', 30, 240, 1.4], ['telly', 36, 250, 1.5], ['bicycle', 44, 260, 1.6], ['post_box', 48, 270, 1.8], ['car', 44, 280, 2.2], ['phone_box', 50, 290, 2.2]]),
  ...shelf('old', [['horseshoe', 10, 200, 1.1], ['jug', 34, 260, 1.6], ['roman_coin', 38, 280, 1.7], ['helmet', 60, 300, 2], ['viking', 72, 340, 2], ['sword', 78, 380, 2.1], ['pickaxe', 90, 400, 1.4]]),
  ...shelf('extinct', [['shark_tooth', 24, 400, 1.2], ['ammonite', 28, 420, 1.3], ['egg', 110, 560, 2], ['skull', 130, 600, 2.4]]),
  ...shelf('boats', [['anchor', 60, 480, 1.6], ['lamp', 104, 520, 1.8], ['chest', 110, 620, 1.7], ['oar', 160, 640, 1.4], ['bottle', 170, 700, 1.8], ['diver', 180, 720, 2.1]]),
  ...shelf('room', [['trumpet', 66, 500, 1.6], ['cage', 104, 480, 1.5], ['grandfather', 180, 760, 2.2], ['piano', 190, 800, 2.6], ['bust', 200, 820, 2.4], ['disco', 260, LAST, 2.4]]),
  ...shelf('odd', [['daves_bucket', 150, LAST, 1.8], ['door', 170, LAST, 2.1], ['right_boot', 250, LAST, 2.2], ['crystal', 250, LAST, 2.3], ['ice_cream', 270, LAST, 2], ['golden_gnome', 320, LAST, 3], ['crown', 360, LAST, 3], ['robot', 400, LAST, 2.7], ['saucer', 450, LAST, 3.2]]),
]

const BY_ID = new Map(FINDS.map(find => [find.id, find]))

export function findKind(id: string): FindKind | undefined {
  return BY_ID.get(id)
}

/**
 * What is buried in a course, if anything. It depends only on the garden and the course, so what is drawn in the ground
 * ahead is what comes out of it, whatever the player buys on the way.
 */
export function findIn(balance: Balance, seed: number, hole: number, course: number): FindKind | null {
  const { first, chance, from } = balance.finds
  const promised = hole === 0 ? first[course] : undefined
  if (promised)
    return BY_ID.get(promised)!
  if (course < from)
    return null
  const rng = createRng(hashSeed(seed, hole, 'find', course))
  if (rng.next() >= chance)
    return null
  const here = FINDS.filter(find => course >= find.from && course <= find.to)
  return here.length > 0 ? rng.pick(here) : null
}

/** Stars earned by finding `count` of something. */
export function starsFor(balance: Balance, count: number): number {
  return balance.finds.stars.filter(need => count >= need).length
}

/** Every star on the wall. */
export function starsOn(balance: Balance, shelf: Readonly<Record<string, number>>): number {
  return FINDS.reduce((total, find) => total + starsFor(balance, shelf[find.id] ?? 0), 0)
}

/** Shelves with at least one of everything that belongs on them. */
export function fullShelves(shelf: Readonly<Record<string, number>>): ShelfId[] {
  return SHELF_IDS.filter(id => FINDS.every(find => find.shelf !== id || (shelf[find.id] ?? 0) > 0))
}
