import type { Grid } from '../src/grid/types'
import { describe, expect, it } from 'vitest'
import { cupFinal } from '../src/days/cup-final'
import { switchOffWind, updateTowns } from '../src/grid/limits'
import { HYDRO_MOST, RESERVOIR_SIZE, STEPS_A_SECOND } from '../src/grid/numbers'
import { firstWants, startOf } from '../src/grid/start'
import { step } from '../src/grid/step'
import { gustsFrom } from '../src/grid/wind'
import { calmDay, gridWith, handsOff, noGusts, runFor } from './test-helpers'

describe('power and frequency', () => {
  // If a balanced country drifted by even a hair, no other test here could be trusted.
  it('holds at exactly 50 when power made equals power used', () => {
    const after = runFor(60, calmDay({ demand: 18 }), gridWith({ making: 18 }))
    expect(after.hertz).toBe(50)
  })

  // This is the one sum the player learns by feel: how far the needle falls for how much is missing.
  it('settles 0.7 Hz lower for each gigawatt missing', () => {
    const after = runFor(20, calmDay({ demand: 18 }), gridWith({ making: 17 }))
    expect(after.hertz).toBeCloseTo(49.3, 2)
  })

  // Too much power is the same sum the other way up.
  it('settles 0.35 Hz higher for half a gigawatt too much', () => {
    const after = runFor(20, calmDay({ demand: 18 }), gridWith({ making: 18.5 }))
    expect(after.hertz).toBeCloseTo(50.35, 2)
  })
})

describe('gas', () => {
  // The lag is the game: a gigawatt of gas is ten seconds away, so it has to be asked for early.
  it('takes 10 seconds to climb 1 GW', () => {
    const day = calmDay()
    const grid = gridWith({ gas: 5 })
    expect(runFor(5, day, grid, noGusts, { gas: 6 }).gas).toBeCloseTo(5.5, 5)
    expect(runFor(10, day, grid, noGusts, { gas: 6 }).gas).toBeCloseTo(6, 5)
  })

  // A slider pushed to the end must not make gas that the stations do not have.
  it('stays between 1 and 12 GW whatever is asked for', () => {
    expect(runFor(60, calmDay(), gridWith({ gas: 10 }), noGusts, { gas: 99 }).gas).toBe(12)
    expect(runFor(60, calmDay(), gridWith({ gas: 3 }), noGusts, { gas: -5 }).gas).toBe(1)
  })
})

describe('hydro', () => {
  // Easy to miss: somebody will hold the button down and forget about it.
  it('stops when the reservoir is empty, even if it is still held', () => {
    const day = calmDay()
    const stillGoing = runFor(18, day, gridWith(), noGusts, { hydro: true })
    expect(stillGoing.hydro).toBe(HYDRO_MOST)

    const after = runFor(30, day, gridWith(), noGusts, { hydro: true })
    expect(after.hydro).toBe(0)
    expect(after.reservoir).toBe(0)
  })

  // If it filled while it ran, holding the button all day would be the right answer.
  it('refills the reservoir only once it is let go', () => {
    const day = calmDay()
    const held = runFor(30, day, gridWith(), noGusts, { hydro: true })
    expect(runFor(10, day, held, noGusts, { hydro: true }).reservoir).toBe(0)

    const letGo = runFor(10, day, held)
    expect(letGo.reservoir).toBeCloseTo(HYDRO_MOST, 1)
  })

  // The big freeze is this one switch, so it has to work.
  it('never refills a frozen reservoir', () => {
    const day = calmDay({ reservoirRefills: false })
    const after = runFor(60, day, gridWith({ reservoir: 5 }))
    expect(after.reservoir).toBe(5)
  })

  // Rounding must not let the reservoir hold more than it holds.
  it('fills to the brim and no further', () => {
    expect(runFor(60, calmDay(), gridWith({ reservoir: RESERVOIR_SIZE - 1 })).reservoir).toBe(RESERVOIR_SIZE)
  })
})

describe('imports', () => {
  // Six seconds is the length of a surge, so asking at the whistle is already too late.
  it('do nothing for 6 seconds, then arrive', () => {
    const day = calmDay()
    expect(runFor(6, day, gridWith(), noGusts, { imports: 1 }).imports).toBe(0)
    expect(runFor(6.1, day, gridWith(), noGusts, { imports: 1 }).imports).toBeGreaterThan(0)
    expect(runFor(7, day, gridWith(), noGusts, { imports: 1 }).imports).toBe(1)
  })

  // Three quick taps are three separate asks. If a tap restarted the wait, tapping would only make things later.
  it('bring in each ask 6 seconds after it was made', () => {
    const day = calmDay()
    let grid = runFor(2, day, gridWith(), noGusts, { imports: 0.5 })
    grid = runFor(5, day, grid, noGusts, { imports: 1 })
    expect(grid.second).toBe(7)
    expect(grid.imports).toBe(0.5)
    expect(runFor(2, day, grid, noGusts, { imports: 1 }).imports).toBe(1)
  })
})

