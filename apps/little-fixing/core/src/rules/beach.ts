import type { Save } from './types'
import data from './beach.json'
import { DAYS_IN_A_MONTH, firstOfTheMonth } from './calendar'
import { createDice } from './dice'
import { addFinish } from './finishes'
import { hasReward } from './rewards'
import { village } from './village'
import { weatherOn } from './weather'

/**
 * The beach: what the tide leaves each morning, what you pick up, and the ten bits at a time that Dov’s tubs turn into
 * filament. Nobody ever asks you to go. The numbers are in `beach.json`.
 */

export type Beach = 'tideline' | 'sandbank'
export const TUBS = ['tops', 'rope', 'not-plastic'] as const
export type Tub = typeof TUBS[number]

/** Something small to sort. Two of the three tubs melt. */
export interface Bit {
  id: string
  tub: Tub
  /** How many there are for the belt to draw from: no more of one than this in any ten. */
  inTheBag: number
}

/** Something that is not for melting. */
export interface Find {
  id: string
  from: 'toys' | 'boats' | 'village' | 'sandbank'
  on: Beach
}

interface Tide {
  /** Places on the sand where something can be lying. */
  spots: number
  fewest: number
  most: number
  /** How many there are when it blew all night. */
  afterWind: number
  /** Mornings out of the seven in a month with a find among them. */
  findMornings: number
  /** What one thing comes to, in bits for the belt. Things are bigger on the sandbank. */
  bitsEach: number
}

export const beachRules = data as Record<Beach, Tide> & { fromDay: number, bitsAGo: number, printsAGo: number, rightForEven: number, bits: Bit[], finds: Find[] }
export const { bits, finds } = beachRules
/** How many bits go along the belt in one go. */
export const BITS_A_GO = beachRules.bitsAGo

/** One thing lying on the sand. */
export type Washed = { bit: string } | { find: string }

/** The tide has been out far enough to walk along it. For the first few days it has not. */
export const isTideOut = ({ day }: Pick<Save, 'day'>): boolean => day >= beachRules.fromDay

/** Mags takes you once you have done what the harbour needed. */
export const isSandbankOpen = (save: Pick<Save, 'rewards'>): boolean => hasReward(save, 'harbour')

/** What is lying where this morning, by spot: a bit, or the place of the find if there is one. The same however often you ask. */
type Layout = ReadonlyMap<number, string | null>
const laid = new Map<Beach, { key: string, layout: Layout }>()

/** Asked of every spot, for every step you take on the sand, so today’s is kept. */
function layoutOf(save: Pick<Save, 'seed' | 'day'>, where: Beach): Layout {
  const key = `${save.seed}/${save.day}`
  const known = laid.get(where)
  if (known?.key === key)
    return known.layout
  const { spots, fewest, most, afterWind } = beachRules[where]
  const dice = createDice(save, `tide-${where}`)
  const count = weatherOn(save) === 'wind' ? afterWind : dice.int(fewest, most)
  const taken = dice.shuffle(Array.from({ length: spots }, (_, spot) => spot)).slice(0, count)
  const isFind = isFindMorning(save, where)
  const layout = new Map(taken.map((spot, index) => [spot, index === 0 && isFind ? null : dice.pick(bits).id]))
  laid.set(where, { key, layout })
  return layout
}

/** So many mornings out of every seven, and the dice say which. That is what makes it steady: no month goes without. */
export function isFindMorning({ seed, day }: Pick<Save, 'seed' | 'day'>, where: Beach): boolean {
  const first = firstOfTheMonth(day)
  const mornings = Array.from({ length: DAYS_IN_A_MONTH }, (_, index) => first + index)
  return createDice({ seed, day: first }, `find-mornings-${where}`).shuffle(mornings).slice(0, beachRules[where].findMornings).includes(day)
}

/**
 * The tide has its own order for them, and goes round it: always the first one you have fewest of. So it is one you have
 * not got for as long as there are any, and none comes round again before all the others have. With no more than three or
 * four a month, that is never twice in a week.
 */
export function nextFind({ seed, finds: got }: Pick<Save, 'seed' | 'finds'>, where: Beach): Find {
  const order = createDice({ seed, day: 0 }, `finds-${where}`).shuffle(finds.filter(({ on }) => on === where))
  return order.reduce((best, find) => (got[find.id] ?? 0) < (got[best.id] ?? 0) ? find : best)
}

