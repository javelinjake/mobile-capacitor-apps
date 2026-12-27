import type { Thing } from '../games/apart'
import type { BreakId } from '../games/breaks'
import type { FoundIn } from '../rules/kerb'
import type { Save, Village } from '../rules/types'
import type { Next } from './guide'
import type { Outcome } from './outcome'
import numbers from '../games/apart.json'
import * as rules from '../rules/kerb'
import * as said from '../story/kerb'

/** Pressing A on what somebody has left out, and on the bench in your room, and what is done on the page there. */

const quietly = (save: Save): Outcome => ({ save, says: [] })
const found = (save: Save, from: FoundIn): Thing | null => from === 'kerb' ? rules.onTheKerb(save) : rules.inTheSkip(save)

export function kerbLabel(save: Save, from: FoundIn): string {
  const thing = found(save, from)
  return thing ? `Pick up ${thing.name}` : 'Look in the skip'
}

export function atTheKerb(save: Save, from: FoundIn): Outcome {
  const thing = found(save, from)
  if (!thing)
    return { save, says: said.skipEmpty }
  return { save: rules.takeHome(save, from), says: [said.theNote(thing), ...save.apart.taken.length === 0 ? said.firstUnderArm : said.underArm] }
}

/** What there is to take apart: on the bench already, or about to be. */
const nextToTakeApart = (save: Save): Thing | undefined => rules.onTheBench(rules.putDown(save))[0]

export function workbenchLabel(save: Save): string {
  const thing = nextToTakeApart(save)
  return thing ? `Take ${thing.name} apart` : 'Look at the bench'
}

/** Whatever is under your arm goes down first. */
export function atTheWorkbench(save: Save): Outcome {
  const after = rules.putDown(save)
  const [thing] = rules.onTheBench(after)
  return thing ? { save: after, says: [], then: { kind: 'apart', thing: thing.id } } : { save: after, says: said.atTheJar(save.apart.jar) }
}

/** On the page: a pull at one piece of it. */
export const pulledAt = (save: Save, piece: string): Outcome => quietly(rules.pullOff(save, piece))

/** On the page: why it failed. The page says what came of it. */
export const saidWhy = (save: Save, how: BreakId): Outcome => quietly(rules.workOut(save, how))

/** One from the jar, on something you mended. */
export function putRight(village: Village, save: Save, part: string): Outcome {
  const after = rules.putRight(village, save, part)
  return after === save ? quietly(save) : { save: after, says: said.putRight(after.apart.jar) }
}

/** For the line at the bottom, on a Wednesday when there is nothing better to do. */
export function kerbToday(save: Save): Next | null {
  if (!rules.onTheKerb(save))
    return null
  const { id, room, where } = rules.doorOnDay(save.day)
  return { words: `Kerb day: something’s ${where}`, to: { room: room as 'street' | 'garden', thing: id } }
}

/** And for an empty hour, with something waiting to be taken to bits. */
export function toTakeApart(save: Save): Next | null {
  const thing = nextToTakeApart(save)
  return thing ? { words: `Take ${thing.name} apart, if you like`, to: { room: 'bedroom', thing: numbers.bench.id } } : null
}
