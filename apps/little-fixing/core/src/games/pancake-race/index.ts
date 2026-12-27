import type { Save, Who } from '../../rules/types'
import { bigDayDice } from '../../rules/big-day'
import { yearOf } from '../../rules/calendar'
import rules from './race.json'

/**
 * The Pancake Race: up the high street and back along the front, with five chalk marks to flip at and something in the way at
 * each. Run it, and you catch each one as it comes down. Walk it, and you only say how high it goes. Marta wins.
 */

export type Height = 'low' | 'high'
export type ObstacleId = keyof typeof rules.obstacles
export type GripId = keyof typeof rules.grips
export type Pace = 'run' | 'walk'
export type Flip = 'clean' | 'held' | 'dropped'

export interface Mark {
  obstacle: ObstacleId
  /** Low keeps it out of trouble. High gives you time to do something with your feet. */
  wants: Height
  /** How long it is in the air, for somebody who is running. */
  seconds: number
  /** How far along the course it is, in tiles. */
  at: number
  /** Whoever else drops theirs here. */
  drops: Who | null
}

export const OBSTACLES = Object.keys(rules.obstacles) as ObstacleId[]
export const RIVALS = rules.rivals as Who[]
export const GRIPS = rules.grips

/** Up the street, over the road, and back along the front, in tiles. */
export const COURSE = rules.course
export const FINISH = COURSE.out + COURSE.across + COURSE.back

/** Whatever they lend you has a good thick one. */
export const gripOf = (brought: string | null): GripId => brought === 'grip-thin' ? 'grip-thin' : 'grip-thick'

/** This year’s two things that want it `height`, and the two that have the year off. */
function wanting(height: Height, save: Pick<Save, 'seed' | 'day'>): { here: ObstacleId[], resting: ObstacleId[] } {
  // Shuffled as if for the first year, so that every year is the next two along.
  const all = bigDayDice({ seed: save.seed, day: 1 }, 'pancake-race', height).shuffle(OBSTACLES.filter(id => rules.obstacles[id].wants === height))
  const from = (yearOf(save.day) - 1) * rules.ofEach % all.length
  const here = all.slice(from, from + rules.ofEach)
  return { here, resting: all.filter(id => !here.includes(id)) }
}

/** This year’s five. Four of them were not there last year, and the fifth was. */
export function courseFor(save: Pick<Save, 'seed' | 'day'>): Mark[] {
  const [low, high] = [wanting('low', save), wanting('high', save)]
  const dice = bigDayDice(save, 'pancake-race')
  const five = dice.shuffle([...low.here, ...high.here, dice.pick([...low.resting, ...high.resting])])
  const drops = dice.shuffle<Who | null>([...RIVALS, null])
  return five.map((obstacle, index) => {
    const { wants, seconds } = rules.obstacles[obstacle]
    return { obstacle, wants: wants as Height, seconds, at: rules.marks[index]!, drops: drops[index]! }
  })
}

/** What came of a flip. A thick grip keeps hold of the first one that ought to have gone, by its edge. */
export function flipped(grip: GripId, wasRight: boolean, before: readonly Flip[]): Flip {
  if (wasRight)
    return 'clean'
  return before.filter(flip => flip === 'held').length < rules.grips[grip].holds ? 'held' : 'dropped'
}

/** Whether you had the pan under it, that many seconds before it got there or after. A hand that goes up long before is only you being keen. */
export function caught(grip: GripId, off: number): 'in' | 'out' | 'too-soon' {
  if (Math.abs(off) <= rules.grips[grip].slack)
    return 'in'
  return off < -rules.tooSoon ? 'too-soon' : 'out'
}

/** When it is too late to put a pan under it. */
export const slackOf = (grip: GripId): number => rules.grips[grip].slack
export const tilesASecond = (grip: GripId): number => rules.grips[grip].tilesASecond

/** How it went, from what came of each flip. A thin grip is quick, so somebody with one can stop to pick up a pancake and still be there. */
export function howItWent(grip: GripId, pace: Pace, flips: readonly Flip[]): string {
  const lost = flips.filter(flip => flip === 'dropped').length - rules.grips[grip].makesUp[pace]
  return (rules.ends as [string, number][]).find(([, atMost]) => lost <= atMost)![0]
}

/** How it goes for somebody who wanders off now: whatever they had left to flip stays in the bowl. */
export function wentOff(grip: GripId, pace: Pace, flips: readonly Flip[]): string {
  return howItWent(grip, pace, [...flips, ...rules.marks.slice(flips.length).map((): Flip => 'dropped')])
}

/** Where that is, out of six. It is never first. */
export const placeOf = (went: string): number => (rules.places as Record<string, number>)[went]!

/** Who is where, from the front, if you are in that place. Null is you. The four behind Marta are in a different order every year. */
export function fieldOf(save: Pick<Save, 'seed' | 'day'>, place: number): (Who | null)[] {
  const field: (Who | null)[] = ['Marta', ...bigDayDice(save, 'pancake-race', 'field').shuffle(RIVALS)]
  return [...field.slice(0, place - 1), null, ...field.slice(place - 1)]
}

/** Whose head yours comes down on, when everybody throws one up at the end. */
export const landsOn = (save: Pick<Save, 'seed' | 'day'>, heads: number): number => (Math.floor(bigDayDice({ seed: save.seed, day: 1 }, 'pancake-race', 'heads').next() * heads) + yearOf(save.day)) % heads

const LETTERS: Record<Flip, string> = { clean: 'c', held: 'h', dropped: 'd' }
/** How you are going round, and what has come of each flip: `walk cchd`. */
export const asBookmark = (pace: Pace, flips: readonly Flip[]): string => `${pace} ${flips.map(flip => LETTERS[flip]).join('')}`

/** And read back. Null for anything that is not part of a race, and then it is the starting line. */
export function fromBookmark(bookmark = ''): { pace: Pace, flips: Flip[] } | null {
  const [, pace, letters = ''] = /^(run|walk) ([chd]+)$/.exec(bookmark) ?? []
  const flips = [...letters].map(letter => (Object.keys(LETTERS) as Flip[]).find(flip => LETTERS[flip] === letter)!)
  return pace && flips.length <= rules.marks.length ? { pace: pace as Pace, flips } : null
}
