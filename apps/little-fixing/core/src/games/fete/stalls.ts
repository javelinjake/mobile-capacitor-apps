import type { HowItWent } from '../../rules/big-day'
import type { Save } from '../../rules/types'
import { haveBeenTo, soFarWith } from '../../rules/big-day-prints'

/** The three stalls at the Fete, which you do in any order, and what is remembered of each until the last one is done. */

export const STALLS = ['length', 'hoopla', 'bear'] as const
export type StallId = typeof STALLS[number]

/** There is a rosette at each. Nothing here means you have not had your go. */
export type Rosettes = Readonly<Partial<Record<StallId, 'won' | 'lost'>>>

/** By how many rosettes you came home with, from none up. */
const ENDS = ['none', 'one', 'two', 'three'] as const

const count = (rosettes: Rosettes) => STALLS.filter(stall => rosettes[stall] === 'won').length

/** How it would end now. What each stall came to goes in `answer`: "length won, bear lost". */
export function howItWent(rosettes: Rosettes): HowItWent {
  const won = count(rosettes)
  return { went: ENDS[won]!, place: won, answer: STALLS.filter(stall => rosettes[stall]).map(stall => `${stall} ${rosettes[stall]}`).join(', ') }
}

/** The stalls you have been to today. None, on any day but the Fete’s and in any year but this. */
export function rosettesOf(save: Save): Rosettes {
  const { isGoing, answer = '' } = soFarWith(save, 'fete')
  if (!isGoing && !haveBeenTo(save, 'fete'))
    return {}
  return Object.fromEntries(STALLS.flatMap((stall) => {
    const how = (['won', 'lost'] as const).find(one => answer.includes(`${stall} ${one}`))
    return how ? [[stall, how]] : []
  }))
}

/** The one to go to: the one you are at if you have not had your go there, or else the next one along. Null when that is all of them. */
export function nextStall(rosettes: Rosettes, at: StallId = STALLS[0]): StallId | null {
  const from = STALLS.indexOf(at)
  return [...STALLS.slice(from), ...STALLS.slice(0, from)].find(stall => !rosettes[stall]) ?? null
}

/** Somewhere with a name that is one of the three. */
export const isStall = (thing: string | undefined): thing is StallId => (STALLS as readonly (string | undefined)[]).includes(thing)
