import type { Rng } from '@ld/utils/random/rng'
import type { Copy } from './finishes'
import type { Answer, Save, Village } from './types'
import { isDesign } from './designs'
import { createDice } from './dice'
import { copyKey, copySells, readCopy } from './finishes'
import { moreAtTheStall } from './presents'
import { stallSells } from './rewards'
import { rules } from './village'

/**
 * Who stops at the stall, what they are after, and what they make of your answer. There are four kinds of customer, and one
 * answer that suits each of them best. You can tell which it is from what they say and how they stand, and `check` holds the
 * words to that. Nobody minds a wrong one: at worst it goes back in the box.
 */

export type CustomerKind
  /** Wants to know whose it was. */
  = | 'neighbour'
    /** Wants to pay less for it, and then has two. */
    | 'bargain'
    /** Wants it because there are not many. */
    | 'collector'
    /** Has no idea what it is, and nor have the people behind them. */
    | 'unsure'

export const CUSTOMER_KINDS: CustomerKind[] = ['neighbour', 'bargain', 'collector', 'unsure']
export const ANSWERS: Answer[] = ['whose', 'ticket', 'fifth-off', 'show']
export const BEST_ANSWER: Record<CustomerKind, Answer> = { neighbour: 'whose', bargain: 'fifth-off', collector: 'ticket', unsure: 'show' }

/** Somebody who has picked something up and wants a word about it. */
export interface Talker extends Copy {
  /** From 0: the order they come in, and where their answer goes in `closeStall`. */
  index: number
  kind: CustomerKind
  /** What the ticket says. */
  price: number
  /** What else goes if you say the right thing: a second one for them, or something for each of the people who stopped to watch. */
  others: string[]
}

export interface StallDay {
  talkers: Talker[]
  /** The rest, which sell at the ticket price without a word. As the box has them: `readCopy` for the finish. */
  quietly: string[]
  /** What was at the front and just right for tonight, and what it went for: `at-the-front.ts`. */
  front?: Sold
}

/** One thing out of the box, as the box calls it, and what it went for. */
export interface Sold {
  key: string
  paid: number
}

export interface Sale {
  bought: boolean
  /** Pounds, for the one in their hand. Nothing when they put it back. */
  paid: number
  /** Whatever else went because of it. */
  others: Sold[]
}

/** What there is to put out: all of the box, without what you are keeping. */
export function toPutOut({ stock, keptBack }: Pick<Save, 'stock' | 'keptBack'>): string[] {
  return Object.keys(stock).filter(key => stock[key]! > 0 && !keptBack.includes(key)).sort()
}

/** This stays in the box from now on, or goes out with the rest again. */
export function keepBack(save: Save, key: string): Save {
  return { ...save, keptBack: save.keptBack.includes(key) ? save.keptBack.filter(other => other !== key) : [...save.keptBack, key] }
}

/** What goes on the table tonight. There is one of each thing before there are two of any, up to as many as sell in an evening. */
export function onTheTableTonight(save: Save): string[] {
  const kinds = createDice(save, 'table').shuffle(toPutOut(save))
  const holds = stallSells(save)
  const table: string[] = []
  for (let copy = 1; table.length < holds && kinds.some(key => save.stock[key]! >= copy); copy++)
    table.push(...kinds.filter(key => save.stock[key]! >= copy))
  return table.slice(0, holds)
}

/** You can only say whose it was when it was somebody's: one of the 60 parts, and not a dragon egg. */
export function hasStory(village: Village, item: string): boolean {
  return village.parts.some(({ id }) => id === item)
}

/** What each kind would pick up. A collector has no time for anything ordinary, so what you put out says who stops. */
function catchesTheEye(village: Village, kind: CustomerKind, key: string): boolean {
  const { item, finish } = readCopy(key)
  switch (kind) {
    case 'neighbour': return hasStory(village, item)
    case 'collector': return finish !== undefined || isDesign(village, item)
    default: return true
  }
}

