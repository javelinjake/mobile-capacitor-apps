import type { Mistake, Save, Village } from './types'
import { find, isDone } from './items'
import { hasCracked } from './jobs'
import { isTakenAway } from './quests'

/** How a mended thing came out: neat, or with something wrong with it that you can see. It counts as mended either way. */

/** What you can see is wrong with it: a mistake from the bench, or the wrong plastic, drooping. */
export type Showing = Mistake | 'droops'

/**
 * What to draw on something mended, and to say when you look at it. A mistake shows from the moment it goes in, and the
 * wrong plastic from the next morning. Nothing once it has given way: that looks as broken as it did to begin with. And
 * nothing once it has gone somewhere else, with whoever has it.
 */
export function whatShows(village: Village, save: Save, partId: string): Showing | null {
  if (!isDone(village, save, partId) || hasCracked(village, save, partId) || isTakenAway(village, save, partId))
    return null
  const isDrooping = save.cracks.some(({ part, since = 0 }) => part === partId && since < save.day)
  return isDrooping ? 'droops' : save.fitted[partId]!.mistake ?? null
}

/**
 * The plastic was right, and so was everything it asked of you at the bench, so its hook is brass. The quick jobs ask for
 * nothing but the plastic, which makes them neat in a save from before anybody kept count.
 */
export function isNeatJob(village: Village, save: Save, partId: string): boolean {
  const { plastic, skills = [], eachPiece = [] } = find(village, partId)
  if (!isDone(village, save, partId))
    return false
  const { isNeat, plastic: madeIn } = save.fitted[partId]!
  return isNeat === true || (madeIn === plastic && skills.length + eachPiece.length === 0)
}

/** Mended, but not neatly or with something showing, and nothing in the notebook about it already. Not one that has gone off with somebody: there is nowhere left to put another. */
export function canDoAgain(village: Village, save: Save, partId: string): boolean {
  return isDone(village, save, partId)
    && !save.asked.includes(partId)
    && !isTakenAway(village, save, partId)
    && (!isNeatJob(village, save, partId) || whatShows(village, save, partId) !== null)
}

/**
 * Back in the notebook because you would like to do it better, and not because anybody asked. It is one you took on
 * yourself, so nobody’s next request waits for it. The one that is in stays in, and works, until the new one is ready.
 */
export function doAgain(village: Village, save: Save, partId: string): Save {
  if (!canDoAgain(village, save, partId))
    return save
  return {
    ...save,
    asked: [...save.asked, partId],
    found: [...save.found, partId],
    measured: save.measured.includes(partId) ? save.measured : [...save.measured, partId],
  }
}
