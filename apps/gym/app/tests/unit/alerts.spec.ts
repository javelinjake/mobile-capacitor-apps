import type { NotificationPlan } from '@ld/utils/notifications/policy'
import type { Library } from '@/lib/workout/library'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createAlerts } from '@/lib/alerts'
import { alertPlans, holdsScreen } from '@/lib/workout/alerts'
import { changeLibrary } from '@/lib/workout/commands'
import { findExercise } from '@/lib/workout/exercises'
import { emptyLibrary, readLibrary } from '@/lib/workout/library'

const MINUTE = 60_000
/** A Wednesday, 10:00. */
const NOW = new Date(2026, 11, 23, 10).getTime()

function make(settings: Partial<Library['settings']> = {}) {
  let id = 0
  let now = NOW
  let library = { ...emptyLibrary(), settings: { ...emptyLibrary().settings, restNotify: true, ...settings } }
  const run = (command: Parameters<typeof changeLibrary>[1]) => {
    library = readLibrary(changeLibrary(library, command, { id: () => `id-${++id}`, now: () => now, changed: () => new Error('changed') }))
    return library
  }
  return {
    run,
    advance: (ms: number) => { now += ms },
    now: () => now,
    get library() { return library },
    log(reps = 8) {
      const move = library.active!.moves.find(m => m.pendingSetId)!
      const timed = move.exercise.measure === 'time'
      return run({ kind: 'log', moveId: move.id, setId: move.pendingSetId!, actual: timed ? { reps: null, loadGrams: null, seconds: 30 } : { reps, loadGrams: 40_000 }, effort: null, suggested: null })
    },
  }
}
const bench = findExercise('bench-press')!
const plank = findExercise('bodyweight-plank')!
const clocks = (g: ReturnType<typeof make>, onScreen = false) => alertPlans(g.library, g.now(), onScreen).filter(p => p.type !== 'reminder')

describe('rest and timer alerts', () => {
  it('fires when rest ends and says what is next', () => {
    const g = make()
    g.run({ kind: 'add', exercise: bench })
    expect(clocks(g)).toEqual([])
    g.log()
    expect(clocks(g)).toMatchObject([{ type: 'rest', at: NOW + 90_000, title: 'Rest is over', body: 'Set 2 of Bench press is next.' }])
  })

  it('moves with the rest, and goes when it is ended, finished or thrown away', () => {
    const g = make()
    g.run({ kind: 'add', exercise: bench })
    g.log()
    g.run({ kind: 'rest-adjust', seconds: 15 })
    expect(clocks(g)).toMatchObject([{ at: NOW + 105_000 }])
    const resting = g.library
    g.run({ kind: 'next', moveId: g.library.active!.moves[0]!.id })
    expect(clocks(g)).toEqual([])
    const finished = changeLibrary(resting, { kind: 'finish' }, { id: () => 'x', now: () => NOW + 1000, changed: () => new Error('changed') })
    expect(alertPlans(finished, NOW + 1000, false)).toEqual([])
  })

  it('is only for someone who said yes, and never for a rest already over', () => {
    for (const restNotify of [null, false]) {
      const g = make({ restNotify })
      g.run({ kind: 'add', exercise: bench })
      g.log()
      expect(clocks(g)).toEqual([])
    }
    const g = make()
    g.run({ kind: 'add', exercise: bench })
    g.log()
    g.advance(91_000)
    expect(clocks(g)).toEqual([])
  })

  it('marks a timed set reaching its target, until the clock is stopped', () => {
    const g = make()
    g.run({ kind: 'add', exercise: plank })
    const setId = g.library.active!.moves[0]!.pendingSetId!
    g.run({ kind: 'timer-start', setId, targetSeconds: 45 })
    // Five seconds to get into position, then the 45.
    expect(clocks(g)).toMatchObject([{ type: 'timer', at: NOW + 50_000, title: '45 s done' }])
    g.advance(20_000)
    g.run({ kind: 'timer-stop' })
    expect(clocks(g)).toEqual([])
  })

  it('has nothing to say for a timed set without a target', () => {
    const g = make()
    g.run({ kind: 'add', exercise: plank })
    g.run({ kind: 'timer-start', setId: g.library.active!.moves[0]!.pendingSetId!, targetSeconds: null })
    expect(clocks(g)).toEqual([])
  })
})

