import type { ExerciseRef } from '@/lib/workout/measures'
import type { SetValues, Workout } from '@/lib/workout/model'
import { describe, expect, it } from 'vitest'
import { axisTicks, nearestPoint, percentAlong } from '@/lib/chart'
import { findExercise, refOf } from '@/lib/workout/exercises'
import { exerciseProgress, setsByPattern, trainedExercises, trainingWeeks, weekStart } from '@/lib/workout/progress'
import { brokenRecords, personalBests, recordKinds, sessionRecords } from '@/lib/workout/records'

const find = (id: string) => refOf(findExercise(id)!)
const [bench, plank, pullUp, carry, bike] = ['bench-press', 'bodyweight-plank', 'pull-up', 'dumbbells-farmers-carry', 'cardio-exercise-bike'].map(find) as [ExerciseRef, ExerciseRef, ExerciseRef, ExerciseRef, ExerciseRef]
const DAY = 86_400_000
/** A Wednesday, midday. */
const NOW = new Date(2026, 11, 23, 12).getTime()

let n = 0
function session(at: number, ...moves: [ExerciseRef, SetValues[]][]): Workout {
  const id = `w${++n}`
  return {
    version: 1,
    revision: 1,
    id,
    source: 'quick-log',
    scheduled: null,
    startedAt: at,
    endedAt: at + 3_600_000,
    note: '',
    rest: null,
    timer: null,
    activeId: null,
    moves: moves.map(([exercise, sets], m) => ({ id: `${id}-${m}`, exercise, sets: sets.map((actual, i) => ({ id: `${id}-${m}-${i}`, planned: null, actual, loggedAt: at + i, effort: null, suggested: null, reason: null })), pendingSetId: null, targetSets: 3, target: null, skipped: 0, done: true, lastSkipped: false, prescription: null, group: null, warmups: [] })),
  }
}
const lift = (reps: number, kg: number): SetValues => ({ reps, loadGrams: kg * 1000 })
const reps = (count: number, kg = 0): SetValues => ({ reps: count, loadGrams: kg ? kg * 1000 : null })
const hold = (seconds: number, kg = 0): SetValues => ({ reps: null, loadGrams: kg ? kg * 1000 : null, seconds })

describe('personal records', () => {
  it('tracks what each kind of exercise is measured by', () => {
    expect(recordKinds(bench)).toEqual(['estimate', 'load'])
    expect(recordKinds(pullUp)).toEqual(['reps', 'load'])
    expect(recordKinds(plank)).toEqual(['time'])
    expect(recordKinds(carry)).toEqual(['time', 'load'])
  })

  it('keeps timed, bodyweight and high-rep sets out of the estimate', () => {
    const history = [session(NOW - 3 * DAY, [bench, [lift(20, 60), lift(5, 50)]], [carry, [hold(30, 24)]], [pullUp, [reps(8, 10), reps(12)]])]
    expect(personalBests(history, bench)).toMatchObject([{ kind: 'estimate', value: 50_000 * (1 + 5 / 30) }, { kind: 'load', value: 60_000 }])
    expect(personalBests(history, carry)).toMatchObject([{ kind: 'time', value: 30 }, { kind: 'load', value: 24_000 }])
    expect(personalBests(history, pullUp)).toMatchObject([{ kind: 'reps', value: 12 }, { kind: 'load', value: 10_000 }])
  })

  it('the first session sets a mark, and only beating it is a record', () => {
    const first = session(NOW - 6 * DAY, [bench, [lift(8, 40)]])
    const same = session(NOW - 4 * DAY, [bench, [lift(8, 40)]])
    const better = session(NOW - 2 * DAY, [bench, [lift(9, 40), lift(10, 40), lift(10, 40)]])
    expect(brokenRecords([first], first, bench)).toEqual([])
    expect(brokenRecords([first, same], same, bench)).toEqual([])
    // Heavier and equal are not the same thing: the weight did not move, the estimate did, and the first set of ten holds it.
    expect(brokenRecords([first, same, better], better, bench)).toMatchObject([{ kind: 'estimate', setId: better.moves[0]!.sets[1]!.id, previous: 40_000 * (1 + 8 / 30) }])
  })

  it('follows a correction and a deletion, because nothing is stored', () => {
    const first = session(NOW - 6 * DAY, [plank, [hold(40)]])
    const slip = session(NOW - 2 * DAY, [plank, [hold(450)]])
    expect(sessionRecords([first, slip], slip)).toMatchObject([{ exercise: { id: plank.id }, records: [{ value: 450 }] }])
    const fixed = { ...slip, moves: slip.moves.map(m => ({ ...m, sets: m.sets.map(s => ({ ...s, actual: hold(35) })) })) }
    expect(sessionRecords([first, fixed], fixed)).toEqual([])
    expect(personalBests([first, fixed], plank)).toMatchObject([{ value: 40 }])
    expect(brokenRecords([slip], slip, plank)).toEqual([])
  })

  it('judges an old session by what came before it, not by what came after', () => {
    const [a, b, c] = [session(NOW - 9 * DAY, [plank, [hold(30)]]), session(NOW - 6 * DAY, [plank, [hold(40)]]), session(NOW - 3 * DAY, [plank, [hold(60)]])]
    expect(brokenRecords([c!, a!, b!], b!, plank)).toMatchObject([{ value: 40, previous: 30 }])
  })
})

