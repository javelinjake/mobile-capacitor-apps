import type { DayPlan } from '../config'
import type { Person, Wedding } from '../types'
import { createRng } from '@ld/utils/random/rng'
import { peopleIn } from '../rules/clue-holds'
import { grade } from './grade'
import { layTable, pickCouple } from './lay-table'
import { pickClues } from './pick-clues'
import { sayClues } from './say'
import { writeHints } from './write-hints'

/** A bug, not bad luck, if it takes this many goes: the hardest Sundays need a few thousand. */
const MOST_GOES = 200_000

/** One go at a wedding. Most goes come to nothing: no one answer, a guess needed, or the wrong difficulty. */
function haveAGo(id: string, plan: DayPlan, resting: readonly Person[], go: number): Wedding | undefined {
  const rng = createRng(`${id}:${go}`)
  const table = layTable(rng.fork('table'), plan.seats, pickCouple(rng.fork('couple'), resting))
  const picked = table && pickClues(table, rng.fork('clues'))
  if (!table || !picked)
    return undefined

  // Keith's clue goes first, because he is what everybody looks for.
  const shuffled = rng.fork('order').shuffle(picked)
  const clues = shuffled.sort((a, b) => Number(peopleIn(b).includes('keith')) - Number(peopleIn(a).includes('keith')))
  const keithFirst = [clues[0], ...rng.fork('rest').shuffle(clues.slice(1))]

  const { tries, rounds, steps } = grade({ ...table, clues: keithFirst }, table.answer)
  if (tries > 0 || rounds < plan.fewestRounds || rounds > plan.mostRounds)
    return undefined
  const hints = writeHints({ ...table, clues: keithFirst }, steps)
  return { id, ...table, clues: sayClues(keithFirst, rng.fork('words')), hints, rounds }
}

/**
 * Makes one wedding of the size and difficulty asked for. The same id always makes the same wedding, so a year can be
 * made again and come out identical. `resting` is anyone who should not be in the couple this time.
 */
export function makeWedding(id: string, plan: DayPlan, resting: readonly Person[] = []): Wedding {
  for (let go = 0; go < MOST_GOES; go++) {
    const wedding = haveAGo(id, plan, resting, go)
    if (wedding)
      return wedding
  }
  throw new Error(`No wedding found for ${id} in ${MOST_GOES} goes.`)
}
