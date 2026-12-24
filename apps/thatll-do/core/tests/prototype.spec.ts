import type { Field, Flock } from '../src'
import type { FieldLayout } from '../src/flock/field'
import type { FlockMix } from '../src/flock/flock'
import { createRng } from '@ld/utils/random/rng'
import { describe, expect, it } from 'vitest'
import { countHome, makeField, makeFlock, STEP, stepFlock } from '../src'
import { prototype } from './test-helpers'

const LOTS = [{ x: 0.5, y: 0.62 }, { x: 0.22, y: 0.5 }, { x: 0.8, y: 0.72 }, { x: 0.24, y: 0.86 }]

/**
 * The prototype's five fields, as they were drawn on the canvas. Two things it did are put right here, and each makes a
 * field differ from the step it first matters (`sameFor`, and `digits` where it is nearly the same to begin with): it let sheep stand inside a bush, and with a big flock it let
 * some that were home be shoved back out of the gate. Without those two fixes all five match for the whole run.
 */
const FIVE: Record<string, { layout?: FieldLayout, mix: FlockMix, sameFor?: number, digits?: number }> = {
  'Home Field': { mix: {} },
  'Three Corners': { mix: { lots: LOTS.slice(0, 3) } },
  'Lambing': { mix: { lambs: 18, lots: LOTS.slice(0, 3) }, layout: { bushes: [{ x: 0.3, y: 0.52, r: 26 }, { x: 0.72, y: 0.6, r: 30 }] }, sameFor: 60, digits: 2 },
  'Two Rams': { mix: { lambs: 14, rams: 2, lots: LOTS } },
  'The Big Gather': { mix: { lambs: 24, rams: 2 }, sameFor: 300 },
}

/** The run the numbers in the fixture were taken from. */
function runTheDog(flock: Flock, field: Field, step: number) {
  const t = step / 60
  const across = t % 8 < 4 ? 0.7 : -0.7
  const up = t % 6 < 4 ? -0.6 : 0.8
  const { dog } = flock
  stepFlock(flock, field, { x: dog.x + across * 36 * field.reach, y: dog.y + up * 36 * field.reach }, STEP)
}

describe('the flock, ported from the tested prototype', () => {
  for (const { name, count, seed, marks } of prototype()) {
    it(`moves exactly as it did in ${name}`, () => {
      const { layout, mix, sameFor = Infinity, digits = 6 } = FIVE[name]
      const field = makeField(count, layout)
      const flock = makeFlock(count, field, createRng(seed).next, mix)

      let step = 0
      for (const mark of marks.filter(({ step: at }) => at <= sameFor)) {
        while (step < mark.step)
          runTheDog(flock, field, ++step)
        expect(countHome(flock)).toBe(mark.home)
        expect(flock.dog.x).toBeCloseTo(mark.dog[0], digits)
        expect(flock.dog.y).toBeCloseTo(mark.dog[1], digits)
        for (const [i, x, y] of mark.sheep) {
          expect(flock.x[i]).toBeCloseTo(x, digits)
          expect(flock.y[i]).toBeCloseTo(y, digits)
        }
      }
    })
  }
})
