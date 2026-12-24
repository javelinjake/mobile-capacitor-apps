import type { Day } from '../src/days/types'
import { describe, expect, it } from 'vitest'
import { DAYS, findDay } from '../src/days'
import { timeAt } from '../src/days/clock'
import { demandAt } from '../src/grid/demand'
import { problemsWith, simulateDay } from '../src/players'
import { mostItCanMake } from './test-helpers'

/** Enough goes to tell a good day from a bad one. The simulator script plays a thousand. */
const RUNS = 80

describe('the twelve days', () => {
  // The spec's four rules: doing nothing fails, reacting is a coin toss, planning wins, and too early costs a light.
  it.each(DAYS.map(day => [day.name, day] as const))('%s passes the four balance rules', (_, day) => {
    expect(problemsWith(simulateDay(day, RUNS))).toEqual([])
  })

  it('has twelve, each with its own id and picture', () => {
    expect(DAYS).toHaveLength(12)
    expect(new Set(DAYS.map(day => day.id)).size).toBe(12)
    expect(new Set(DAYS.map(day => day.picture)).size).toBe(12)
  })

  it('gives the first three away, ending on Cup final', () => {
    expect(DAYS.filter(day => day.isFree).map(day => day.id)).toEqual(['tuesday', 'soap-night', 'cup-final'])
  })

  // Each control is taught by the day it first turns up on.
  it('brings the controls in one at a time', () => {
    expect(DAYS.slice(0, 3).map(day => day.controls)).toEqual([['gas'], ['gas', 'hydro'], ['gas', 'hydro', 'imports']])
  })

  // Every surge has to have peaked, with time left to pick up the pieces, before the day is over.
  it('leaves room after every surge', () => {
    for (const day of DAYS) {
      for (const surge of day.surges)
        expect(surge.at + surge.rise, `${day.name}, ${surge.name}`).toBeLessThanOrEqual(day.seconds - 10)
    }
  })

  // A day nobody could keep up with is not hard, it is broken. Hydro is left out, so there is always some to spare.
  it('never asks for more than the country can make', () => {
    for (const day of DAYS) {
      for (let second = 0; second <= day.seconds; second++)
        expect(demandAt(day, second), `${day.name} at ${second}`).toBeLessThan(mostItCanMake(day, second))
    }
  })
})

describe('the clock', () => {
  const clock = (id: string): Day['clock'] => findDay(id)!.clock

  it('says when things happen, the way a kitchen clock would', () => {
    expect(timeAt(clock('cup-final'), 0)).toBe('7:00')
    expect(timeAt(clock('cup-final'), 45)).toBe('7:45')
    expect(timeAt(clock('cup-final'), 45.9)).toBe('7:45')
  })

  it('reaches midnight on New Year’s Eve just as the surge starts', () => {
    const day = findDay('new-years-eve')!
    expect(timeAt(day.clock, 59)).toBe('11:59')
    expect(timeAt(day.clock, day.surges[0]!.at)).toBe('12:00')
  })

  it('goes round one o’clock twice when the clocks go back, and the surge comes at the same time both times', () => {
    const day = findDay('clocks-go-back')!
    expect(timeAt(day.clock, 59)).toBe('1:59')
    expect(timeAt(day.clock, 60)).toBe('1:00')
    expect(day.surges.map(surge => timeAt(day.clock, surge.at))).toEqual(['1:30', '1:30'])
  })
})
