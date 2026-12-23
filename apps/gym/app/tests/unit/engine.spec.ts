import type { ExerciseOccurrence, SetValues, Workout } from '@/lib/workout/model'
import { describe, expect, it } from 'vitest'
import { epley, estimateOneRepMax, suggestionStats, suggestNextSet, suggestStart } from '@/lib/workout/engine'
import { defaultSettings } from '@/lib/workout/library'
import { feasibleLoads, roundDown, stepUp } from '@/lib/workout/loads'

const DAY = 86_400_000
const T0 = 1_798_000_000_000
const bench = { id: 'bench-press', name: 'Bench press', equipment: 'barbell', measure: 'load-reps', hands: 1 } as const
const pushups = { id: 'push-up', name: 'Push-ups', equipment: 'bodyweight', measure: 'reps', hands: 1 } as const
const range = { min: 8, max: 10 }
let n = 0

function session(daysAgo: number, sets: [number, number | null][], exercise: typeof bench | typeof pushups = bench, extra: Partial<ExerciseOccurrence> = {}): Workout {
  const startedAt = T0 - daysAgo * DAY
  return {
    version: 1,
    revision: 1,
    id: `w${++n}`,
    source: 'programme',
    scheduled: null,
    startedAt,
    endedAt: startedAt + 3_600_000,
    note: '',
    rest: null,
    timer: null,
    activeId: null,
    moves: [{ id: `m${n}`, exercise, sets: sets.map(([reps, loadGrams], i) => ({ id: `s${n}-${i}`, planned: null, actual: { reps, loadGrams }, loggedAt: startedAt, effort: null, suggested: null, reason: null })), pendingSetId: null, targetSets: 3, target: null, skipped: 0, done: true, lastSkipped: false, prescription: null, group: null, warmups: [], ...extra }],
  }
}

function start(history: Workout[], opts: Partial<Parameters<typeof suggestStart>[0]> = {}) {
  return suggestStart({ history, exercise: bench, range, settings: defaultSettings, now: T0, ...opts })
}

describe('feasible loads', () => {
  it('follows the bar and the plate pairs actually available', () => {
    expect(feasibleLoads('barbell', defaultSettings).slice(0, 4)).toEqual([20_000, 22_500, 25_000, 27_500])
    const tenBar = { ...defaultSettings, bar: 10_000 }
    expect(roundDown(13_000, 'barbell', tenBar)).toBe(12_500)
    // No 1.25 kg pairs: the smallest jump on a 20 kg bar is 5 kg.
    const noSmall = { ...defaultSettings, plates: defaultSettings.plates.map(p => p.grams === 1250 ? { ...p, pairs: 0 } : p) }
    expect(stepUp(40_000, 'barbell', noSmall)).toBe(45_000)
    expect(roundDown(5_000, 'barbell', defaultSettings)).toBe(20_000)
    expect(roundDown(21_000, 'dumbbells', defaultSettings)).toBe(20_000)
  })
})

describe('first load', () => {
  it('uses history, then a typed weight rounded down, then the lightest option', () => {
    expect(start([]).values).toEqual({ reps: 10, loadGrams: 20_000 })
    expect(start([]).reason).toMatch(/Start light/)
    expect(start([], { startGrams: 43_000 }).values.loadGrams).toBe(42_500)
    expect(start([session(3, [[9, 40_000], [9, 40_000], [8, 40_000]])], { startGrams: 60_000 }).values.loadGrams).toBe(40_000)
    expect(start([], { startGrams: 43_000 }).reason).toMatch(/your plates make/)
    expect(start([], { exercise: pushups }).values).toEqual({ reps: 8, loadGrams: null })
  })
})

