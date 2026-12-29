// @vitest-environment node
import type { StarterId } from '@ld/brick-car-core'
import { createStarter, ENVIRONMENT_DEFINITIONS, getChallenge, isEligible, SCORED } from '@ld/brick-car-core'
import { describe, expect, it } from 'vitest'
import { DriveWorld } from '@/lib/sim/drive-world'
import { loadRapier } from '@/lib/sim/rapier'
import { execute, policyFor } from './harness'
import { compile } from './helpers'

const seeded = () => 0.5
function drive(id: string, starter: StarterId, seconds: number) {
  const definition = getChallenge(id)!
  return execute(createStarter(starter, 0, seeded), definition, policyFor(definition), seconds)
}

describe('races and long runs can be completed', () => {
  it.each([['lounge_race', 'racer', 120], ['street_race', 'racer', 120], ['street_derby', 'soapbox', 40]] as const)('%s with the %s finishes with a place, and the rivals race too', async (id, starter, seconds) => {
    const { run, rivals } = await drive(id, starter, seconds)
    expect(run.status).toBe('finished')
    expect(isEligible(run)).toBe(true)
    expect(run.metrics.place).toBeGreaterThanOrEqual(1)
    expect(run.metrics.place).toBeLessThanOrEqual(rivals.length + 1)
    // Nobody is parked at the start, and nobody has fallen to bits on the way round.
    for (const rival of rivals)
      expect(rival.gates > 0 || rival.status === 'finished', `${rival.starter} got nowhere`).toBe(true)
  }, 60000)

  it.each([['lounge_roll', 'soapbox', 40], ['street_ski', 'racer', 30], ['street_leap', 'buggy', 30], ['garage_smash', 'monster', 30]] as const)('%s with the %s is measured', async (id, starter, seconds) => {
    const definition = getChallenge(id)!
    const { run } = await drive(id, starter, seconds)
    expect(run.status).toBe('finished')
    expect(run.metrics[definition.primary.metric]!).toBeGreaterThan(0)
  }, 60000)
})

describe('the countdown', () => {
  it.each(SCORED.map(({ id }) => id))('%s: no car moves off, forwards or back, before Go', async (id) => {
    const definition = getChallenge(id)!
    const car = createStarter('racer', 0, seeded)
    const world = new DriveWorld(await loadRapier(), ENVIRONMENT_DEFINITIONS[definition.environmentId], car, compile(car), definition.start, { motor: definition.power === 'powered', steeringHelp: true }, definition)
    const rigs = () => [world.player, ...world.rivals.map(rival => rival.rig)]
    const before = rigs().map(rig => rig.snapshot().position)
    // The player leaning on every pedal makes no difference until Go.
    for (let tick = 0; tick < 170; tick++)
      world.step({ steer: 1, throttle: 1, brake: 1 }, false)
    rigs().forEach((rig, index) => {
      const [x, , z] = rig.snapshot().position
      expect(Math.hypot(x - before[index]![0], z - before[index]![2])).toBeLessThan(0.12)
      expect(rig.isWhole).toBe(true)
    })
    world.dispose()
  }, 20000)

  it.each(['lounge_race', 'street_race'])('%s: a slow car can still cross the line after everyone else has', async (id) => {
    const definition = getChallenge(id)!
    const { run, rivals } = await execute(createStarter('racer', 0, () => 0.5), definition, policyFor(definition, { pace: 4.4 }), 110)
    expect(rivals.every(rival => rival.status === 'finished')).toBe(true)
    expect(run.status).toBe('finished')
    expect(run.metrics.place).toBe(4)
  }, 60000)
})
