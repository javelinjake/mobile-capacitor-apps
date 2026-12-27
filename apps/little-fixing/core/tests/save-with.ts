import type { PlanStage } from '../src/rules/plan-list'
import type { AreaId, Box, PlasticId, Save } from '../src/rules/types'
import { THINGS } from '../src/games/apart'
import { find, findItem, salePlastic } from '../src/rules/items'
import { messages } from '../src/rules/other-light'
import { plans } from '../src/rules/plan-list'
import { newSave } from '../src/rules/save'
import { village } from '../src/rules/village'
import { isVillage } from '../src/rules/villages'
import { messageWords } from '../src/story/chapters'

/** A normal first morning, with only what a test cares about changed. */
export function saveWith(changes: Partial<Save> = {}): Save {
  return { ...newSave(1), ...changes }
}

/** Every one of these fitted in the right plastic, long ago. */
export function fitted(...parts: string[]): Save['fitted'] {
  return Object.fromEntries(parts.map(id => [id, { day: 1, plastic: find(village, id).plastic, pieces: find(village, id).pieces ?? 1 }]))
}

/** Everything in the villages down the line, for a test about home that is long after there is a railcar. */
export const downTheLine = village.extras.filter(({ set }) => isVillage(set as AreaId)).map(({ id }) => id)

/** What goes wrong in your own house after the first four, for a test about a day when nothing is left to mend. */
export const yourHouse = village.extras.filter(({ set }) => set === 'house').map(({ id }) => id)

/** The jobs of every chapter after the ending, for a test about a day when nothing is left to mend. */
export const afterwards = village.extras.filter(({ set }) => set === 'other-light').map(({ id }) => id)

/** Everything the light across the water ever says, answered long ago. */
export const lightAnswered: Save['flashes'] = { letters: '', said: Object.fromEntries(messages.map(({ id }) => [id, { day: 1, answer: messageWords[id].answers[0].words }])) }

/** Letters in the longest thing that goes on the line at the bottom by itself. Two lines of it, with large words on the smallest phone. */
export const LONGEST_AT_THE_BOTTOM = 52

export const everywhere = village.areas.map(area => area.id)
/** Enough of everything for anything. */
export const plenty: Record<PlasticId, number> = { PLA: 99, PETG: 99, TPU: 99, ASA: 99, Nylon: 99 }

/** Every side quest done long ago, so nobody is after a word about one. */
export const questsOver: Save['quests'] = Object.fromEntries(village.quests.list.map(({ id, steps, answers }) => [id, { step: steps.length, day: 1, answer: answers![0] }]))

/** All twelve things off the kerb taken to bits long ago, so that a Wednesday is only a Wednesday. */
export const kerbOver: Save['apart'] = { ...newSave(1).apart, taken: THINGS.map(({ id }) => id), done: THINGS.map(({ id }) => id) }

/** This many small printers, all idle. */
export function printers(count: number): Save['printers'] {
  return Array.from({ length: count }, (_, index) => ({ id: `printer-${index + 1}`, kind: 'small', job: null }))
}

/** A box with these in it, at their own prices, in the plastic they come in. It came this morning, with the first of the notes. */
export function boxOf(id: string, items: string[], more: Partial<Box> = {}): Box {
  return { id, plastic: salePlastic(village, newSave(1), items[0]!), pieces: items.map(item => ({ item, price: findItem(village, item).sells, isDone: false })), day: 1, note: 0, ...more }
}

/** Every one of the village plans as far on as this, begun the morning after the light. Half built is half of the money and half of the printing. */
export function allPlans(stage: PlanStage): Save['plans'] {
  return Object.fromEntries(plans.map(({ id, money, pieces, choices }) => {
    const made = stage === 'pegs' ? {} : stage === 'half' ? Object.fromEntries(Object.entries(pieces).map(([piece, count]) => [piece, Math.ceil(count / 2)])) : pieces
    const prints = Object.values(made).reduce((sum, count) => sum + count, 0)
    return [id, { money: stage === 'pegs' ? 0 : stage === 'half' ? money / 2 : money, prints, made, ...(choices ? { choice: choices[2]! } : {}), ...(stage === 'done' ? { day: 2 } : {}) }]
  }))
}
