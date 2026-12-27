import type { Save, Village } from '../rules/types'
import type { Errand } from './errands'
import type { Kind } from './kinds'
import { bigDayToDo, finishBigDay } from '../rules/big-day'
import { bigDayFor, haveBeenTo } from '../rules/big-day-prints'

/**
 * The big days, for everybody who does more than the story needs. Somebody neat has it go the best way there is, somebody
 * careless a middling one, and somebody lazy the last of them. Nobody prints anything for one in here: they are all lent it.
 */

const HOW_FAR_DOWN: Record<Kind['bench'], number> = { neat: 0, careless: 0.5, lazy: 1 }

/** Real seconds are the set-up’s own, and so are the village minutes, which go by at the end. */
export function bigDayErrands(village: Village, save: Save, { parts, bench, onlyRepairs }: Kind): Errand[] {
  const now = bigDayToDo(save)
  if (!now || parts === 'story' || onlyRepairs)
    return []
  const { big: { id }, setUp: { ends, takes } } = now
  const ways = Object.keys(ends)
  const went = ways[Math.round((ways.length - 1) * HOW_FAR_DOWN[bench])]!
  return [{ at: `big-${id}`, seconds: takes.seconds, act: save => finishBigDay(village, save, id, { went }) }]
}

/** Village minutes until today’s opens, for somebody with nothing else to wait for. */
export function untilABigDay(save: Save, { parts, onlyRepairs }: Kind): number[] {
  const today = parts === 'story' || onlyRepairs ? null : bigDayFor(save, save.day)
  return today && save.minute < today.big.opens && !haveBeenTo(save, today.big.id) ? [today.big.opens - save.minute] : []
}
