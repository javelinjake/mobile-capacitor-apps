import type { Save } from '../rules/types'
import type { Errand } from './errands'
import type { Kind } from './kinds'
import { FAILED, inSight, isFree, isInBits } from '../games/apart'
import { doorOnDay, inTheSkip, onTheBench, onTheKerb, pullOff, putDown, takeHome, workOut } from '../rules/kerb'

/** Somebody who never walks past a thing with a note on it, and has it in bits the same day. */

/** Real seconds to read the note, to take one thing off and hear what it was, and to look hard at what is left. */
export const APART_TAKES = { note: 12, pull: 6, why: 25 }

/** Whatever will come, from the top, until it is all laid out. And then why it stopped. */
function takeItApart(save: Save): { save: Save, pulls: number } {
  const [thing] = onTheBench(save)
  if (!thing)
    return { save, pulls: 0 }
  let now = save
  let pulls = 0
  while (!isInBits(thing, now.apart.off)) {
    const loose = inSight(thing, now.apart.off).find(({ id }) => id !== FAILED && isFree(thing, now.apart.off, id))!
    now = pullOff(now, loose.id)
    pulls += 1
  }
  return { save: workOut(now, thing.failed.how), pulls }
}

export function kerbErrands(save: Save, { takesThingsApart }: Kind): Errand[] {
  if (!takesThingsApart)
    return []
  const down = putDown(save)
  const { pulls } = takeItApart(down)
  return [
    ...(onTheKerb(save) ? [{ at: doorOnDay(save.day).id as `kerb-${string}`, seconds: APART_TAKES.note, act: (now: Save) => takeHome(now, 'kerb') }] : []),
    ...(inTheSkip(save) ? [{ at: 'skip' as const, seconds: APART_TAKES.note, act: (now: Save) => takeHome(now, 'skip') }] : []),
    ...(pulls > 0 ? [{ at: 'workbench' as const, seconds: pulls * APART_TAKES.pull + APART_TAKES.why, act: (now: Save) => takeItApart(putDown(now)).save }] : []),
  ]
}
