import type { PlateState } from '../bench'
import type { BenchId, BenchResult, PlasticId, Print, Save, SkillId, Village, Who } from '../rules/types'
import type { Line } from '../story/types'
import type { Outcome } from './outcome'
import { howItFilled, KIND_WORDS_ONE_IN, laidOf, loseLayer, printRing, settle, tallest, theUsualWay, toSettle } from '../bench'
import { find } from '../rules/items'
import { isMadeNeatly } from '../rules/jobs'
import { doAgain, whatShows } from '../rules/neat'
import { whyNot } from '../rules/printing'
import * as bench from '../story/bench'
import { kindWords, mistakeLook } from '../story/mistakes'
import { isUnsigned } from '../story/parts'
import * as told from '../story/told'
import { measured, printJob } from './doing'

/** Everything done at the bench, as the pages call it, and what people say about how it came out. */

const quietly = (save: Save): Outcome => ({ save, says: [] })

/** Three lines, the first time a job asks for a skill you have not met. Nothing after that. */
export function taught(save: Save, skill: SkillId): Outcome {
  const id = `taught-${skill}`
  const isKnown = save.skills[skill] !== undefined || save.seen.includes(id)
  return isKnown ? quietly(save) : { save: { ...save, seen: [...save.seen, id] }, says: bench.teaches[skill] }
}

/** Straight from the callipers to the bench: what you made of the thing itself, and then the three lines if you need them. */
export function fromMeasuring(save: Save, part: string, skill: SkillId): Outcome {
  const { save: after, says } = measured(save, part)
  const lesson = taught(after, skill)
  return { save: lesson.save, says: [...says, ...lesson.says] }
}

/** A page for one skill is finished. What it came to goes with the next print of this. */
export function settled(village: Village, save: Save, part: string, skill: SkillId, result: BenchResult, printer?: string): Outcome {
  return quietly(settle(village, save, part, skill, result, printer))
}

/** The same for a plate of pieces. How high they stand goes with the print as well, because that is what it takes its time from. */
export function plateSettled(village: Village, save: Save, part: string, plate: PlateState, printer?: string): Outcome {
  const after = plate.isSettled ? settle(village, save, part, 'plate', howItFilled(plate), printer) : save
  if (after === save)
    return quietly(save)
  return quietly({ ...after, settled: { ...after.settled, [part]: { ...after.settled[part], tall: tallest(laidOf(plate)) } } })
}

/** One press, once you know the skill well enough for the button to be there. */
export function usualWay(village: Village, save: Save, part: string, skill: SkillId, printer?: string): Outcome {
  return quietly(theUsualWay(village, save, part, skill, printer))
}

export function ringMade(village: Village, save: Save, part: string): Outcome {
  const after = printRing(village, save, part)
  return after === save ? quietly(save) : { save: after, says: bench.ringPrinted }
}

/**
 * The first layer is down, and the rest of the print goes on top of it by itself. One that was lost takes its plastic with
 * it and starts nothing: the job is still there, and the bed is the same shape for another go.
 */
export function layerDown(village: Village, save: Save, printer: string, part: string, plastic: PlasticId, result: BenchResult | 'lost', at?: BenchId): Outcome {
  if (whyNot(village, save, printer, part, plastic, at) || !toSettle(village, save, part, printer).includes('layer'))
    return quietly(save)
  if (result === 'lost')
    return { save: loseLayer(village, save, part, plastic), says: bench.nest }
  return printJob(village, settle(village, save, part, 'layer', result, printer), printer, part, plastic, at)
}

/**
 * The same, for a repair that is going on a plate with other things. Nothing starts yet: that is up to the plate. One that
 * was lost still takes its plastic with it.
 */
export function sharedLayerDown(village: Village, save: Save, printer: string, part: string, plastic: PlasticId, result: BenchResult | 'lost'): Outcome {
  if (!toSettle(village, save, part, printer).includes('layer'))
    return quietly(save)
  return result === 'lost' ? { save: loseLayer(village, save, part, plastic), says: bench.nest } : quietly(settle(village, save, part, 'layer', result, printer))
}

/** From the pegboard: you would like to do that one better. */
export function printAgain(village: Village, save: Save, part: string): Outcome {
  const after = doAgain(village, save, part)
  return after === save ? quietly(save) : { save: after, says: told.found }
}

/** What there is to see on something you mended, or null when it came out as it should. */
export function lookOf(village: Village, save: Save, part: string): string | null {
  const showing = whatShows(village, save, part)
  return showing && mistakeLook(part, showing, find(village, part).gears)
}

/** From whoever it was for, when it could not have come out better. `after` has it in. They have a few ways to say it. */
export function neatly(village: Village, after: Save, part: string, print: Print): Line[] {
  const { who } = find(village, part)
  if (!print.skills || !isMadeNeatly(find(village, part), print))
    return []
  if (isUnsigned(after, part))
    return bench.neatNote
  const count = Object.entries(after.fitted).filter(([id, { isNeat }]) => isNeat && find(village, id).who === who).length
  return [{ who, words: bench.neatWords[who][count % bench.neatWords[who].length]! }]
}

/** Something kind about a thing of theirs that did not come out right. Now and then, and never when they need something. */
export function kindly(village: Village, save: Save, who: Who, turn: number): string | null {
  if (turn % KIND_WORDS_ONE_IN !== 0)
    return null
  const showing = Object.keys(save.fitted).filter(id => find(village, id).who === who).flatMap(id => whatShows(village, save, id) ?? [])
  const words = showing.length > 0 ? kindWords[showing[turn % showing.length]!] : []
  return words[save.day % words.length] ?? null
}
