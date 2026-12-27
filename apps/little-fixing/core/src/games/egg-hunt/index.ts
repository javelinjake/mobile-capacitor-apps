import type { Save, Who } from '../../rules/types'
import { bigDayDice } from '../../rules/big-day'
import { soFarWith } from '../../rules/big-day-prints'
import { yearOf } from '../../rules/calendar'
import rules from './hunt.json'

/**
 * The Egg Hunt: you hide twelve, and three people look for them, one after another. All of them see an easy one. After that
 * each only looks where they think an egg would be, and they have told you where that is. So the first takes every easy one,
 * and for there to be some for everybody you have to put them where one would look and the others would not.
 */

const ID = 'egg-hunt'

export type EggKind = keyof typeof rules.kinds
/** Where an egg is, to somebody who has made up their mind where eggs are. */
export type Where = 'high' | 'low' | 'inside' | 'food'
/** 1 is in plain sight, 3 is well hidden, and 4 is where nobody will ever see it. */
export type Hardness = 1 | 2 | 3 | 4
export type PlaceId = string

export interface HidingPlace {
  id: PlaceId
  room: 'street' | 'garden'
  where: Where
  hard: Hardness
  /** What it is there, for an egg that shows up less, or more, among it. */
  is?: 'wooden' | 'dark'
}

export interface HiddenEgg { place: PlaceId, kind: EggKind }

export interface Seeker {
  who: Who
  /** Where they are sure that eggs are, this year. */
  where: Where
  /** How hard a one they will find, there. */
  reach: number
}

/** Somebody comes to where an egg is, and has it, or goes on by. */
export interface Stop extends HiddenEgg { isFound: boolean }

export interface Turn {
  who: Who
  /** Everything that is out there as they set off, and where it has got to. */
  out: HiddenEgg[]
  /** Everything they found, in the order they came to it. */
  finds: HiddenEgg[]
  /** The part of it to watch: the first few they found, and one or two that they walked past. */
  stops: Stop[]
}

export interface Hunt {
  turns: Turn[]
  /** Nobody found these. There is always one. The hardest is first, and that is the one that will be there next year. */
  left: HiddenEgg[]
  /** Last year’s, or one from longer ago. Whoever looks last falls over it. */
  old: HiddenEgg | null
}

interface Kind { harderBy?: number, among?: string, movesOn?: boolean }
const KIND = rules.kinds as Record<EggKind, Kind>

/** All thirty, on the way along the street, back along the front, and home to your own garden. */
export const PLACES = rules.places as HidingPlace[]
export const KINDS = Object.keys(rules.kinds) as EggKind[]
export const WHERES = rules.wheres as Where[]
export const placeOf = (id: PlaceId): HidingPlace => PLACES.find(place => place.id === id)!

/** Half a box of whichever you printed, and the last of three spools from the post office. Whoever lends you theirs has bright ones. */
export function boxOf(brought: string | null): Partial<Record<EggKind, number>> {
  const yours = KINDS.find(kind => brought === `eggs-${kind}`) ?? 'bright'
  return { [yours]: rules.box.yours, ...Object.fromEntries(rules.box.ends.map(kind => [kind, rules.box.ofEachEnd])) }
}
export const EGGS = rules.box.yours + rules.box.ends.length * rules.box.ofEachEnd

/** How hard that egg is to see, there. */
export function howHard({ kind, place }: HiddenEgg): Hardness {
  const { hard, is } = placeOf(place)
  const { harderBy = 0, among } = KIND[kind]
  return Math.max(1, Math.min(4, hard + (among && among !== is ? 0 : harderBy))) as Hardness
}

/** The three who look this year, in the order they go, and what each of them has decided. Somebody else has a different idea next year. */
export function seekersFor(save: Pick<Save, 'seed' | 'day' | 'seen'>): Seeker[] {
  // Shuffled as if for the first year, so that every year each of them is on to the next.
  const wheres = bigDayDice({ seed: save.seed, day: 1 }, ID, 'where').shuffle(WHERES)
  return rules.seekers.map(({ who, reach, once, or }, index) => ({
    who: (once && !save.seen.includes(once) ? or : who) as Who,
    where: wheres[(index + yearOf(save.day) - 1) % wheres.length]!,
    reach,
  }))
}

const asWord = ({ place, kind }: HiddenEgg): string => `${place} ${kind}`
function fromWord(word = ''): HiddenEgg | null {
  const [place, kind] = word.split(' ')
  return PLACES.some(({ id }) => id === place) && kind && kind in KIND ? { place: place!, kind: kind as EggKind } : null
}

/** Where you have got to with the hiding: last year’s egg, if there was one, and then yours. */
export const asBookmark = (hidden: readonly HiddenEgg[], old: HiddenEgg | null): string => [old, ...hidden].map(egg => egg ? asWord(egg) : '').join(',')

