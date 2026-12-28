import type { How, Size } from './things'
import { capital, partWords } from '@ld/little-fixing-core'

/** Everything the measuring page says. */

const START: Record<How, string> = {
  outside: 'Slide the jaws in until they just touch.',
  inside: 'Slide the jaws out until they just touch.',
  tape: 'Pull the tape along, just to the end.',
}
const TOUCHING = { jaws: 'Touching both sides. Write it down.', tape: 'That’s the far end. Write it down.' }
const GUESS = { jaws: 'Not touching yet, so that would be a guess.', tape: 'Not at the end yet, so that would be a guess.' }
const OVER: Record<How, string> = {
  outside: 'Too far. That’s a squeeze. Back a bit.',
  inside: 'Too far. That’s a stretch. Back a bit.',
  tape: 'Past the end. Back a bit.',
}
export const DONE = 'That’s the whole shape.'

/** These say which way to measure, not what. */
const WAYS_ROUND = ['across', 'front to back']

/** Where the name of the thing would not say which bit of it. */
const TITLES: Record<string, string> = { 'tram-lever': 'What’s left of the lever' }

export const titleFor = (part: string) => TITLES[part] ?? capital(partWords[part]!.thing)
export const labelFor = ({ name }: Size) => capital(name)

const named = (name: string) => WAYS_ROUND.includes(name) ? name : `the ${name}`

export type Saying = 'start' | 'touching' | 'guess' | 'over' | 'done'

/** What the page says about one of the sizes. `isFirst` when nothing has been written down yet. */
export function sayingFor(saying: Saying, { name }: Size, how: How, isFirst: boolean): string {
  const tool = how === 'tape' ? 'tape' : 'jaws'
  if (saying === 'touching')
    return TOUCHING[tool]
  if (saying === 'guess')
    return GUESS[tool]
  if (saying === 'over')
    return OVER[how]
  if (saying === 'done')
    return DONE
  return `${isFirst ? `${capital(named(name))}.` : `Good. Now ${named(name)}.`} ${START[how]}`
}

/** What the little screen shows: tenths on callipers, and whole millimetres on a tape. */
export function reading(mm: number, how: How): string {
  if (how === 'tape')
    return String(Math.round(mm))
  const tenths = Math.round(mm * 10)
  return `${Math.floor(tenths / 10)}.${tenths % 10}`
}
