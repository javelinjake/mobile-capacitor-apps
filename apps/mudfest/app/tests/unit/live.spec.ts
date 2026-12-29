import type { Career, Weekend } from '@ld/mudfest-core'
import { at, bookBands, churn, LESSONS, newCareer, openGates, startWeekend } from '@ld/mudfest-core'
import { describe, expect, it } from 'vitest'
import { bestPush, lineFor, metersOf, tractorLesson } from '@/lib/game/live'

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

describe('the line that shows how the tractor works', () => {
  // Shown to somebody who has never done it, so it has to be one that would work: mud in it, and a clear way out.
  it('goes through the mud and out through the nearer hedge', () => {
    const w = opened()
    expect(bestPush(w)).toBeNull()
    churn(w, 9, 15, 10, 16, 1)
    expect(bestPush(w)).toEqual([[6.5, 15.5], [14.8, 15.5]])
  })

  it('never goes through a bar, however much mud is outside it', () => {
    const w = opened()
    churn(w, 9, 11, 10, 12, 2)
    churn(w, 9, 15, 10, 16, 1)
    expect(bestPush(w)?.[0][1]).toBe(11.5)
    w.solid[at(12, 11)] = 1
    expect(bestPush(w)?.[0][1]).toBe(15.5)
    w.solid[at(12, 15)] = 1
    expect(bestPush(w)).toBeNull()
  })

  it('waits its turn while something else is being explained', () => {
    const w = opened()
    const fresh = { weekend: w, career: newCareer(1), straw: false }
    w.t = 40
    churn(w, 9, 15, 10, 16, 1)
    expect(tractorLesson(fresh)).not.toBeNull()
    w.people[0]!.stuck = 9
    expect(tractorLesson(fresh)).toBeNull()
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
