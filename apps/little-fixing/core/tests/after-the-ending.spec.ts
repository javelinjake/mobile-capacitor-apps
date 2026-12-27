import type { Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { sleep } from '../src/rules/day'
import { find } from '../src/rules/items'
import { fit } from '../src/rules/jobs'
import { village } from '../src/rules/village'
import { everywhere, fitted, kerbOver, questsOver, saveWith } from './save-with'

/** Everything mended, and the light on for the first evening. */
const lit = (seed: number) => saveWith({ seed, day: 48, minute: 1260, open: everywhere, hasTicket: true, seen: ['the-light'], fitted: fitted(...village.parts.map(({ id }) => id)), quests: questsOver, apart: kerbOver })

/** Goes to bed, and in the morning gives whoever has asked what they want. */
function nextDay(save: Save): { save: Save, wanted: string[] } {
  const woken = sleep(village, { ...save, minute: 1260 })
  const wanted = woken.asked
  const done = wanted.reduce((before, id) => fit(village, { ...before, carrying: [{ part: id, plastic: find(village, id).plastic }] }, id, 0.5), woken)
  return { save: done, wanted }
}

describe('somebody who wants another', () => {
  it('is hardly ever after the same thing as before, all the way to the end of the year', () => {
    // 1. Set up: twenty villages on the evening of the light
    const villages = Array.from({ length: 20 }, (_, seed) => lit(seed + 1))

    // 2. Do one thing: do whatever is wanted every morning until the end of April
    const years = villages.map((start) => {
      let save = start
      return Array.from({ length: 84 - 48 }, () => {
        const day = nextDay(save)
        save = day.save
        return day.wanted
      }).flat()
    })

    // 3. Check: there is plenty to do, and nothing is asked for more than twice in any of them
    const most = years.map(wanted => Math.max(...wanted.map(id => wanted.filter(other => other === id).length)))
    expect(Math.min(...years.map(({ length }) => length))).toBeGreaterThan(15)
    expect(Math.max(...most)).toBeLessThanOrEqual(2)
  })
})
