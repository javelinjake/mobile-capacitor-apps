import type { Career, Weekend } from '@ld/mudfest-core'
import { bookBands, churn, LESSONS, newCareer, openGates, startWeekend } from '@ld/mudfest-core'
import { describe, expect, it } from 'vitest'
import { lineFor, metersOf, worstMud } from '@/lib/game/live'

function opened(): Weekend {
  const w = startWeekend({ seed: 3 })
  bookBands(w, [0, 0, 0])
  openGates(w)
  w.mud.fill(0)
  return w
}

const KNOWS_IT_ALL: Career = { ...newCareer(1), learned: [...LESSONS] }
const line = (w: Weekend, career = KNOWS_IT_ALL, more = {}) => lineFor({ weekend: w, career, note: '', straw: false, ...more })

describe('the one line under the field', () => {
  // The first time each thing happens it is explained, and only when there is one of it to do something about.
  it('explains pulling, signs and the tractor the first time, and then stops', () => {
    const w = opened()
    const fresh = newCareer(1)
    w.t = 40
    expect(line(w, fresh).loud).toBe(false)
    churn(w, 5, 12, 9, 14, 1)
    expect(line(w, fresh)).toEqual({ text: 'Draw a line through the mud to send the tractor', loud: true })
    w.people[0]!.stuck = 9
    expect(line(w, fresh)).toEqual({ text: 'Somebody’s stuck. Tap them to pull them out', loud: true })
    expect(line(w).loud).toBe(false)
  })

  it('puts what was just said before the weather', () => {
    const w = opened()
    expect(line(w, KNOWS_IT_ALL, { note: 'A crew’s on the way' }).text).toBe('A crew’s on the way')
  })

  it('says where the straw goes while you are holding it', () => {
    expect(line(opened(), KNOWS_IT_ALL, { straw: true })).toEqual({ text: 'Tap the worst of the mud', loud: true })
  })
})

describe('the worst of the mud', () => {
  it('is where the mud is deepest, and nowhere when it is all grass', () => {
    const w = opened()
    expect(worstMud(w)).toBeNull()
    churn(w, 4, 13, 5, 14, 0.5)
    churn(w, 9, 15, 10, 16, 0.9)
    expect(worstMud(w)).toEqual([9.5, 15.5])
  })
})

describe('the three bars', () => {
  it('never leave their ends', () => {
    const w = opened()
    churn(w, 0, 0, 15, 20, 1)
    for (const { line: waiting } of w.stalls)
      waiting.push(...w.people.map(({ id }) => id))
    for (const value of Object.values(metersOf(w))) {
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThanOrEqual(1)
    }
  })
})
