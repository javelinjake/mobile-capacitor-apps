import type { BenchId, BenchResult, PlasticId, Save, SkillId, Village } from '../rules/types'
import type { Kind } from './kinds'
import { FIT_STOPS, fitAt, fitSkill, loseLayer, settle, toSettle } from '../bench'
import { createDice } from '../rules/dice'
import { find } from '../rules/items'
import { printsOn } from '../rules/printers'
import { startPrint, whyNot } from '../rules/printing'

/** What each kind of player makes of the bench. Whatever comes out, the job gets printed. */

type Turn = BenchResult | 'lost'

/** Everything that can come of a skill, for somebody who is not looking. */
function anyOf(village: Village, id: string, skill: SkillId): Turn[] {
  const { fit = 'slides' } = find(village, id)
  switch (skill) {
    case 'fit': return FIT_STOPS.map((_, stop) => fitAt(fit, stop))
    case 'layer': return ['neat', 'fine', 'lost']
    case 'way': return ['neat', 'fine', 'snapped']
    case 'shape': return ['neat', 'fine', 'sticks-out']
    default: return ['neat', 'fine']
  }
}

/** The fit as the page opened, and “Just print it” for the rest. */
function quickest(village: Village, save: Save, id: string, skill: SkillId): Turn {
  if (skill !== 'fit')
    return 'fine'
  return fitSkill.result(fitSkill.move(fitSkill.begin({ village, save, part: find(village, id) }), { do: 'settle' })) ?? 'fine'
}

interface Job {
  printer: string
  id: string
  plastic: PlasticId
  at?: BenchId
}

/** Settles whatever this print asks for, and starts it. Each nest takes its plastic, and they try again while there is any. */
export function startJob(village: Village, save: Save, { bench }: Kind, { printer, id, plastic, at }: Job): Save {
  const dice = createDice(save, `bench ${id} ${save.spools[plastic]}`)
  let after = save
  while (whyNot(village, after, printer, id, plastic, at) === null) {
    const [skill] = toSettle(village, after, id, printer)
    if (!skill)
      return startPrint(village, after, printer, id, plastic, at)
    const turn = bench === 'neat' ? 'neat' : bench === 'lazy' ? quickest(village, after, id, skill) : dice.pick(anyOf(village, id, skill))
    after = turn === 'lost' ? loseLayer(village, after, id, plastic) : settle(village, after, id, skill, turn, printer)
  }
  return after
}

/** How many skills were settled for the prints that were started between one save and the next. */
export function countSettled(before: Save, after: Save): number {
  return after.printers.reduce((count, { id, job }) => count + (before.printers.some(printer => printer.id === id && !printer.job) ? printsOn(job).reduce((sum, { skills = [] }) => sum + skills.length, 0) : 0), 0)
}