describe('training reminders', () => {
  const on = { reminders: { on: true, weekdays: [1, 3], time: '18:30' } }

  it('covers four weeks of the chosen days at the chosen time', () => {
    const plans = alertPlans(make(on).library, NOW, true)
    expect(plans).toHaveLength(8)
    expect(new Set(plans.map(p => p.id)).size).toBe(8)
    expect(plans.map(p => new Date(p.at)).every(d => [1, 3].includes(d.getDay()) && d.getHours() === 18 && d.getMinutes() === 30)).toBe(true)
    expect(plans[0]!.at).toBe(new Date(2026, 11, 23, 18, 30).getTime())
  })

  it('leaves today alone once there is a workout in it, or once the time has gone', () => {
    const g = make(on)
    g.run({ kind: 'add', exercise: bench })
    expect(alertPlans(g.library, NOW, true).filter(p => p.type === 'reminder')[0]!.at).toBe(new Date(2026, 11, 28, 18, 30).getTime())
    g.log()
    g.run({ kind: 'finish' })
    expect(alertPlans(g.library, NOW, true)[0]!.at).toBe(new Date(2026, 11, 28, 18, 30).getTime())
    expect(alertPlans(make(on).library, new Date(2026, 11, 23, 19).getTime(), true)[0]!.at).toBe(new Date(2026, 11, 28, 18, 30).getTime())
  })

  it('keeps its wall-clock time across a clock change, and stays off by default', () => {
    const spring = alertPlans(make(on).library, new Date(2027, 2, 20).getTime(), true)
    expect(spring.every(p => new Date(p.at).getHours() === 18)).toBe(true)
    expect(alertPlans(emptyLibrary(), NOW, true)).toEqual([])
  })
})

describe('holding the screen on', () => {
  it('lasts while a workout is moving and lets go of a forgotten one', () => {
    const g = make({ keepAwake: true })
    expect(holdsScreen(g.library, NOW)).toBe(false)
    g.run({ kind: 'add', exercise: bench })
    expect(holdsScreen(g.library, NOW + 29 * MINUTE)).toBe(true)
    expect(holdsScreen(g.library, NOW + 31 * MINUTE)).toBe(false)
    g.advance(20 * MINUTE)
    g.log()
    expect(holdsScreen(g.library, NOW + 45 * MINUTE)).toBe(true)
    expect(holdsScreen({ ...g.library, settings: { ...g.library.settings, keepAwake: false } }, NOW)).toBe(false)
  })
})

describe('writing alerts to the phone', () => {
  beforeEach(() => void vi.useFakeTimers({ now: NOW }))
  afterEach(() => void vi.useRealTimers())

  function phone() {
    const waiting: { current: NotificationPlan[], writes: number, fail: boolean, slow: number } = { current: [], writes: 0, fail: false, slow: 0 }
    const alerts = createAlerts({
      now: () => Date.now(),
      schedule: async (plans) => {
        waiting.writes++
        if (waiting.slow)
          await new Promise(resolve => setTimeout(resolve, waiting.slow))
        if (waiting.fail)
          throw new Error('plugin')
        waiting.current = plans
      },
    })
    return { waiting, alerts }
  }
  function resting() {
    const g = make()
    g.run({ kind: 'add', exercise: bench })
    g.log()
    return g
  }

  it('sets the alert as soon as rest starts, and writes nothing when nothing changed', async () => {
    const { waiting, alerts } = phone()
    const g = resting()
    alerts.update(g.library, true)
    alerts.update(g.library, true)
    await vi.advanceTimersByTimeAsync(0)
    expect(waiting).toMatchObject({ writes: 1, current: [{ at: NOW + 90_000 }] })
  })

  it('takes it back just before it is due when Gym is on screen, and leaves it when the phone is locked', async () => {
    const onScreen = phone()
    const g = resting()
    onScreen.alerts.update(g.library, true)
    await vi.advanceTimersByTimeAsync(88_000)
    expect(onScreen.waiting.current).toHaveLength(1)
    await vi.advanceTimersByTimeAsync(1000)
    expect(onScreen.waiting.current).toEqual([])

    vi.setSystemTime(NOW)
    const locked = phone()
    locked.alerts.update(g.library, true)
    locked.alerts.update(g.library, false)
    await vi.advanceTimersByTimeAsync(120_000)
    expect(locked.waiting.current).toHaveLength(1)
  })

  it('ends on the latest rest when changes overtake a slow phone', async () => {
    const { waiting, alerts } = phone()
    waiting.slow = 50
    const g = resting()
    alerts.update(g.library, true)
    for (let i = 0; i < 4; i++)
      alerts.update(g.run({ kind: 'rest-adjust', seconds: 15 }), true)
    await vi.advanceTimersByTimeAsync(500)
    expect(waiting).toMatchObject({ writes: 2, current: [{ at: NOW + 150_000 }] })
  })

  it('tries again after a failure', async () => {
    const { waiting, alerts } = phone()
    waiting.fail = true
    const g = resting()
    alerts.update(g.library, true)
    await vi.advanceTimersByTimeAsync(0)
    waiting.fail = false
    alerts.update(g.library, true)
    await vi.advanceTimersByTimeAsync(0)
    expect(waiting.current).toHaveLength(1)
  })
})