const spotKey = (where: Beach, spot: number) => `${where}-${spot}`
const takenToday = ({ day, beach }: Save) => beach.day === day ? beach.taken : []

/** What is lying on this spot now, or null when there is nothing, or you have had it. */
export function lyingAt(save: Save, where: Beach, spot: number): Washed | null {
  const bit = layoutOf(save, where).get(spot)
  if (bit === undefined || takenToday(save).includes(spotKey(where, spot)))
    return null
  return bit === null ? { find: nextFind(save, where).id } : { bit }
}

/** Everything there is to pick up on it now. */
export function lyingOn(save: Save, where: Beach): Washed[] {
  return Array.from({ length: beachRules[where].spots }, (_, spot) => lyingAt(save, where, spot)).filter(washed => washed !== null)
}

/** Into your bag, or into your pocket for good. What is picked up stays picked up until tomorrow’s tide. */
export function pickUpFromBeach(save: Save, where: Beach, spot: number): Save {
  const washed = lyingAt(save, where, spot)
  if (!washed)
    return save
  const { bits: before, ...beach } = save.beach
  const after = { ...save, beach: { ...beach, day: save.day, taken: [...takenToday(save), spotKey(where, spot)], bits: before } }
  return 'find' in washed
    ? { ...after, finds: { ...save.finds, [washed.find]: (save.finds[washed.find] ?? 0) + 1 } }
    : { ...after, beach: { ...after.beach, bits: before + beachRules[where].bitsEach } }
}

/** You have been down there and picked something up, once at least. */
export const hasBeenToTheBeach = ({ beach }: Pick<Save, 'beach'>): boolean => beach.day > 0

export const canSort = ({ beach }: Pick<Save, 'beach'>): boolean => beach.bits >= BITS_A_GO

/** How many tens you have wound. It settles which ten come next, so they wait for you as long as you like. */
const tensWound = ({ beach }: Pick<Save, 'beach'>): number => beach.wound ?? 0

/** What you have put in the tubs already out of the ten on the belt, in the order it came along. There is always one to go, however many a go was when it was saved. */
export const inTheTubs = ({ beach }: Pick<Save, 'beach'>): readonly Tub[] => (beach.tubs ?? []).slice(0, BITS_A_GO - 1)

/**
 * The next ten along the belt. Out of a bag, so there are never ten shells, and with something for every tub. Shut the
 * page, pick up some more or come back in a week, and they are the same ten.
 */
export function onTheBelt(save: Pick<Save, 'seed' | 'beach'>): Bit[] {
  const dice = createDice({ seed: save.seed, day: 0 }, `belt-${tensWound(save)}`)
  const bag = dice.shuffle(bits.flatMap(bit => Array.from({ length: bit.inTheBag }, () => bit)))
  const oneEach = TUBS.map(tub => bag.findIndex(bit => bit.tub === tub))
  const rest = bag.filter((_, index) => !oneEach.includes(index))
  return dice.shuffle([...oneEach.map(index => bag[index]!), ...rest].slice(0, BITS_A_GO))
}

export const isRight = (bit: Bit, tub: Tub): boolean => bit.tub === tub

/** Enough of them in the right tub that it melts into one thing. What does not melt makes the lumps. */
export const comesOutEven = (right: number): boolean => right >= beachRules.rightForEven

/** One bit into a tub. It stays there, whatever else you do in between, and the tenth winds them. */
export function putInTub(save: Save, tub: Tub): Save {
  if (!canSort(save))
    return save
  const tubs = [...inTheTubs(save), tub]
  return tubs.length < BITS_A_GO ? { ...save, beach: { ...save.beach, tubs } } : windBeach(save, tubs)
}

/**
 * All ten sorted, melted and wound: a few prints of Beach, however it went. `into` is the tub each went in, in the order
 * they came along. The lumpy ones print the same, and look it.
 */
export function windBeach(save: Save, into: readonly Tub[]): Save {
  if (!canSort(save) || into.length !== BITS_A_GO)
    return save
  const right = onTheBelt(save).filter((bit, index) => isRight(bit, into[index]!)).length
  const { lumpy = 0, tubs: _, ...beach } = save.beach
  const lumps = lumpy + (comesOutEven(right) ? 0 : beachRules.printsAGo)
  const after = { ...save, beach: { ...beach, bits: beach.bits - BITS_A_GO, wound: tensWound(save) + 1, ...(lumps > 0 ? { lumpy: lumps } : {}) } }
  return addFinish(village, after, 'beach', beachRules.printsAGo)
}
