import type { AreaId, PlasticId, Save } from '../src/rules/types'
import { THINGS } from '../src/games/apart'
import { find } from '../src/rules/items'
import { newSave } from '../src/rules/save'
import { village } from '../src/rules/village'
import { isVillage } from '../src/rules/villages'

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

export const everywhere = village.areas.map(area => area.id)
/** A spool and a bit of everything: more than helpers ever keep back. */
export const plenty: Record<PlasticId, number> = { PLA: 99, PETG: 99, TPU: 99, ASA: 99, Nylon: 99 }

/** Every side quest done long ago, so nobody is after a word about one. */
export const questsOver: Save['quests'] = Object.fromEntries(village.quests.list.map(({ id, steps, answers }) => [id, { step: steps.length, day: 1, answer: answers![0] }]))

/** All twelve things off the kerb taken to bits long ago, so that a Wednesday is only a Wednesday. */
export const kerbOver: Save['apart'] = { ...newSave(1).apart, taken: THINGS.map(({ id }) => id), done: THINGS.map(({ id }) => id) }

/** This many small printers, all idle. */
export function printers(count: number): Save['printers'] {
  return Array.from({ length: count }, (_, index) => ({ id: `printer-${index + 1}`, kind: 'small', job: null }))
}
