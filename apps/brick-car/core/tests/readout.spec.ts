import type { RunState } from '../src'
import { describe, expect, it } from 'vitest'
import { ENVIRONMENT_DEFINITIONS, getChallenge, initialRun, ordinal, runReadout, sightLine, startRun } from '../src'

const at = (over: Partial<RunState> = {}): RunState => ({ ...startRun(initialRun(), 0), ...over })
const whole = { place: 1, kept: 1, time: 0 }

describe('what the driving screen says', () => {
  it('a race: the place, and the lap by the gates passed', () => {
    const race = getChallenge('lounge_race')!
    expect(runReadout(race, at(), { ...whole, place: 3 })).toEqual(['3rd of 4', 'Lap 1 of 2'])
    expect(runReadout(race, at({ nextCheckpoint: 6 }), whole)).toEqual(['1st of 4', 'Lap 2 of 2'])
    expect(runReadout(race, at({ nextCheckpoint: race.checkpoints.length + 1 }), whole)[1]).toBe('Lap 2 of 2')
    expect(ordinal(2)).toBe('2nd')
  })

  it('the crash lab: which go it is, and how hard', () => {
    expect(runReadout(getChallenge('garage_crash')!, at({ scratch: { attempt: 3, level: 4 } }), whole)).toEqual(['Throw 3: 4 m/s'])
    expect(runReadout(getChallenge('garage_drop')!, at(), whole)).toEqual(['Drop 1: 0.5 m'])
  })

  it('the tower smash counts down', () => {
    const smash = getChallenge('garage_smash')!
    expect(runReadout(smash, at({ scratch: { smashed: 12 } }), { ...whole, time: 10.4 })).toEqual([`12 of ${smash.params.bricks} bricks`, '15 s left'])
  })

  it('says how much of the car is left once some of it is not', () => {
    expect(runReadout(getChallenge('free_garden')!, at(), { ...whole, kept: 0.834 })).toEqual(['83% of your car left'])
    expect(runReadout(getChallenge('free_garden')!, at(), whole)).toEqual([])
  })
})

describe('where a camera can stand', () => {
  const wall = { boxes: [{ id: 'wall', centre: [0, 1, 5] as const, half: [2, 1, 0.5] as const, surface: 'plank' as const }] }

  it('stops short of a wall, and sees past the end or over the top of it', () => {
    expect(sightLine(wall, [0, 1, 0], [0, 1, 10])).toBeCloseTo(0.45 - 0.015, 5)
    expect(sightLine(wall, [3, 1, 0], [3, 1, 10])).toBe(1)
    expect(sightLine(wall, [0, 3, 0], [0, 3, 10])).toBe(1)
    expect(sightLine(wall, [0, 1, 0], [0, 1, 4])).toBe(1)
  })

  it('turns with the wall', () => {
    const turned = { boxes: [{ ...wall.boxes[0]!, rotation: [0, Math.SQRT1_2, 0, Math.SQRT1_2] as const }] }
    expect(sightLine(turned, [1, 1, 0], [1, 1, 10])).toBe(1)
    expect(sightLine(turned, [0, 1, 0], [0, 1, 10])).toBeLessThan(0.32)
  })

  it('cannot see through the walls of a real room', () => {
    expect(sightLine(ENVIRONMENT_DEFINITIONS.garage, [0, 1, 0], [0, 1, 400])).toBeLessThan(0.5)
  })
})