describe('between sessions', () => {
  it('adds one feasible step when every set reached the top of the range', () => {
    const s = start([session(3, [[10, 40_000], [10, 40_000], [11, 40_000]])])
    expect(s.values).toEqual({ reps: 8, loadGrams: 42_500 })
    expect(s.reason).toMatch(/one step heavier/)
    expect(start([session(3, [[10, 40_000], [10, 40_000]])], { settings: { ...defaultSettings, bar: 10_000 } }).values.loadGrams).toBe(42_500)
  })

  it('holds the weight within range and aims for one more rep', () => {
    expect(start([session(3, [[9, 40_000], [8, 40_000], [8, 40_000]])]).values).toEqual({ reps: 9, loadGrams: 40_000 })
  })

  it('a one-rep miss holds; two sessions below the range take about 10% off', () => {
    expect(start([session(3, [[7, 40_000], [7, 40_000]])]).values).toEqual({ reps: 8, loadGrams: 40_000 })
    const twice = start([session(3, [[7, 40_000], [6, 40_000]]), session(6, [[7, 40_000], [7, 40_000]])])
    expect(twice.values.loadGrams).toBe(35_000)
    expect(twice.reason).toMatch(/two sessions running/)
  })

  it('uses the top-load sets when loads were mixed', () => {
    expect(start([session(3, [[12, 30_000], [10, 40_000], [10, 40_000]])]).values.loadGrams).toBe(42_500)
  })

  it('reduces once after 14 days away, not after 13, and once when both rules apply', () => {
    expect(start([session(13, [[9, 40_000]])]).values.loadGrams).toBe(40_000)
    const back = start([session(14, [[9, 40_000]])])
    expect(back.values.loadGrams).toBe(35_000)
    expect(back.reason).toMatch(/Back after 14 days/)
    const both = start([session(20, [[6, 40_000]]), session(24, [[6, 40_000]])])
    expect(both.values.loadGrams).toBe(35_000)
    expect(both.reason).toMatch(/Back after 20 days and short/)
  })

  it('never goes below the lightest load', () => {
    expect(start([session(20, [[9, 20_000]])]).values.loadGrams).toBe(20_000)
  })

  it('works a new rep range out from the strength estimate, rounding down', () => {
    expect(epley(100_000, 5)).toBeCloseTo(116_666.67, 1)
    const history = [session(3, [[3, 100_000], [3, 100_000]])]
    expect(estimateOneRepMax(history, bench.id)).toBeCloseTo(110_000, 3)
    const s = start(history, { range: { min: 10, max: 12 } })
    expect(s.values.loadGrams).toBe(77_500)
    expect(s.reason).toMatch(/estimated best single/)
  })

  it('keeps reps-only work out of the loaded estimate', () => {
    expect(estimateOneRepMax([session(3, [[20, null]], pushups)], pushups.id)).toBeNull()
    expect(start([session(3, [[10, null], [10, null]], pushups)], { exercise: pushups }).values).toEqual({ reps: 10, loadGrams: null })
  })

  it('a lighter week takes about 10% off the suggestion', () => {
    expect(start([session(3, [[9, 40_000]])], { lighter: true }).values.loadGrams).toBe(35_000)
  })
})

describe('next set', () => {
  function move(last: SetValues, effort: 'easy' | 'right' | 'hard' | null, target = 8): ExerciseOccurrence {
    return session(0, [[last.reps!, last.loadGrams]], bench, { target: { reps: target, loadGrams: 40_000 } }).moves.map(m => ({ ...m, sets: m.sets.map(s => ({ ...s, effort })) }))[0]!
  }
  it('over target and easy adds a step; missing effort holds; short or hard removes one; overrides count', () => {
    expect(suggestNextSet(move({ reps: 10, loadGrams: 40_000 }, 'easy'), defaultSettings)?.values.loadGrams).toBe(42_500)
    expect(suggestNextSet(move({ reps: 10, loadGrams: 40_000 }, null), defaultSettings)?.values.loadGrams).toBe(40_000)
    expect(suggestNextSet(move({ reps: 7, loadGrams: 40_000 }, null), defaultSettings)?.values.loadGrams).toBe(40_000)
    expect(suggestNextSet(move({ reps: 6, loadGrams: 40_000 }, null), defaultSettings)?.values.loadGrams).toBe(37_500)
    expect(suggestNextSet(move({ reps: 8, loadGrams: 40_000 }, 'hard'), defaultSettings)?.reason).toMatch(/Too hard/)
    // The person lifted 45 kg instead of the suggested 40: the next set builds on 45.
    expect(suggestNextSet(move({ reps: 8, loadGrams: 45_000 }, 'right'), defaultSettings)?.values.loadGrams).toBe(45_000)
  })
})

describe('suggestion review', () => {
  it('counts only sets that had a suggestion', () => {
    const w = session(2, [[8, 40_000], [8, 42_500], [8, 40_000]], bench, { skipped: 1, prescription: { slotId: 'x', min: 8, max: 10, reason: '', suggested: null } })
    w.moves[0]!.sets[0]!.suggested = { reps: 8, loadGrams: 40_000 }
    w.moves[0]!.sets[1]!.suggested = { reps: 8, loadGrams: 40_000 }
    expect(suggestionStats([w], { since: T0 - 28 * DAY })).toMatchObject({ sessions: 1, accepted: 1, changed: 1, skipped: 1 })
  })
})
