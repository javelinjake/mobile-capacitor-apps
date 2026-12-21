import type { ChallengeDefinition, TickSample } from '../src'
import { describe, expect, it } from 'vitest'
import { applyReset, endRun, getChallenge, initialRun, isEligible, isWheelspin, PHYSICS_V1, planReset, startRun, stepRun } from '../src'

const RATE = 60
function sample(tick: number, over: Partial<TickSample> & { x?: number, z?: number } = {}): TickSample {
  return {
    tick,
    position: [over.x ?? 0, 0, over.z ?? 0],
    forwardSpeed: 0,
    speed: 0,
    brake: 0,
    throttle: 0,
    lateralSpeed: 0,
    hitSolid: false,
    groundedWheels: 4,
    wheelCount: 4,
    upsideDown: false,
    wheelspin: false,
    ...over,
  }
}
const play = (definition: ChallengeDefinition, samples: TickSample[]) => samples.reduce((run, s) => stepRun(run, s, definition, RATE), startRun(initialRun(), 0))

describe('braking test (AC19)', () => {
  const def = getChallenge('kitchen_braking')!
  const gate = def.checkpoints[0]!
  const approach = (speed: number, tick0 = 1) => [sample(tick0, { x: 6, z: gate.centre[2] - 0.2, forwardSpeed: speed, speed }), sample(tick0 + 1, { x: 6, z: gate.centre[2] + 0.1, forwardSpeed: speed, speed })]
  const stop = (tick0: number, brake = 1) => {
    const out: TickSample[] = []
    let z = gate.centre[2] + 0.1
    for (let i = 0; i < 90; i++) {
      const speed = Math.max(0, 4 - i * 0.2)
      z += speed / RATE
      out.push(sample(tick0 + i, { x: 6, z, forwardSpeed: speed, speed, brake }))
    }
    return out
  }

  it('measures from the first brake press to a stable stop, in a comparable run', () => {
    const run = play(def, [...approach(4), ...stop(3)])
    expect(run.status).toBe('finished')
    expect(run.metrics.stoppingDistance).toBeGreaterThan(0.1)
    expect(isEligible(run)).toBe(true)
  })

  it('keeps the attempt but not the record when the entry speed is outside the tolerance', () => {
    const run = play(def, [...approach(2), ...stop(3)])
    expect(run.status).toBe('finished')
    expect(run.practiceReasons).toContain('entry-speed')
    expect(isEligible(run)).toBe(false)
  })

  it('a wall touch, leaving the lane or a reset makes the result practice only', () => {
    const wall = play(def, [...approach(4), ...stop(3).map((s, i) => (i === 4 ? { ...s, hitSolid: true } : s))])
    expect(wall.practiceReasons).toContain('wall')
    const lane = play(def, [...approach(4), ...stop(3).map((s, i) => (i === 4 ? { ...s, position: [8, 0, s.position[2]] as [number, number, number] } : s))])
    expect(lane.practiceReasons).toContain('lane')
    const reset = [...approach(4), ...stop(3)].reduce((r, s, i) => stepRun(i === 5 ? applyReset(r) : r, s, def, RATE), startRun(initialRun(), 0))
    expect(reset.practiceReasons).toContain('reset')
    expect(isEligible(reset)).toBe(false)
  })

  it('rolling past the end of the box is an honest ended run with no distance', () => {
    const run = play(def, [...approach(4), sample(3, { x: 6, z: 17, forwardSpeed: 4, speed: 4 })])
    expect(run.status).toBe('ended')
    expect(run.metrics.stoppingDistance).toBeUndefined()
  })
})

describe('drift scoring (AC19)', () => {
  const def = getChallenge('kitchen_drift')!
  const p = def.params
  const onArc = (i: number, n: number, over: Partial<TickSample> = {}) => {
    const angle = 0.1 + (1.2 * i) / n
    return sample(i + 1, { x: p.centreX! - Math.cos(angle) * 6, z: p.centreZ! + Math.sin(angle) * 6, forwardSpeed: 4, speed: 4, lateralSpeed: 4 * Math.tan(0.3), ...over })
  }
  const score = (over: Partial<TickSample>) => play(def, Array.from({ length: 100 }, (_, i) => onArc(i, 100, over))).scratch.score ?? 0

  it('scores a controlled slide', () => {
    expect(score({})).toBeGreaterThan(50)
  })

  it('scores nothing for driving straight, an uncontrolled spin, stationary wheelspin or wall contact', () => {
    expect(score({ lateralSpeed: 0 })).toBe(0)
    expect(score({ lateralSpeed: 4 * Math.tan(1.3) })).toBe(0)
    expect(score({ forwardSpeed: 0.2, speed: 0.2, wheelspin: true })).toBe(0)
    expect(score({ hitSolid: true })).toBe(0)
    expect(score({ forwardSpeed: -3 })).toBe(0)
  })

  it('a slide too short to count scores nothing', () => {
    const samples = Array.from({ length: 100 }, (_, i) => onArc(i, 100, i < 12 ? {} : { lateralSpeed: 0 }))
    expect(play(def, samples).scratch.score ?? 0).toBe(0)
  })
})