describe('progress', () => {
  it('charts the estimate for lifts, and the heaviest weight when there is no estimate', () => {
    const history = [session(NOW - DAY, [bench, [lift(8, 40), lift(6, 45)]]), session(NOW - 5 * DAY, [bench, [lift(8, 40)]]), session(NOW - 3 * DAY, [bench, [lift(15, 40)]])]
    const { kind, sessions } = exerciseProgress(history, bench)
    expect(kind).toBe('estimate')
    expect(sessions.map(s => s.value && Math.round(s.value))).toEqual([50_667, null, 54_000])
    expect(exerciseProgress([history[2]!], bench)).toMatchObject({ kind: 'load', sessions: [{ value: 40_000 }] })
    expect(exerciseProgress([], bench)).toEqual({ kind: 'estimate', sessions: [] })
  })

  it('counts training days by calendar week from Monday, with quiet weeks kept', () => {
    const sunday = new Date(2026, 11, 20, 23, 30).getTime()
    const monday = new Date(2026, 11, 21, 0, 5).getTime()
    const history = [session(sunday, [bench, [lift(8, 40)]]), session(monday, [bench, [lift(8, 40)]]), session(monday + 3_600_000, [plank, [hold(30), hold(30)]])]
    const weeks = trainingWeeks(history, NOW, 4)
    expect(weeks.map(w => [w.days, w.sessions.length, w.sets])).toEqual([[0, 0, 0], [0, 0, 0], [1, 1, 1], [1, 2, 3]])
    expect(new Date(weeks.at(-1)!.start).getDay()).toBe(1)
    expect(weeks.map(w => weekStart(w.start))).toEqual(weeks.map(w => w.start))
  })

  it('starts every week at midnight across a clock change', () => {
    for (const w of trainingWeeks([], new Date(2026, 3, 8).getTime(), 8))
      expect([new Date(w.start).getDay(), new Date(w.start).getHours()]).toEqual([1, 0])
  })

  it('adds up sets by movement, a missing one included, and an unknown custom move as its own row', () => {
    const odd: ExerciseRef = { id: 'c1', name: 'Wobble', equipment: 'machine', measure: 'load-reps', hands: 1 }
    const rows = setsByPattern([session(NOW, [bench, [lift(8, 40), lift(8, 40)]], [bike, [hold(600)]], [odd, [lift(8, 10)]])], [])
    expect(rows[0]).toEqual({ pattern: 'push', sets: 2 })
    expect(rows).toContainEqual({ pattern: 'squat', sets: 0 })
    expect(rows).toContainEqual({ pattern: 'cardio', sets: 1 })
    expect(rows).toContainEqual({ pattern: null, sets: 1 })
  })

  it('lists exercises by when they were last done, whatever order history is in', () => {
    const history = [session(NOW - DAY, [plank, [hold(30)]]), session(NOW - 5 * DAY, [bench, [lift(8, 40)]], [plank, [hold(30)]]), session(NOW, [bike, []])]
    expect(trainedExercises(history).map(e => [e.exercise.id, e.sessions])).toEqual([[plank.id, 2], [bench.id, 1]])
  })
})

describe('chart scale', () => {
  it('uses round steps that cover the data', () => {
    expect(axisTicks([50.7, 85.5])).toEqual([40, 60, 80, 100])
    expect(axisTicks([5, 11], 'whole')).toEqual([4, 6, 8, 10, 12])
    expect(axisTicks([30, 82], 'time')).toEqual([30, 60, 90])
    expect(axisTicks([600, 1350], 'time')).toEqual([600, 900, 1200, 1500])
  })

  it('gives a flat line room, and never goes below zero', () => {
    for (const [values, kind] of [[[40, 40], 'number'], [[1, 1], 'whole'], [[5, 5], 'time'], [[0.5, 0.5], 'number']] as const) {
      const ticks = axisTicks([...values], kind)
      expect(ticks.length).toBeGreaterThanOrEqual(3)
      expect(ticks[0]).toBeGreaterThanOrEqual(0)
      expect(ticks.at(-1)!).toBeGreaterThanOrEqual(values[0])
      expect(new Set(ticks).size).toBe(ticks.length)
    }
  })

  it('finds the point under a finger', () => {
    expect(percentAlong(5, 0, 10)).toBe(50)
    expect(percentAlong(3, 3, 3)).toBe(50)
    expect(nearestPoint([0, 40, 100], 65)).toBe(1)
    expect(nearestPoint([0, 40, 100], 75)).toBe(2)
  })
})
