import type { InferOutput } from 'valibot'
import type { ExerciseRef } from './measures'
import * as v from 'valibot'
import { isTimed, sameUnit } from './measures'
import { exerciseRef, rangeEnd, validRange } from './model'

const id = v.pipe(v.string(), v.minLength(1))
const name = v.pipe(v.string(), v.minLength(1), v.maxLength(120))
const count = (max: number) => v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(max))
const grams = v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(10_000_000))

export const slot = v.object({
  id,
  exercise: v.object({ ...exerciseRef.entries, name }),
  /** Exercise ids that keep this slot when swapped in (same movement, other kit). */
  swaps: v.pipe(v.array(id), v.maxLength(20)),
  sets: count(20),
  /** The target range, in the exercise's own unit: reps, or seconds when it is timed. */
  min: rangeEnd,
  max: rangeEnd,
  /** A known working weight typed during setup. History, when there is any, wins. */
  startGrams: v.nullable(grams),
  /** Neighbouring slots that share a name are a superset (`groups.ts`). */
  group: v.optional(v.nullable(id), null),
})
export const day = v.object({ id, name: v.pipe(v.string(), v.minLength(1), v.maxLength(60)), slots: v.pipe(v.array(slot), v.maxLength(30)) })
/** 0 = Sunday. */
export const weekdays = v.pipe(v.array(v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(6))), v.maxLength(7))
export const programme = v.object({
  id,
  name,
  origin: v.picklist(['mine', 'library']),
  /** The library programme and version this was set up from. A personal copy keeps it as a record of where it came from. */
  source: v.nullable(v.object({ id, version: count(1000) })),
  days: v.pipe(v.array(day), v.minLength(1), v.maxLength(14)),
  /** Preferred training weekdays, 0 = Sunday. Only a hint: the queue decides what is next, not the calendar. */
  weekdays,
  /** Day ids still to do in this round, in order. The first is Up next. A missed day waits here. */
  queue: v.array(id),
  /** Completed rounds of every day. A session records the round it was started in. */
  cycle: v.pipe(v.number(), v.integer(), v.minValue(0)),
  paused: v.boolean(),
  /** Rounds in this block, about one a week. Null runs with no end. */
  weeks: v.optional(v.nullable(count(104)), null),
  /** The round this block began on. Going round again starts a new block; `cycle` itself only ever goes up. */
  blockStart: v.optional(v.pipe(v.number(), v.integer(), v.minValue(0)), 0),
  /** Every nth round is a lighter week (about 10% less load). Null for none. */
  lighterEvery: v.nullable(count(52)),
  createdAt: v.pipe(v.number(), v.integer(), v.minValue(0)),
})

export type Slot = InferOutput<typeof slot>
export type Day = InferOutput<typeof day>
export type Programme = InferOutput<typeof programme>

/** A programme before the repository gives its days and slots ids. Built by pure functions from a saved workout, a session or the library. */
export interface SlotDraft { exercise: Slot['exercise'], swaps: string[], sets: number, min: number, max: number, startGrams: number | null, group?: string | null }
export interface DayDraft { name: string, slots: SlotDraft[] }
export interface ProgrammeDraft { name: string, origin: Programme['origin'], source: Programme['source'], days: DayDraft[], weekdays: number[], lighterEvery: number | null, weeks: number | null }

export const DEFAULT_SLOT = { sets: 3, min: 8, max: 10 } as const
const DEFAULT_TIMED = { sets: 3, min: 20, max: 40 } as const
const DEFAULT_CARDIO = { sets: 1, min: 600, max: 1200 } as const

/** Where a new slot starts before anyone changes it: 3 × 8–10, 3 × 20–40 s for holds and carries, 10–20 min of cardio. */
export function defaultSlot(exercise: Pick<ExerciseRef, 'equipment' | 'measure'>): { sets: number, min: number, max: number } {
  if (!isTimed(exercise))
    return DEFAULT_SLOT
  return exercise.equipment === 'cardio' ? DEFAULT_CARDIO : DEFAULT_TIMED
}

