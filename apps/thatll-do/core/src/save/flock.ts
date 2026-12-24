import type { FieldPlan } from '../fields/types'
import type { Go, Stars } from '../play/stars'
import type { Save } from './save'
import { FIELDS, findField, flockBy, groupOf, MOST_SHEEP } from '../fields'
import { starsFor } from '../play/stars'

/** One lamb for this many sheep that came home. */
const SHEEP_PER_LAMB = 40

export function starsOf(save: Save, id: number): Stars {
  return save.fields[id]?.stars ?? 0
}

/** The first field that has not been passed. None after the last. */
export function nextField(save: Save): FieldPlan | undefined {
  return FIELDS.find(({ id }) => !save.fields[id])
}

/** Whether a field's group has let them in. The Fell wants two hundred sheep. */
export function isGroupOpen(save: Save, id: number): boolean {
  const { from, needs } = groupOf(id)
  const isReached = from === 1 || save.fields[from - 1] !== undefined
  return isReached && (needs === 0 || save.fellOpen || save.flock >= needs)
}

export function isOpen(save: Save, id: number): boolean {
  return save.fields[id] !== undefined || (nextField(save)?.id === id && isGroupOpen(save, id))
}

/** How many sheep go into a field: the flock and the ones that join there, or the same as the first time. */
export function arrivesWith(save: Save, id: number): number {
  const record = save.fields[id]
  if (record)
    return record.arrived
  // The first ten are already theirs.
  const joining = id === 1 ? 0 : findField(id)?.adds ?? 0
  return Math.min(MOST_SHEEP, save.flock + joining)
}

/**
 * Lambs come with the first three stars at a field. A flock that has lost a lot can also win some back, by getting three
 * stars at any old field, until it is as big as if it had never lost one. Otherwise a careless Lowland would shut the Fell.
 */
function lambsFor(save: Save, id: number, go: Go, stars: Stars): number {
  if (stars < 3)
    return 0
  const isFirst = starsOf(save, id) < 3
  const furthest = Math.max(id, ...Object.keys(save.fields).map(Number))
  if (!isFirst && save.flock >= flockBy(furthest))
    return 0
  return Math.floor(go.home / SHEEP_PER_LAMB)
}

export interface FieldResult {
  id: number
  count: number
  home: number
  lost: number
  seconds: number
  stars: Stars
  /** It moved them on: a field that was not passed before. */
  isNew: boolean
  lambs: number
  /** The quickest there had been with every sheep home, before this. */
  bestBefore?: number
  /** The flock now. */
  flock: number
}

/** Counts a finished go. Strays only ever come off the flock on a new field that was passed. */
export function fieldDone(save: Save, id: number, go: Go): { save: Save, result: FieldResult } {
  const stars = starsFor(go)
  const record = save.fields[id]
  const isNew = stars > 0 && !record
  const lost = go.count - go.home
  const lambs = lambsFor(save, id, go, stars)
  const after = Math.min(MOST_SHEEP, (isNew ? go.home : save.flock) + lambs)
  const result: FieldResult = { id, count: go.count, home: go.home, lost, seconds: go.seconds, stars, isNew, lambs: after - (isNew ? go.home : save.flock), bestBefore: record?.best, flock: after }
  if (stars === 0)
    return { save, result }

  const best = lost === 0 ? Math.min(go.seconds, record?.best ?? Infinity) : record?.best
  const { last: _, ...rest } = save
  return {
    result,
    save: {
      ...rest,
      flock: after,
      fields: {
        ...save.fields,
        [id]: {
          stars: Math.max(stars, record?.stars ?? 0) as 1 | 2 | 3,
          arrived: record?.arrived ?? go.count,
          ...(best === undefined ? {} : { best }),
        },
      },
      ...(isNew ? { last: { id, before: save.flock, lost, fetched: false } } : {}),
      fellOpen: save.fellOpen || after >= groupOf(FIELDS.length).needs,
    },
  }
}

/** Whether "Again" gives the strays back: only straight after the field that lost them. */
export function canTakeBack(save: Save, id: number): boolean {
  return save.last?.id === id && save.last.lost > 0 && !save.last.fetched
}

/** "Again", after leaving some out: the field is not passed any more, and the flock is what it was before it. */
export function takeBack(save: Save, id: number): Save {
  if (!save.last || !canTakeBack(save, id))
    return save
  const { last, ...rest } = save
  const { [id]: _, ...fields } = save.fields
  return { ...rest, fields, flock: last.before }
}

/** Setting off for a field closes the book on the last one: its strays are gone. */
export function setOff(save: Save, id: number): Save {
  if (!save.last || save.last.id === id)
    return save
  const { last: _, ...rest } = save
  return rest
}
