import type { Save, Who } from '../../rules/types'
import { bigDayDice } from '../../rules/big-day'
import numbers from './numbers.json'

/**
 * Bonfire Night: a box of ten fireworks of seven kinds, and you say what order they go up in. Any order is a good show.
 * Five people have each asked for something, though, and there is always at least one order that has all five of them in it.
 */

export type Kind = 'fountain' | 'wheel' | 'candle' | 'rocket' | 'willow' | 'crackler' | 'whistler'
export type Colour = 'gold' | 'silver' | 'red' | 'green' | 'blue' | 'violet'

export const KINDS = numbers.kinds as Kind[]
export const PLACES = numbers.places
/** The first five, and the second five. */
export const HALF = numbers.half

/** Ten places in a row in the sand, and what is in each of them. */
export type Order = readonly (Kind | null)[]
export const NOTHING_OUT: Order = Array.from({ length: PLACES }, () => null)

/** What somebody has asked for. */
export type Wish = { who: Who } & (
  | { wants: 'first' | 'last' | 'early' | 'late' | 'number-four' | 'together' | 'after-whistler', kind: Kind }
  | { wants: 'before', kind: Kind, then: Kind }
  | { wants: 'never-two' | 'whistler-middle' }
)
export type Wants = Wish['wants']

/** Whether they have got it. Null is for when it could still go either way. */
export type Granted = true | false | null

const dice = (save: Pick<Save, 'seed' | 'day'>, label: string) => bigDayDice(save, 'bonfire-night', label)

/** What is in the box this year: one of everything, and three more. There is only ever one that whistles. */
export function boxFor(save: Pick<Save, 'seed' | 'day'>): Kind[] {
  const more = dice(save, 'box').shuffle(numbers.extras as Kind[]).slice(0, PLACES - KINDS.length)
  return KINDS.flatMap(kind => more.includes(kind) ? [kind, kind] : [kind])
}

/** How many of one kind are still in it. */
export function leftOf(box: readonly Kind[], order: Order, kind: Kind): number {
  const count = (kinds: readonly (Kind | null)[]) => kinds.filter(each => each === kind).length
  return count(box) - count(order)
}

/** One put in a place. Whatever was in it goes back in the box. The very same order when there are none left, or it is that already. */
export function putIn(box: readonly Kind[], order: Order, at: number, kind: Kind): Order {
  return at < 0 || at >= PLACES || order[at] === kind || leftOf(box, order, kind) === 0 ? order : order.with(at, kind)
}

/** One that is out already moved to this place, and whatever was here goes where it came from: so ten of them can be put right without taking any out. */
export function moveTo(order: Order, at: number, kind: Kind): Order {
  const from = order.indexOf(kind)
  return from === -1 || at < 0 || at >= PLACES || order[at] === kind ? order : order.with(from, order[at]!).with(at, kind)
}

/** One taken out again. */
export const takeOut = (order: Order, at: number): Order => order[at] ? order.with(at, null) : order

/** The next empty place after this one, going round, or null when they are all full. */
export function nextEmpty(order: Order, after: number): number | null {
  const places = order.map((_, step) => (after + 1 + step) % PLACES)
  return places.find(at => order[at] === null) ?? null
}

/** Ten in a row, with nobody having asked for anything. Kit does it like this as well, with whatever you have not put out. */
export function filledIn(save: Pick<Save, 'seed' | 'day'>, box: readonly Kind[], order: Order): Kind[] {
  const spare = dice(save, 'kit').shuffle(KINDS.flatMap(kind => Array.from({ length: leftOf(box, order, kind) }, () => kind)))
  return order.map(kind => kind ?? spare.pop()!)
}

/** What somebody could truthfully say they would like about this order, or null when there is nothing in it for them. */
function wishFrom(order: readonly Kind[], { who, wants }: { who: Who, wants: Wants }, pick: <T>(from: readonly T[]) => T): Wish | null {
  const shows = (kind: Kind | undefined): kind is Kind => kind !== undefined && kind !== 'whistler'
  const only = order.filter(kind => shows(kind) && order.indexOf(kind) === order.lastIndexOf(kind))
  const oneOf = (from: readonly Kind[]): Kind => pick(from.some(kind => only.includes(kind)) ? from.filter(kind => only.includes(kind)) : from.filter(shows))
  const whistler = order.indexOf('whistler')
  const twins = order.find((kind, at) => kind === order[at + 1])
  const four = order[numbers.numberFour - 1]
  const [first, last, next] = [order[0], order.at(-1), order[whistler + 1]]
  switch (wants) {
    case 'early': return { who, wants, kind: oneOf(order.slice(0, HALF)) }
    case 'late': return { who, wants, kind: oneOf(order.slice(HALF)) }
    case 'before': {
      const two = pick(only.flatMap((kind, at) => only.slice(at + 1).map(then => [kind, then] as const)))
      return { who, wants, kind: two[0], then: two[1] }
    }
    case 'never-two': return twins ? null : { who, wants }
    case 'together': return twins ? { who, wants, kind: twins } : null
    case 'first': return shows(first) && numbers.quiet.includes(first) ? { who, wants, kind: first } : null
    case 'last': return shows(last) ? { who, wants, kind: last } : null
    case 'number-four': return shows(four) ? { who, wants, kind: four } : null
    case 'after-whistler': return shows(next) ? { who, wants, kind: next } : null
    case 'whistler-middle': return numbers.middle.includes(whistler + 1) ? { who, wants } : null
  }
}