/** And read back, out of this year’s box. One that could not be where it says is still in the box, and nothing goes on top of last year’s. */
export function fromBookmark(brought: string | null, bookmark = ''): { hidden: HiddenEgg[], old: HiddenEgg | null } {
  const [first, ...rest] = bookmark.split(',')
  const [old, box] = [fromWord(first), boxOf(brought)]
  const hidden = rest.flatMap(word => fromWord(word) ?? []).reduce<HiddenEgg[]>((put, egg) => {
    const isTaken = [...put, ...old ? [old] : []].some(({ place }) => place === egg.place)
    return isTaken || put.filter(({ kind }) => kind === egg.kind).length >= (box[egg.kind] ?? 0) ? put : [...put, egg]
  }, [])
  return { hidden, old }
}

/** The one that nobody ever found, for as long as it is out there, and that is until this year’s three have been past it. `answer` is where it is, and what sort. */
export function stillOut(save: Save): HiddenEgg | null {
  const { answer, isGoing, bookmark } = soFarWith(save, ID)
  return isGoing ? fromWord(bookmark?.split(',')[0]) : fromWord(answer)
}

const inOrder = <Egg extends HiddenEgg>(eggs: readonly Egg[]) => PLACES.flatMap(({ id }) => eggs.filter(({ place }) => place === id))

/** One of yours, by its number, so that it is still the same one after it has moved. */
type Yours = HiddenEgg & { number: number }

/** A bouncy one does not stay where it was put. While nobody is looking it goes on to the next place that is empty. */
function movedOn(eggs: readonly Yours[], taken: readonly PlaceId[]): Yours[] {
  const now = [...eggs]
  now.forEach((egg, index) => {
    if (!KIND[egg.kind].movesOn)
      return
    const from = PLACES.findIndex(({ id }) => id === egg.place)
    const next = [...PLACES.slice(from + 1), ...PLACES.slice(0, from)].find(({ id }) => !taken.includes(id) && !now.some(({ place }) => place === id))
    now[index] = { ...egg, place: next!.id }
  })
  return now
}

/** All three of them, one after another. `lucky` is the number of the one that nobody sees, whoever it is right in front of. */
function look(seekers: readonly Seeker[], hidden: readonly HiddenEgg[], taken: readonly PlaceId[], lucky: number | null) {
  let eggs = inOrder(hidden.map((egg, number): Yours => ({ ...egg, number })))
  const turns = seekers.map(({ who, where, reach }, index) => {
    const finds = eggs.filter(egg => egg.number !== lucky && (howHard(egg) === 1 || (placeOf(egg.place).where === where && howHard(egg) <= reach)))
    const [out, passes] = [eggs, eggs.filter(egg => !finds.includes(egg))]
    eggs = index < seekers.length - 1 ? inOrder(movedOn(passes, taken)) : passes
    return { who, out, finds, passes }
  })
  return { turns, left: eggs }
}

const plain = ({ place, kind }: HiddenEgg): HiddenEgg => ({ place, kind })

/** What comes of it, once everything is hidden that is going to be. */
export function hunt(save: Save, hidden: readonly HiddenEgg[], old: HiddenEgg | null = null): Hunt {
  const seekers = seekersFor(save)
  const taken = old ? [old.place] : []
  let { turns, left } = look(seekers, hidden, taken, null)
  // One is always still there next year, however easy they were. It is the last one found by whoever would have had the most.
  if (left.length === 0 && hidden.length > 0) {
    const most = turns.reduce((one, other) => other.finds.length > one.finds.length ? other : one)
    ;({ turns, left } = look(seekers, hidden, taken, most.finds.at(-1)!.number))
  }
  const { finds: toWatch, passes: toPass } = rules.watched
  return {
    turns: turns.map(({ who, out, finds, passes }) => {
      const seen = [...finds.slice(0, toWatch), ...bigDayDice(save, ID, who).shuffle(passes).slice(0, toPass)]
      return { who, out: out.map(plain), finds: finds.map(plain), stops: inOrder(seen).map(egg => ({ ...plain(egg), isFound: finds.includes(egg) })) }
    }),
    left: inOrder(left).toSorted((one, other) => howHard(other) - howHard(one)).map(plain),
    old,
  }
}

/** How the day went, from how many each of them found. */
export function howItWent({ turns, left }: Hunt) {
  const found = turns.map(({ finds }) => finds.length)
  const all = found.reduce((sum, count) => sum + count, 0)
  const haveSome = found.filter(count => count >= rules.some).length
  const went = haveSome === turns.length ? 'everybody' : haveSome === turns.length - 1 ? 'two' : all > rules.hardlyAny ? 'one' : 'june'
  return { went, place: all, ...(left[0] ? { answer: `${left[0].place} ${left[0].kind}` } : {}) }
}
