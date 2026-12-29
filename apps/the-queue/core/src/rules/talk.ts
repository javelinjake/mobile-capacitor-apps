import { LINES } from '../content/lines'
import { TALK } from '../numbers'

/** What has been said in this place, by number, so nothing is said twice until it runs out. */
export type Said = number[]

/**
 * The next thing somebody says. `roll` is a random number from 0 up to 1, passed in. When every line has been said they
 * start again, but not with the one they've just heard.
 */
export function nextLine(place: number, said: Said, roll: number): { line: string, said: Said } {
  const lines = LINES[place] ?? []
  const fresh = lines.map((_, index) => index).filter(index => !said.includes(index))
  const choices = fresh.length > 0 ? fresh : lines.map((_, index) => index).filter(index => index !== said.at(-1))
  const picked = choices[Math.min(choices.length - 1, Math.floor(roll * choices.length))]!
  return { line: lines[picked]!, said: fresh.length > 0 ? [...said, picked] : [picked] }
}

/** Seconds until somebody speaks again: 20 to 40. */
export function nextLineAfter(roll: number): number {
  return TALK.soonest + (TALK.latest - TALK.soonest) * roll
}