describe('coast, acceleration, jump and climb', () => {
  it('coast flags braking after the motor cuts and records the exit speed', () => {
    const def = getChallenge('kitchen_coast')!
    const cut = def.checkpoints[0]!
    const run = play(def, [
      sample(1, { x: 12, z: cut.centre[2] - 0.2, forwardSpeed: 4, speed: 4 }),
      sample(2, { x: 12, z: cut.centre[2] + 0.1, forwardSpeed: 4, speed: 4 }),
      sample(3, { x: 12, z: 2, forwardSpeed: 3, speed: 3, brake: 0.8 }),
      sample(4, { x: 12, z: def.finish!.centre[2] - 0.1, forwardSpeed: 2.5, speed: 2.5 }),
      sample(5, { x: 12, z: def.finish!.centre[2] + 0.1, forwardSpeed: 2.4, speed: 2.4 }),
    ])
    expect(run.status).toBe('finished')
    expect(run.metrics.exitSpeed).toBeCloseTo(2.4)
    expect(run.practiceReasons).toContain('brake-in-test')
  })

  it('acceleration needs the speed held, so a one-tick spike does not count', () => {
    const def = getChallenge('kitchen_acceleration')!
    const spike = play(def, [sample(10, { forwardSpeed: 3.5 }), sample(11, { forwardSpeed: 1 })])
    expect(spike.status).toBe('running')
    const held = play(def, Array.from({ length: 30 }, (_, i) => sample(i + 1, { forwardSpeed: i < 10 ? i * 0.3 : 3.2 })))
    expect(held.status).toBe('finished')
    expect(held.metrics.accelerationTime).toBeCloseTo(10 / RATE - 0 + 0, 0)
  })

  it('a jump only counts after landing and a second of staying on the wheels; a flip gives no distance', () => {
    const def = getChallenge('garden_jump')!
    const launch = def.checkpoints[0]!
    const fly = (extra: (i: number) => Partial<TickSample>) => play(def, [
      sample(1, { z: launch.centre[2] - 0.2 }),
      sample(2, { z: launch.centre[2] + 0.1, y: 0 } as never),
      ...Array.from({ length: 200 }, (_, i) => sample(3 + i, { z: -0.9 + i * 0.02, ...extra(i) })),
    ])
    const good = fly(i => ({ groundedWheels: i >= 5 && i < 12 ? 0 : 4 }))
    expect(good.status).toBe('finished')
    expect(good.metrics.jumpDistance).toBeGreaterThan(0.2)
    const flipped = fly(i => ({ groundedWheels: i >= 5 && i < 12 ? 0 : 4, upsideDown: i >= 12 }))
    expect(flipped.status).toBe('ended')
    expect(flipped.metrics.jumpDistance).toBeUndefined()
  })

  it('mud and climb progress cannot run ahead of the gates that were not crossed', () => {
    const def = getChallenge('garden_climb')!
    // One gate is crossed in that jump; the next is at z = 3, so progress stops there however far the car got.
    const run = play(def, [sample(1, { x: 9, z: -12 }), sample(2, { x: 9, z: 8 })])
    expect(run.status).toBe('running')
    expect(run.metrics.progress ?? 0).toBeLessThanOrEqual((3 + 12) / 23 + 1e-9)
    const lateral = play(def, [sample(1, { x: 9, z: 0 }), sample(2, { x: 9, z: 12 })])
    expect(lateral.status).toBe('running')
  })
})

describe('reset', () => {
  it('free drive resets to the start whenever asked, and has no run to mark as practice', () => {
    const def = getChallenge('free_kitchen')!
    const plan = planReset(def, initialRun())
    expect(plan).not.toBeNull()
    expect(plan!.point).toEqual(def.start)
    expect(plan!.run).toEqual(initialRun())
    expect(plan!.scored).toBe(false)
  })

  it('a scored challenge resets only while the run is on: not in the countdown and not after the end', () => {
    const def = getChallenge('kitchen_sprint')!
    expect(planReset(def, initialRun())).toBeNull()
    const running = startRun(initialRun(), 0)
    const plan = planReset(def, running)
    expect(plan?.scored).toBe(true)
    expect(plan?.run.resets).toBe(1)
    expect(plan?.run.practiceReasons).toContain('reset')
    expect(plan?.point).toEqual(def.start)
    expect(planReset(def, endRun(running, 10, 'fell'))).toBeNull()
  })
})