/** A swap keeps the slot's sets and range while they still mean something: 8–12 reps cannot become 8–12 seconds. */
export function slotAfterSwap(slot: { sets: number, min: number, max: number }, from: Pick<ExerciseRef, 'equipment' | 'measure'>, to: Pick<ExerciseRef, 'equipment' | 'measure'>) {
  return sameUnit(from, to) ? { sets: slot.sets, min: slot.min, max: slot.max } : { ...defaultSlot(to) }
}

export function validProgramme(p: Programme) {
  const ids = p.days.map(d => d.id)
  return new Set(ids).size === ids.length
    && new Set(p.weekdays).size === p.weekdays.length
    && p.blockStart <= p.cycle
    && p.queue.every(q => ids.includes(q))
    && new Set(p.queue).size === p.queue.length
    && p.days.every(d => d.slots.every(s => validRange(s, s.exercise)))
}

/** Rounds finished in this block. */
export function roundsDone(p: Programme) {
  return p.cycle - p.blockStart
}

/** Every round of the block is done: time for the round-up, and a choice of what next. */
export function isFinished(p: Programme) {
  return p.weeks !== null && roundsDone(p) >= p.weeks
}

export function roundLabel(p: Programme) {
  if (isFinished(p))
    return 'Finished'
  return `Round ${roundsDone(p) + 1}${p.weeks === null ? '' : ` of ${p.weeks}`}`
}

export function upNext(p: Programme): Day | null {
  if (p.paused || isFinished(p))
    return null
  const dayId = p.queue[0] ?? p.days[0]?.id
  return p.days.find(d => d.id === dayId) ?? null
}

/** A finished session for this programme's day: that day leaves the queue. An emptied queue starts the next round. */
export function completeDay(p: Programme, scheduled: { dayId: string, cycle: number }): Programme {
  if (scheduled.cycle !== p.cycle || !p.queue.includes(scheduled.dayId))
    return p
  const queue = p.queue.filter(q => q !== scheduled.dayId)
  return queue.length ? { ...p, queue } : { ...p, queue: p.days.map(d => d.id), cycle: p.cycle + 1 }
}

/** Bring a day to the front of this round: done early, or swapped with the day that was Up next. */
export function bringForward(p: Programme, dayId: string): Programme {
  if (!p.days.some(d => d.id === dayId))
    return p
  const rest = p.queue.filter(q => q !== dayId)
  return { ...p, queue: [dayId, ...rest] }
}

/** A day added mid-round joins this round's queue; a removed day leaves it. Keeps the queue a list of real days. */
export function withDays(p: Programme, days: Day[]): Programme {
  const ids = days.map(d => d.id)
  const added = ids.filter(dayId => !p.days.some(d => d.id === dayId))
  let queue = [...p.queue.filter(q => ids.includes(q)), ...added]
  let cycle = p.cycle
  if (!queue.length) {
    queue = ids
    cycle += 1
  }
  return { ...p, days, queue, cycle }
}

export function isLighterWeek(p: Programme) {
  return p.lighterEvery !== null && !isFinished(p) && (roundsDone(p) + 1) % p.lighterEvery === 0
}

const WEEKDAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const
export const weekdayShort = WEEKDAY.map(d => d.slice(0, 3))

/** The next preferred weekday on or after today, as a word ("today", "tomorrow", "Friday"), or null without weekdays. */
export function nextTrainingDay(weekdays: number[], today: number) {
  if (!weekdays.length)
    return null
  for (let ahead = 0; ahead < 7; ahead++) {
    if (weekdays.includes((today + ahead) % 7))
      return ahead === 0 ? 'today' : ahead === 1 ? 'tomorrow' : WEEKDAY[(today + ahead) % 7]!
  }
  return null
}
