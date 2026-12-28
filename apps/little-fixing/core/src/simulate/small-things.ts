import type { Save, Village } from '../rules/types'
import type { Errand } from './errands'
import type { Kind } from './kinds'
import { EVENING_FROM, finishSmallThing, hasTheFlask, smallThingToday, takeTheFlask } from '../rules/small-things'
import { besideThem } from './giving'

/** The small things from January to March, for a player who likes to be asked. Each is done where whoever it is for would be, which is near enough. */

/** Seconds of walking round a place, of handing a flask over, of a patch or two, of three guesses, and of listening. */
const SECONDS = { blown: 40, warm: 8, line: 45, evening: 60, rattle: 45 }

export function smallErrands(village: Village, save: Save, { seesToSmallThings }: Kind): Errand[] {
  const today = seesToSmallThings ? smallThingToday(save) : null
  if (!today || (today.kind === 'evening' && save.minute < EVENING_FROM))
    return []
  if (today.kind === 'warm')
    return hasTheFlask(save) ? [{ at: `part-${today.part}`, seconds: SECONDS.warm, act: finishSmallThing }] : [{ at: besideThem(village, today.from), seconds: SECONDS.warm, act: takeTheFlask }]
  return [{ at: besideThem(village, today.who), seconds: SECONDS[today.kind], act: finishSmallThing }]
}