describe('rule numbers live in the versioned config', () => {
  const withParams = (id: string, params: Record<string, number>) => {
    const def = getChallenge(id)!
    return { ...def, params: { ...def.params, ...params } }
  }

  it('kept the values they had in code, so results stay comparable without a version bump', () => {
    expect(getChallenge('kitchen_braking')!.params.reverseSpeed).toBe(0.2)
    expect(getChallenge('kitchen_drift')!.params).toMatchObject({ zoneOverrun: 0.05, backslide: 0.001, finishShort: 0.02 })
    expect(getChallenge('kitchen_coast')!.params.brakeThreshold).toBe(0.1)
    expect(getChallenge('garden_jump')!.params).toMatchObject({ takeoffTicks: 3, landingTicks: 3 })
    expect(CHALLENGE_VERSIONS()).toEqual([1, 1, 1, 1, 1, 1, 1, 1, 1, 1])
    expect(PHYSICS_V1.version).toBe(2)
    // The simulation's numbers that used to be written in the app's code.
    expect(PHYSICS_V1.body).toEqual({ angularDamping: 0.15, friction: 0.35, restitution: 0.05, contactDistance: 0.005, uprightMin: 0.25 })
    expect(PHYSICS_V1.ground).toEqual({ friction: 0.5, restitution: 0 })
    expect(PHYSICS_V1.suspension).toMatchObject({ droopRate: 6, bumpStiffness: 8 })
    expect(PHYSICS_V1.brakes).toMatchObject({ reverseHold: 0.5, pedalRateScale: 1.5, lockThreshold: 0.9 })
    expect(PHYSICS_V1.tyres).toMatchObject({ effectiveMassShare: 0.5, wheelspinSpeed: 0.3 })
    expect(PHYSICS_V1.steering.helpSteerThreshold).toBe(0.05)
  })

  it('the coast test reads its brake threshold from the config', () => {
    const cut = getChallenge('kitchen_coast')!.checkpoints[0]!
    const samples = [
      sample(1, { x: 12, z: cut.centre[2] - 0.2, forwardSpeed: 4, speed: 4 }),
      sample(2, { x: 12, z: cut.centre[2] + 0.1, forwardSpeed: 4, speed: 4 }),
      sample(3, { x: 12, z: 2, forwardSpeed: 3, speed: 3, brake: 0.5 }),
    ]
    expect(play(getChallenge('kitchen_coast')!, samples).practiceReasons).toContain('brake-in-test')
    expect(play(withParams('kitchen_coast', { brakeThreshold: 0.6 }), samples).practiceReasons).not.toContain('brake-in-test')
  })

  it('the braking test reads how fast backwards counts as reversing from the config', () => {
    const def = getChallenge('kitchen_braking')!
    const gate = def.checkpoints[0]!
    const samples = [
      sample(1, { x: 6, z: gate.centre[2] - 0.2, forwardSpeed: 4, speed: 4 }),
      sample(2, { x: 6, z: gate.centre[2] + 0.1, forwardSpeed: 4, speed: 4, brake: 1 }),
      sample(3, { x: 6, z: gate.centre[2] + 0.12, forwardSpeed: -0.3, speed: 0.3, brake: 1 }),
    ]
    expect(play(def, samples).practiceReasons).toContain('reverse')
    expect(play(withParams('kitchen_braking', { reverseSpeed: 0.5 }), samples).practiceReasons).not.toContain('reverse')
  })

  it('the jump reads how many ticks make a take-off from the config', () => {
    const def = getChallenge('garden_jump')!
    const launch = def.checkpoints[0]!
    const samples = [
      sample(1, { z: launch.centre[2] - 0.2 }),
      sample(2, { z: launch.centre[2] + 0.1 }),
      ...Array.from({ length: 200 }, (_, i) => sample(3 + i, { z: -0.9 + i * 0.02, groundedWheels: i >= 5 && i < 12 ? 0 : 4 })),
    ]
    expect(play(def, samples).status).toBe('finished')
    expect(play(withParams('garden_jump', { takeoffTicks: 10 }), samples).status).toBe('running')
  })

  it('wheelspin is sliding wheels below the configured speed', () => {
    expect(isWheelspin(PHYSICS_V1, true, 0.29)).toBe(true)
    expect(isWheelspin(PHYSICS_V1, true, 0.31)).toBe(false)
    expect(isWheelspin(PHYSICS_V1, false, 0)).toBe(false)
  })
})

function CHALLENGE_VERSIONS() {
  return ['kitchen_sprint', 'kitchen_acceleration', 'kitchen_braking', 'kitchen_drift', 'kitchen_coast', 'garden_mud', 'garden_climb', 'garden_jump', 'free_kitchen', 'free_garden'].map(id => getChallenge(id)!.version)
}