/**
 * What five people have asked for this year. One order is dealt out first, and everybody asks for something that is so in
 * that one: so there is always a way to please them all, and it is nobody’s secret but the dice’s.
 */
export function wishesFor(save: Pick<Save, 'seed' | 'day'>): Wish[] {
  const box = boxFor(save)
  const answer = dice(save, 'answer').shuffle(box)
  const roll = dice(save, 'wishes')
  const wishes = roll.shuffle(numbers.askers as { who: Who, wants: Wants }[]).map(asker => wishFrom(answer, asker, roll.pick)).filter(wish => wish !== null)
  // Two people after the same firework is one of them saying it twice, so those are only asked when there is nobody else.
  const isFresh = (wish: Wish, at: number) => !('kind' in wish) || !wishes.slice(0, at).some(before => 'kind' in before && before.kind === wish.kind)
  return [...wishes.filter(isFresh), ...wishes.filter((wish, at) => !isFresh(wish, at))].slice(0, numbers.asked)
}

/** Whether this order has what they asked for in it. */
export function isGranted(wish: Wish, order: Order): Granted {
  const isFull = !order.includes(null)
  const at = (place: number, kind: Kind): Granted => order[place] === null ? null : order[place] === kind
  const within = (from: number, to: number, kind: Kind): Granted => {
    const some = order.slice(from, to)
    return some.includes(kind) || (some.includes(null) ? null : false)
  }
  const hasTwins = order.some((kind, place) => kind !== null && kind === order[place + 1])
  const whistler = order.indexOf('whistler')
  switch (wish.wants) {
    case 'first': return at(0, wish.kind)
    case 'last': return at(PLACES - 1, wish.kind)
    case 'number-four': return at(numbers.numberFour - 1, wish.kind)
    case 'early': return within(0, HALF, wish.kind)
    case 'late': return within(HALF, PLACES, wish.kind)
    case 'before': return order.includes(wish.kind) && order.includes(wish.then) ? order.indexOf(wish.kind) < order.indexOf(wish.then) : null
    case 'never-two': return hasTwins ? false : isFull || null
    case 'together': return order.some((kind, place) => kind === wish.kind && order[place + 1] === kind) || (isFull ? false : null)
    case 'after-whistler': return whistler < 0 ? null : whistler === PLACES - 1 ? false : at(whistler + 1, wish.kind)
    case 'whistler-middle': return whistler < 0 ? null : numbers.middle.includes(whistler + 1)
  }
}

export type Show = 'everybody' | 'most' | 'few'

/** How it went, from who got what they had asked for. */
export function howItWent(wishes: readonly Wish[], order: Order): Show {
  const happy = wishes.filter(wish => isGranted(wish, order) === true).length
  return happy === wishes.length ? 'everybody' : happy >= numbers.mostlyFrom ? 'most' : 'few'
}

/** The one that has just gone up was somebody’s: whoever had asked for exactly that, there. */
export function whoseWasIt(wishes: readonly Wish[], order: Order, at: number): Who | null {
  const wasTheirs = (wish: Wish): boolean => {
    if (isGranted(wish, order) !== true)
      return false
    switch (wish.wants) {
      case 'first': return at === 0
      case 'last': return at === PLACES - 1
      case 'number-four': return at === numbers.numberFour - 1
      case 'early': return at < HALF && at === order.indexOf(wish.kind)
      case 'late': return at === order.indexOf(wish.kind, HALF)
      case 'before': return at === order.indexOf(wish.then)
      case 'never-two': return at === PLACES - 2
      case 'together': return at === order.findIndex((kind, place) => kind === wish.kind && order[place + 1] === kind) + 1
      case 'after-whistler': return at === order.indexOf('whistler') + 1
      case 'whistler-middle': return order[at] === 'whistler'
    }
  }
  return wishes.find(wasTheirs)?.who ?? null
}

/** What colour each of the ten comes out. Nobody knows until it does. */
export function coloursFor(save: Pick<Save, 'seed' | 'day'>, order: readonly Kind[]): Colour[] {
  const roll = dice(save, 'colours')
  return order.map(kind => roll.pick(numbers.colours[kind] as Colour[]))
}

/** Which of so many things to say about each of the ten, so that nobody says the same thing twice. */
export function wordsFor(save: Pick<Save, 'seed' | 'day'>, order: readonly Kind[], count: number): number[] {
  const roll = dice(save, 'words')
  const starts = Object.fromEntries(KINDS.map(kind => [kind, roll.int(0, count - 1)]))
  return order.map((kind, at) => (starts[kind]! + order.slice(0, at).filter(each => each === kind).length) % count)
}

/** Whoever can’t bear to see the hat go, at the very last minute. Always one of them, and never the same reason. */
export const keeperOfTheHat = (save: Pick<Save, 'seed' | 'day'>): Who => dice(save, 'hat').pick(numbers.keepers as Who[])

/** What is set out, as a word to keep half way through: `f-wr---c-s`. */
const LETTERS: Record<Kind, string> = { fountain: 'f', wheel: 'w', candle: 'c', rocket: 'r', willow: 'o', crackler: 'p', whistler: 's' }
export const asBookmark = (order: Order): string => order.map(kind => kind ? LETTERS[kind] : '-').join('')

/** And read back. Anything that could not have come out of this year’s box is nothing put out yet. */
export function fromBookmark(box: readonly Kind[], bookmark = ''): Order {
  const order = [...bookmark].map(letter => KINDS.find(kind => LETTERS[kind] === letter) ?? null)
  return order.length === PLACES && KINDS.every(kind => leftOf(box, order, kind) >= 0) ? order : NOTHING_OUT
}
