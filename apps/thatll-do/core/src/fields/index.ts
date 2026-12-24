import type { Field, Flock } from '../flock/types'
import type { FieldGroup, FieldPlan } from './types'
import { createRng } from '@ld/utils/random/rng'
import { makeField } from '../flock/field'
import { makeFlock } from '../flock/flock'
import { FELL } from './fell'
import { HILLSIDE } from './hillside'
import { LOWLAND } from './lowland'

export const FIELDS: readonly FieldPlan[] = [...LOWLAND, ...HILLSIDE, ...FELL]

export const GROUPS: readonly FieldGroup[] = [
  { id: 'lowland', name: 'Lowland', from: 1, to: 10, about: 'Groups to gather, bushes and lambs.', needs: 0 },
  { id: 'hillside', name: 'Hillside', from: 11, to: 20, about: 'Rams, smaller gates, and two gates in a row.', needs: 0 },
  { id: 'fell', name: 'Fell', from: 21, to: 30, about: 'Walls, bridges and a road to cross.', needs: 200 },
]

/** The most sheep a flock can be. Any more and one dog cannot get them home. */
export const MOST_SHEEP = 300

export function findField(id: number): FieldPlan | undefined {
  return FIELDS.find(field => field.id === id)
}

export function groupOf(id: number): FieldGroup {
  return GROUPS.find(({ from, to }) => id >= from && id <= to) ?? GROUPS[0]
}

/** How many sheep somebody who never lost one, and never had a lamb, would have after this field. */
export function flockBy(id: number): number {
  return FIELDS.filter(field => field.id <= id).reduce((sum, field) => sum + field.adds, 0)
}

/** A field ready to play, with `count` sheep in it. The same `seed` puts them in the same places. */
export function openUp(plan: Omit<FieldPlan, 'id' | 'adds' | 'tip'>, count: number, seed: number | string): { field: Field, flock: Flock } {
  const field = makeField(count, plan)
  // A small flock has room for only so many: never more lambs and rams than half of it.
  const lambs = Math.min(plan.lambs ?? 0, Math.floor(count * 0.4))
  const rams = Math.min(plan.rams ?? 0, Math.floor(count * 0.1))
  return { field, flock: makeFlock(count, field, createRng(seed).next, { lambs, rams, lots: plan.lots }) }
}