describe('towns', () => {
  // The line everybody cares about, checked a hundredth either side.
  it('go dark at 48.79 but not at 48.81', () => {
    expect(updateTowns(gridWith({ hertz: 48.79 })).dark).toHaveLength(1)
    expect(updateTowns(gridWith({ hertz: 48.81 })).dark).toHaveLength(0)
  })

  // Otherwise all six would go in under a second, and there would be nothing left to save.
  it('go dark one at a time, 1.5 seconds apart', () => {
    const day = calmDay({ demand: 30 })
    let grid = gridWith({ making: 18 })
    while (grid.dark.length === 0)
      grid = runFor(0.1, day, grid)
    expect(runFor(1.4, day, grid).dark).toHaveLength(1)
    expect(runFor(1.5, day, grid).dark).toHaveLength(2)
  })

  // A blackout is something you recover from. The day carries on and the town comes back.
  it('come back after 15 seconds', () => {
    const day = calmDay()
    const grid = updateTowns(gridWith({ hertz: 48.7 }))
    const balanced: Grid = { ...grid, hertz: 50 }
    expect(runFor(14.9, day, balanced).dark).toHaveLength(1)
    expect(runFor(15, day, balanced).dark).toHaveLength(0)
  })

  // This is what ends a blackout: a dark town uses nothing, so the gap closes by itself.
  it('use 0.6 GW less each while they are dark', () => {
    const dark = [{ town: 4, until: 100 }]
    const after = runFor(20, calmDay({ demand: 18.6 }), gridWith({ making: 18, dark }))
    expect(after.hertz).toBeCloseTo(50, 5)
  })

  // There are only six. A seventh would be a town that does not exist.
  it('stop at six, however bad it gets', () => {
    const after = runFor(14, calmDay({ demand: 40 }), gridWith({ making: 18 }))
    expect(after.dark).toHaveLength(6)
    expect(after.totals.blackouts).toBe(6)
  })
})

describe('too much power', () => {
  // The other way to fail: a wind farm protects itself, and takes a gigawatt with it.
  it('switches a wind farm off for 10 seconds above 50.5', () => {
    expect(switchOffWind(gridWith({ hertz: 50.49 })).windOffUntil).toBe(0)
    const off = switchOffWind(gridWith({ second: 20, hertz: 50.51 }))
    expect(off.windOffUntil).toBe(30)
  })

  // The farm that stopped must really be missing, and then really come back.
  it('loses 1 GW while it is off', () => {
    const day = calmDay({ wind: [[0, 5]] })
    const grid = gridWith({ gas: 3, windOffUntil: 10 })
    expect(runFor(9.9, day, grid).hertz).toBeCloseTo(49.31, 1)
    expect(runFor(30, day, grid).hertz).toBeCloseTo(50, 3)
  })
})

describe('fairness', () => {
  function play(seed: string): Grid {
    const gusts = gustsFrom(seed)
    const start = startOf(cupFinal, gusts)
    return runFor(cupFinal.seconds, cupFinal, start, gusts, firstWants(start))
  }

  // Today's grid is only fair if the same day and the same gusts end the same way on every phone.
  it('gives the same result twice for the same day and gusts', () => {
    expect(play('2026-12-24')).toEqual(play('2026-12-24'))
    expect(play('2026-12-25')).not.toEqual(play('2026-12-24'))
  })

  // Adding a tenth 1,200 times drifts off the second, and then the day would end a step late.
  it('lands exactly on the last second', () => {
    expect(play('any').second).toBe(120)
  })

  // The screens skip redrawing when they are handed the same grid, so a step must never change the old one.
  it('never changes the grid it was given', () => {
    const grid = gridWith({ hertz: 48.7 })
    const before = structuredClone(grid)
    step(calmDay(), grid, handsOff(grid, { imports: 1, hydro: true }), noGusts)
    expect(grid).toEqual(before)
  })

  it('takes ten steps a second', () => {
    expect(STEPS_A_SECOND).toBe(10)
    expect(runFor(1, calmDay(), gridWith()).second).toBe(1)
  })
})
