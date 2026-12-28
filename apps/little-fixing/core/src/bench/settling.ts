import type { BenchResult, Mistake, Part, PlasticId, Print, Save, SkillId, Village } from '../rules/types'
import type { Moment } from './skills'
import { find, isDone, uses } from '../rules/items'
import { stillToPrint } from '../rules/jobs'
import { knackOf } from './knack'
import { LAYER, MOST_SKILLS } from './numbers'
import { inOrder, momentFor } from './skills'
import { hasProps } from './way'

/**
 * What a print asks of you, and what you have settled about it so far. It is kept in the save until the print starts, so
 * you can leave and come back, and it goes with the print from then on. The next print of the same thing asks afresh.
 *
 * Nothing here ever stops a print. Anything not settled by the time it starts is fine, and fine is not neat.
 */

const isMistake = (result: BenchResult): result is Mistake => result !== 'neat' && result !== 'fine'

/**
 * What the next print of it is down for. The lens gear has something else for each piece, going by how many are in or on
 * their way. Doing it again takes one piece more, which asks for the last thing that any of them did.
 */
function downFor(village: Village, save: Save, { id, skills = [], eachPiece }: Part): SkillId[] {
  if (!eachPiece)
    return skills
  if (isDone(village, save, id))
    return eachPiece.findLast(piece => inOrder(piece).length > 0) ?? []
  const next = eachPiece.length - stillToPrint(village, save, id)
  return eachPiece[Math.min(next, eachPiece.length - 1)]!
}

/** A printer you have just bought, and have not seen to the first layer of. */
const isNewPrinter = (save: Save, printer: string | undefined) => save.printers.some(({ id, isNew }) => id === printer && isNew === true)

/**
 * The skills a print of this asks for, in the order they come up. The quick jobs never ask for any. Everything else asks
 * for the first layer as well on a printer that is new, unless that would make three. The first day has enough to learn in
 * it already, so the first layer looks after itself until the day after, on a new printer too.
 */
export function asksFor(village: Village, save: Save, partId: string, printer?: string): SkillId[] {
  if (!save.asked.includes(partId))
    return []
  const skills = downFor(village, save, find(village, partId))
  if (save.day < LAYER.fromDay)
    return inOrder(skills.filter(skill => skill !== 'layer'))
  const hasRoom = skills.length > 0 && skills.length < MOST_SKILLS
  return inOrder(isNewPrinter(save, printer) && hasRoom ? [...skills, 'layer'] : skills)
}

/** The ones you have not settled yet. */
export function toSettle(village: Village, save: Save, partId: string, printer?: string): SkillId[] {
  const done = save.settled[partId] ?? {}
  return asksFor(village, save, partId, printer).filter(skill => done[skill] === undefined)
}

const ORDER: readonly Moment[] = ['measuring', 'before', 'starting']

/**
 * What to settle now, or null when there is nothing. `measuring` is as the last size is written down, `before` is on the
 * printer's page, and `starting` is once you have chosen the plastic and said go. One that was left earlier comes up at the
 * next of these.
 */
export function nextToSettle(village: Village, save: Save, partId: string, moment: Moment, printer?: string): SkillId | null {
  const isDue = (skill: SkillId) => ORDER.indexOf(momentFor(skill)) <= ORDER.indexOf(moment)
  return toSettle(village, save, partId, printer).find(isDue) ?? null
}

/** Settled for the next print of this, and not asked again until there is another. You have met that skill now. */
export function settle(village: Village, save: Save, partId: string, skill: SkillId, result: BenchResult, printer?: string): Save {
  if (!toSettle(village, save, partId, printer).includes(skill))
    return save
  return {
    ...save,
    settled: { ...save.settled, [partId]: { ...save.settled[partId], [skill]: result } },
    skills: { ...save.skills, [skill]: save.skills[skill] ?? 0 },
  }
}

/** "The usual way", once you know a skill that well: one press, and always neat. */
export function theUsualWay(village: Village, save: Save, partId: string, skill: SkillId, printer?: string): Save {
  return knackOf(save, skill) === 'usual' ? settle(village, save, partId, skill, 'neat', printer) : save
}

/** What goes with a print from the bench: what it asked for, whether that was all right, and any props. Nothing for a quick job. */
export function cameOut(village: Village, save: Save, partId: string, printer: string): Pick<Print, 'skills' | 'isNeat' | 'mistake' | 'hasProps'> {
  const skills = asksFor(village, save, partId, printer)
  if (skills.length === 0)
    return {}
  const results = skills.map(skill => save.settled[partId]?.[skill] ?? 'fine')
  const mistake = results.find(isMistake)
  return {
    skills,
    ...(results.every(result => result === 'neat') ? { isNeat: true } : {}),
    ...(mistake ? { mistake } : {}),
    // Only if you laid it that way. Nobody puts props under a thing you just printed as it was.
    ...(hasProps(save.settled[partId]?.way) ? { hasProps: true } : {}),
  }
}

/** The first layer came up off the bed: that print's plastic is gone, and nothing else is. The job is still there to do. */
export function loseLayer(village: Village, save: Save, partId: string, plastic: PlasticId): Save {
  const needs = uses(find(village, partId))
  if (!save.asked.includes(partId) || save.spools[plastic] < needs)
    return save
  return { ...save, spools: { ...save.spools, [plastic]: save.spools[plastic] - needs } }
}
