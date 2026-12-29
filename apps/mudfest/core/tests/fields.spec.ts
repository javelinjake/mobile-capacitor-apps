import { expect, it } from 'vitest'
import { BEST, robotWeekend } from '../scripts/robot'

// The hill's mud runs down on the gate and the meadow has two bridges. Neither may leave anybody behind.
it.each([0, 1, 2] as const)('sends everybody home every night, on field %i', (field) => {
  let nights = 0
  robotWeekend(2, BEST, field, (w) => {
    if (w.phase === 'night') {
      nights++
      expect(w.people.every(person => person.gone)).toBe(true)
    }
    if (w.tick % 300 !== 0)
      return
    const waiting = w.stalls.flatMap(({ line }) => line)
    expect(new Set(waiting).size).toBe(waiting.length)
  })
  expect(nights).toBe(3)
})
