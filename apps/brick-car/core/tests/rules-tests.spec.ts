import type { ChallengeDefinition, TickSample } from '../src'
import { describe, expect, it } from 'vitest'
import { getChallenge, initialRun, startRun, stepRun } from '../src'

const RATE = 60
const still = (tick: number, over: Partial<TickSample> = {}): TickSample => ({ tick, position: [0, 0, 0], forwardSpeed: 0, speed: 0, brake: 0, throttle: 0, lateralSpeed: 0, hitSolid: false, groundedWheels: 4, wheelCount: 4, upsideDown: false, wheelspin: false, kept: 1, ...over })
/** Runs `at` for every tick until the run is over. */
function play(definition: ChallengeDefinition, at: (tick: number, scratch: Readonly<Record<string, number>>) => Partial<TickSample>, seconds = 60) {
  let run = startRun(initialRun(), 0)
  for (let tick = 1; tick <= seconds * RATE && run.status === 'running'; tick++)
    run = stepRun(run, still(tick, at(tick, run.scratch)), definition, RATE)
  return run
}

describe('races', () => {
  const race = getChallenge('street_derby')!
  const down = (tick: number) => ({ position: [race.start.ground[0], 0.3, race.start.ground[2] + tick * 0.1] as const, forwardSpeed: 6, speed: 6 })

  it('gives the place as one more than the rivals already home', () => {
    const onDerby = (rivalsHome: number) => play({ ...race, checkpoints: [] }, tick => ({ ...down(tick), rivalsHome })).metrics
    expect(onDerby(0)).toMatchObject({ place: 1, kept: 100 })
    expect(onDerby(2).place).toBe(3)
    expect(onDerby(0).time).toBeGreaterThan(1)
  })

  it('is over when time runs out', () => {
    expect(play(race, () => ({}), 100)).toMatchObject({ status: 'ended', endReason: 'time' })
  })
})

describe('the long roll', () => {
  const def = getChallenge('lounge_roll')!
  const foot = def.checkpoints[0]!.centre

  it('measures from the foot of the board to the furthest it got, once it has stopped', () => {
    const run = play(def, (tick) => {
      const z = Math.min(foot[2] - 5 + tick * 0.1, foot[2] + 22)
      return { position: [foot[0], 0, z], speed: z < foot[2] + 22 ? 6 : 0 }
    })
    expect(run.status).toBe('finished')
    expect(run.metrics.rollDistance).toBeCloseTo(22, 5)
  })

  it('gives up on a car that never leaves the board', () => {
    expect(play(def, () => ({ position: def.start.ground })).endReason).toBe('time')
  })
})

describe('the big jumps', () => {
  const def = getChallenge('street_ski')!
  const [x, lipY, lipZ] = def.checkpoints[0]!.centre
  const fly = (length: number, over: (landed: boolean) => Partial<TickSample>) => (tick: number): Partial<TickSample> => {
    const z = Math.min(lipZ - 1 + tick * 0.1, lipZ + length)
    const landed = z >= lipZ + length
    return { position: [x, landed ? 0.3 : lipY, z], speed: landed ? 0 : 6, groundedWheels: landed || z < lipZ ? 4 : 0, ...over(landed) }
  }

  it('scores ten points a metre when the whole car lands on its wheels', () => {
    const run = play(def, fly(5, () => ({})))
    expect(run.status).toBe('finished')
    expect(run.metrics.jumpDistance).toBeCloseTo(5, 0)
    expect(run.metrics.jumpPoints).toBe(Math.round(run.metrics.jumpDistance! * 10))
  })

  it('takes points off for every piece left behind', () => {
    const run = play(def, fly(5, landed => ({ kept: landed ? 0.5 : 1 })))
    expect(run.metrics.jumpPoints).toBe(Math.round(run.metrics.jumpDistance! * 5))
    expect(run.metrics.kept).toBe(50)
  })

  it('is a crash when it ends up on its roof', () => {
    const run = play(def, fly(5, landed => ({ upsideDown: landed, groundedWheels: 0, scraping: landed })))
    expect(run).toMatchObject({ status: 'ended', endReason: 'crashed' })
  })
})

describe('the crash lab', () => {
  const def = getChallenge('garage_crash')!
  const p = def.params

  it('goes up a step each time the whole car survives, and remembers the last one it did', () => {
    const levels: number[] = []
    const run = play(def, (_, scratch) => {
      if (scratch.level !== undefined && scratch.level !== levels.at(-1))
        levels.push(scratch.level)
      return { kept: (scratch.level ?? 0) >= 5 ? 0.8 : 1 }
    })
    // The last is the big finish, which changes nothing about the score.
    expect(levels).toEqual([2, 3, 4, 5, p.finale])
    expect(run).toMatchObject({ status: 'finished', metrics: { survivedSpeed: 4, kept: 80 } })
  })

  it('says how much was left when the car broke, not after the big finish', () => {
    const run = play(def, (_, scratch) => ({ kept: scratch.finale ? 0.2 : (scratch.level ?? 0) >= 3 ? 0.9 : 1 }))
    expect(run.metrics).toMatchObject({ survivedSpeed: 2, kept: 90 })
  })

  it('scores nothing for a car that breaks on the first go', () => {
    expect(play(def, () => ({ kept: 0.9 })).metrics.survivedSpeed).toBe(0)
  })

  it('stops at the top for a car that never breaks', () => {
    expect(play(def, () => ({}), 200).metrics.survivedSpeed).toBe(p.last)
  })
})

describe('the tower smash', () => {
  const def = getChallenge('garage_smash')!

  it('counts what is down when time runs out, and never goes backwards', () => {
    const run = play(def, tick => ({ toppled: tick < 100 ? 12 : 9 }))
    expect(run.metrics.smashed).toBe(12)
    expect(run.endTick! / RATE).toBeCloseTo(def.params.timeLimit!, 0)
  })

  it('stops as soon as every brick is down', () => {
    const run = play(def, tick => ({ toppled: tick > 60 ? def.params.bricks! : 0 }))
    expect(run.metrics.smashed).toBe(def.params.bricks)
    expect(run.endTick).toBeLessThan(70)
  })
})
