import type { Plan, RaceId } from '@ld/skirting-board-gp-core'
import type { RaceRunOptions } from '@/lib/game/race-run'
import { buildRoute, DEFAULT_CAREER as CAREER, CIRCUITS, raceOutcome, rankPlans, TRACK } from '@ld/skirting-board-gp-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RaceRun } from '@/lib/game/race-run'
import { RaceGrid } from '@/lib/race/grid'

const PLAN: Plan = { setup: 'speed', option: null }
const LEVEL = 78

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

/** A race on the test's own clock, already under way. */
function started(options: Partial<RaceRunOptions> = {}) {
  const finished: number[] = []
  const lights: number[] = []
  const run = new RaceRun({ career: CAREER, race: 'bedroom-1', plan: PLAN, level: LEVEL, clock: () => vi.getMockedSystemTime()!.getTime(), onFinish: taps => finished.push(taps), onLight: light => lights.push(light), ...options })
  run.resume()
  return { run, finished, lights }
}
const pass = (ms: number) => vi.advanceTimersByTime(ms)

describe('a race as it is watched', () => {
  it('lights three lights, then goes, and taps count only once it has', () => {
    const { run, lights } = started()
    expect(run.getView()).toMatchObject({ phase: 'lights', lap: 1 })
    pass(1700)
    expect(run.getView().lights).toBe(3)
    expect(run.push()).toBe(false)
    pass(700)
    expect(run.getView().phase).toBe('racing')
    expect(lights).toEqual([1, 2, 3, 4])
    expect(run.push()).toBe(true)
  })

  it('finishes when the rules say, once, with the taps that counted', () => {
    const { run, finished } = started()
    pass(2300)
    for (let taps = 0; taps < 60; taps++)
      run.push()
    pass(200)
    expect(run.getView().push).toBe(1)
    pass(run.run.ms + 2000)
    expect(finished).toEqual([CAREER.push.taps])
    pass(60_000)
    expect(finished).toHaveLength(1)
  })

  it('stands still while the app is away, and carries on where it was', () => {
    const { run, finished } = started()
    pass(6000)
    const [before] = run.cars(Date.now())
    run.pause()
    pass(600_000)
    expect(run.cars(Date.now())[0]).toEqual(before)
    expect(finished).toEqual([])
    run.resume()
    pass(1000)
    expect(run.cars(Date.now())[0]!.laps).toBeGreaterThan(before!.laps)
  })

  it('skips to the same result the whole race would have given, and leaving gives none', () => {
    const { run, finished } = started()
    pass(5000)
    run.push()
    run.skip()
    expect(finished).toEqual([1])
    const left = started()
    left.run.leave()
    pass(60_000)
    expect(left.finished).toEqual([])
  })

  it('keeps a result won before leaving, or before the app goes away: past the flag the race is run', () => {
    for (const walkAway of ['leave', 'pause'] as const) {
      const { run, finished } = started()
      pass(2250)
      pass(run.run.ms - 100)
      expect(finished).toEqual([])
      pass(200)
      run[walkAway]()
      expect(finished, walkAway).toEqual([0])
      pass(60_000)
      expect(finished).toHaveLength(1)
    }
  })

  it('shows the places at the flag that the result will give, for every race and its best and worst plan', () => {
    for (const race of CAREER.races) {
      const ranked = rankPlans(CAREER, race)
      for (const { plan } of [ranked[0]!, ranked.at(-1)!]) {
        const { run, finished } = started({ race: race.id, plan, level: race.level })
        pass(2250)
        for (let taps = 0; taps < 7; taps++)
          run.push()
        while (finished.length === 0)
          pass(500)
        const outcome = raceOutcome(CAREER, race.id, plan, race.level, finished[0]!)
        expect(run.getView().places[0], `${race.id} ${plan.setup}`).toBe(outcome.place)
      }
    }
  })
})

describe('the cars on the grid', () => {
  /** Plays a race through at 60 frames a second and hands each frame to `check`. */
  function watch(id: RaceId, check: (poses: ReturnType<RaceGrid['place']>, cars: { laps: number, other: boolean }[]) => void) {
    const race = CAREER.races.find(each => each.id === id)!
    const { plan } = rankPlans(CAREER, race)[1]!
    const { run, finished } = started({ race: id, plan, level: race.level })
    const circuit = CIRCUITS[race.layout]
    const route = buildRoute(circuit.route)
    const other = circuit.other ? buildRoute(circuit.other) : route
    const grid = new RaceGrid(TRACK, 4)
    while (finished.length === 0) {
      pass(16)
      const cars = run.cars(Date.now())
      check(grid.place(cars.map(car => ({ route: car.other ? other : route, laps: car.laps })), race.laps, 16), cars)
    }
  }

  it('never jump, and never drive backwards', () => {
    for (const id of ['landing-1', 'hall-1', 'garden-2', 'cup-2'] as RaceId[]) {
      let last: number[] | null = null
      watch(id, (poses) => {
        const now = poses.map(pose => pose.travelled)
        last?.forEach((before, index) => {
          const step = now[index]! - before
          expect(step, id).toBeGreaterThan(-0.012)
          expect(step, id).toBeLessThan(0.12)
        })
        last = now
      })
    }
  })

  it('hardly ever touch before the last lap', () => {
    let frames = 0
    let touching = 0
    watch('hall-2', (poses, cars) => {
      if (cars[0]!.laps > 4)
        return
      frames++
      const touch = poses.some((a, index) => poses.slice(index + 1).some(b => Math.hypot(a.x - b.x, a.z - b.z) < TRACK.car.width * 0.9))
      if (touch)
        touching++
    })
    expect(frames).toBeGreaterThan(300)
    expect(touching / frames).toBeLessThan(0.05)
  })
})
