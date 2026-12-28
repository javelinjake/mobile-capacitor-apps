import type { Goal, Line, Outcome, Save, Target } from '../src'
import { expect } from 'vitest'
import { BEDTIME, find, findQuest, isThere, isUnderWay, labelFor, measured, nextForQuest, press, questAnswered, questTaken, rooms, scenes, sleep, stepOf, talkTo, village, whoIsIn } from '../src'
import { afterwards, everywhere, fitted, lightAnswered, plenty, questsOver, saveWith } from './save-with'

/** Somebody who does side quests with nothing but A and the pages, going only where the line at the bottom sends them. */

/** Everything mended, everywhere open and every scene seen, so nobody has anything on their mind but a side quest. */
export function quiet(day: number, changes: Partial<Save> = {}): Save {
  return saveWith({
    day,
    minute: 12 * 60,
    open: everywhere,
    hasTicket: true,
    place: 'garage',
    fitted: fitted(...village.parts.map(({ id: part }) => part), ...afterwards),
    flashes: lightAnswered,
    seen: scenes.map(scene => scene.id),
    spools: plenty,
    canCarry: 3,
    ...changes,
  })
}

/** The day this one comes up, with the others all done long ago, so it is the only one there is. */
export function readyFor(id: string, changes: Partial<Save> = {}): Save {
  const { [id]: _this, ...others } = questsOver
  return quiet(findQuest(village, id)!.from, { ...changes, quests: { ...others, ...changes.quests } })
}

/** Whatever is where the footprints lead. It has to be there. */
function targetAt(save: Save, goal: Goal): Target {
  if ('who' in goal)
    return goal
  const { things } = rooms[goal.room]
  const thing = 'thing' in goal ? things.find(({ id }) => id === goal.thing) : undefined
  expect(thing && isThere(save, thing), `${JSON.stringify(goal)} is on the map`).toBe(true)
  return { thing: thing! }
}

/** Everybody in the room, as the game would have them. */
const standingIn = (save: Save, goal: Goal) => 'who' in goal ? [] : whoIsIn(village, save, goal.room)

export interface Done { save: Save, says: Line[], labels: string[] }

/** One press on the way: what A says it will do, and what it does. */
function pressAt(save: Save, goal: Goal): Outcome & { label: string } {
  const target = targetAt(save, goal)
  return { ...press(village, save, target, 0, standingIn(save, goal)), label: labelFor(village, save, target) }
}

/** Says yes to one that is being offered, and does it to the end, giving the first answer or the second. */
export function doQuest(start: Save, id: string, answer: 0 | 1): Done {
  const quest = findQuest(village, id)!
  const said: Line[] = []
  const labels: string[] = []
  const take = ({ save, says }: Outcome) => {
    said.push(...says)
    return save
  }
  let save = take(talkTo(village, start, quest.who))
  save = take(questTaken(village, save, id))
  for (let turn = 0; isUnderWay(save, quest); turn++) {
    expect(turn, `${id} gets somewhere`).toBeLessThan(20)
    const step = stepOf(save, quest)!
    if (step.kind === 'choose') {
      expect(talkTo(village, save, quest.who).then).toEqual({ kind: 'quest', quest: id })
      save = take(questAnswered(village, save, id, quest.answers![answer]))
      continue
    }
    if (step.kind === 'make' && save.measured.includes(step.part) && save.carrying.length === 0) {
      save = { ...save, carrying: [{ part: step.part, plastic: find(village, step.part).plastic }] }
      continue
    }
    const outcome = pressAt(save, nextForQuest(village, save, quest).to!)
    labels.push(outcome.label)
    const { then } = outcome
    save = take(outcome)
    if (typeof then === 'object' && then.kind === 'measure')
      save = take(measured(save, then.part))
  }
  return { save, says: said, labels }
}

/** This many mornings one after another, with nothing done on any of them. */
export function nightsAfter(save: Save, nights: number): Save[] {
  const mornings: Save[] = []
  for (let night = 0; night < nights; night++)
    mornings.push(sleep(village, { ...(mornings.at(-1) ?? save), minute: BEDTIME }))
  return mornings
}
