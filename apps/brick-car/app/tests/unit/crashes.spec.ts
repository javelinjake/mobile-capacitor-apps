// @vitest-environment node
import type { CarDocument } from '@ld/brick-car-core'
import type { WorldFrame } from '@/lib/sim/drive-world'
import { applyCommand, createStarter, FILM, getChallenge, getDefinition, STARTERS, vehicleAssembly } from '@ld/brick-car-core'
import { describe, expect, it } from 'vitest'
import { MomentKeeper } from '@/lib/engine/moments'
import { execute, policyFor } from './harness'

const seeded = () => 0.5
const crash = getChallenge('garage_crash')!
const drop = getChallenge('garage_drop')!
const test = (car: CarDocument, definition = crash) => execute(car, definition, policyFor(definition), 90)

describe('the crash lab', () => {
  it('goes up until a piece falls off, says what the car survived, and ends with a big one', async () => {
    const { run, breaks } = await test(createStarter('racer', 0, seeded))
    expect(run.status).toBe('finished')
    expect(run.metrics.survivedSpeed!).toBeGreaterThanOrEqual(crash.params.first!)
    expect(run.metrics.survivedSpeed!).toBeLessThan(crash.params.last!)
    // The last throw comes after the score is settled, and takes the car properly to pieces.
    const first = breaks[0]!.t
    const finale = breaks.filter(({ t }) => t > first + crash.params.watchSeconds!).reduce((sum, { lost }) => sum + lost, 0)
    expect(finale).toBeGreaterThanOrEqual(6)
  }, 60000)

  it('drops a car from higher and higher', async () => {
    const { run } = await test(createStarter('racer', 0, seeded), drop)
    expect(run.status).toBe('finished')
    expect(run.metrics.survivedHeight!).toBeGreaterThanOrEqual(drop.params.first!)
  }, 60000)

  it.each(STARTERS.map(({ id }) => id))('gives the %s a score in both tests, however many bits it ends up in', async (id) => {
    const results = await Promise.all([test(createStarter(id, 0, seeded)), test(createStarter(id, 0, seeded), drop)])
    expect(results.map(({ run }) => run.status)).toEqual(['finished', 'finished'])
  }, 60000)

  it('is a fair test: the same car always scores the same', async () => {
    const [one, two] = await Promise.all([test(createStarter('buggy', 0, seeded)), test(createStarter('buggy', 0, seeded))])
    expect(one.run.metrics).toEqual(two.run.metrics)
  }, 60000)

  it('rewards building well: a tall stack on one stud comes off long before the car it stands on breaks', async () => {
    const car = createStarter('racer', 0, seeded)
    let stacked: CarDocument = car
    // Up from the racer's shoulder, one stud wide.
    for (let level = 0; level < 5; level++) {
      const next = applyCommand(stacked, { type: 'place', defId: 'brick_1x1', pos: [1, 8 + level * 3, 2], yaw: 0, colour: 'red' }, { random: seeded })
      expect(next.ok).toBe(true)
      if (next.ok)
        stacked = next.car
    }
    // On the car, not floating beside it.
    expect(vehicleAssembly(stacked, getDefinition)!.instanceIds).toHaveLength(stacked.instances.length)
    const [plain, tall] = await Promise.all([test(car), test(stacked)])
    expect(tall.run.metrics.survivedSpeed!).toBeLessThan(plain.run.metrics.survivedSpeed! - 1)
  }, 60000)
})

describe('remembering the best crash of a run', () => {
  const frame = (id: number): WorldFrame => ({ cars: [], loose: [{ position: [id, 0, 0], rotation: [0, 0, 0, 1] }] })
  const happened = (at: number, strength: number, kind: 'crash' | 'jump' = 'crash') => ({ kind, at, point: [0, 0, 0] as const, heading: [0, 0, 1] as const, takeoff: null, strength })
  const play = (keeper: MomentKeeper, from: number, to: number) => {
    for (let time = from; time < to; time += 0.05)
      keeper.push(time, frame(time))
  }

  it('keeps what led up to it and the second after, and nothing else', () => {
    const keeper = new MomentKeeper()
    play(keeper, 0, 10)
    keeper.mark(happened(10, 6) as never)
    play(keeper, 10, 20)
    const { moment, frames } = keeper.best!
    expect(moment.from).toBeCloseTo(10 - FILM.before, 0)
    expect(moment.to).toBeCloseTo(10 + FILM.after, 0)
    expect(frames).toHaveLength(Math.round((moment.to - moment.from) / 0.05) + 1)
  })

  it('a harder crash takes its place, a softer one does not', () => {
    const keeper = new MomentKeeper()
    keeper.mark(happened(0, 6) as never)
    play(keeper, 0, 5)
    keeper.mark(happened(5, 3) as never)
    play(keeper, 5, 10)
    expect(keeper.best!.moment.at).toBe(0)
    keeper.mark(happened(10, 9) as never)
    play(keeper, 10, 15)
    expect(keeper.best!.moment.at).toBe(10)
  })

  it('a run that ends straight after the crash still has its film', () => {
    const keeper = new MomentKeeper()
    play(keeper, 0, 3)
    keeper.mark(happened(3, 6) as never)
    play(keeper, 3, 3.3)
    expect(keeper.best).toBeNull()
    expect(keeper.finish()!.moment.to).toBeCloseTo(3.3, 0)
  })
})