/** Somebody else, out of whoever there is anything for. Nobody is not sure about the very last thing on the table. */
function nextCustomer(village: Village, left: readonly string[], before: CustomerKind | undefined, dice: Rng): CustomerKind | null {
  const could = CUSTOMER_KINDS.filter(kind => left.some(key => catchesTheEye(village, kind, key)) && (kind !== 'unsure' || left.length > 1))
  const fresh = could.filter(kind => kind !== before)
  return fresh.length > 0 ? dice.pick(fresh) : could[0] ?? null
}

/** Who comes this evening and what they pick up, out of what is on the table. The same evening every time you look. What has gone from the front has gone before any of them. */
export function stallDay(village: Village, save: Save, front?: Sold): StallDay {
  const dice = createDice(save, 'stall')
  const { fewestToTalk, mostToTalk, watchers } = village.rules.stall
  const left = onTheTableTonight(save)
  // It has the place of one like it. If there was no room for one, it has the last place there is.
  if (front)
    left.splice(left.includes(front.key) ? left.indexOf(front.key) : -1, 1)
  const talking = dice.int(fewestToTalk, mostToTalk) + moreAtTheStall(village, save)
  const take = (choices: readonly string[]): string => left.splice(left.indexOf(dice.pick(choices)), 1)[0]!
  const talkers: Talker[] = []
  while (talkers.length < talking && left.length > 0) {
    const kind = nextCustomer(village, left, talkers.at(-1)?.kind, dice)!
    const theirs = left.filter(key => catchesTheEye(village, kind, key))
    // Two for the price of nearly two: it is the same thing again, whenever there is one.
    const twins = theirs.filter(key => theirs.filter(other => other === key).length > 1)
    const key = take(kind === 'bargain' && twins.length > 0 ? twins : theirs)
    const wants = kind === 'bargain' ? 1 : kind === 'unsure' ? watchers : 0
    const others = Array.from({ length: Math.min(wants, left.length) }, () => take(kind === 'bargain' && left.includes(key) ? [key] : left))
    const copy = readCopy(key)
    talkers.push({ index: talkers.length, ...copy, kind, price: copySells(village, copy), others })
  }
  return { talkers, quietly: left, ...front && { front } }
}

/** "Call it £18": a fifth off, in whole pounds. */
export function fifthOff(price: number): number {
  return Math.round(price * (100 - rules.stall.knocksOff) / 100)
}

const putBack: Sale = { bought: false, paid: 0, others: [] }

/**
 * What a talker does with your answer. A neighbour and somebody who is not sure pay what is on the ticket, whatever you say. A bargain hunter
 * and a collector want one thing said, and put it back for any other.
 */
export function answer(village: Village, { kind, price, others }: Pick<Talker, 'kind' | 'price' | 'others'>, says: Answer): Sale {
  const worth = (key: string) => copySells(village, readCopy(key))
  const isBest = says === BEST_ANSWER[kind]
  switch (kind) {
    case 'neighbour': return { bought: true, paid: price, others: [] }
    case 'collector': return isBest ? { bought: true, paid: price, others: [] } : putBack
    case 'bargain': return isBest ? { bought: true, paid: fifthOff(price), others: others.map(key => ({ key, paid: fifthOff(worth(key)) })) } : putBack
    case 'unsure': return { bought: true, paid: price, others: isBest ? others.map(key => ({ key, paid: worth(key) })) : [] }
  }
}

/** Somebody who heard whose it was goes home and says so, and a friend of theirs will want one on Monday. */
export function tellsAFriend(village: Village, { kind, item }: Pick<Talker, 'kind' | 'item'>, says: Answer): boolean {
  return kind === 'neighbour' && says === 'whose' && hasStory(village, item)
}

/** Everything that has left the table, by what the box calls it, and what each came to. */
export function whatWent(village: Village, { talkers, quietly, front }: StallDay, answers: readonly Answer[]): Sold[] {
  const talked = talkers.flatMap((talker) => {
    const { bought, paid, others } = answer(village, talker, answers[talker.index] ?? 'ticket')
    return bought ? [{ key: copyKey(talker), paid }, ...others] : []
  })
  return [...front ? [front] : [], ...talked, ...quietly.map(key => ({ key, paid: copySells(village, readCopy(key)) }))]
}
