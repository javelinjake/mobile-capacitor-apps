import type { Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { guide } from '../src/play/guide'
import { talkTo } from '../src/play/talk'
import { DAYS_IN_A_MONTH, monthOf } from '../src/rules/calendar'
import { sleep } from '../src/rules/day'
import { find } from '../src/rules/items'
import { asksToday, canFind } from '../src/rules/jobs'
import { newSave } from '../src/rules/save'
import { village } from '../src/rules/village'
import { play, SENSIBLE } from './player'
import { fitted, saveWith } from './save-with'

const free = village.parts.filter(({ area }) => area === 'home' || area === 'street').map(({ id }) => id)
const NO_TICKET = { ...SENSIBLE, buysTicket: false }

/** What there is to mend today: in the notebook, asked for, or there to be found. */
function toMend(save: Save): string[] {
  const found = village.parts.filter(({ id }) => canFind(village, save, id))
  return [...save.asked, ...asksToday(village, save).map(({ id }) => id), ...found.map(({ id }) => id)]
}

describe('the free month', () => {
  it('has something to do on every day of May, with no ticket', () => {
    // 1. Set up: ten villages, and somebody who only does what people ask
    const seeds = Array.from({ length: 10 }, (_, seed) => seed + 1)

    // 2. Do one thing: play May in each, and note each day with something to mend, and each with a box to print
    const mays = seeds.map((seed) => {
      const [mending, printing] = [new Set<number>(), new Set<number>()]
      play(newSave(seed), ({ day }) => day > DAYS_IN_A_MONTH, 60, NO_TICKET, (save) => {
        if (toMend(save).length > 0)
          mending.add(save.day)
        if (save.boxes.length > 0)
          printing.add(save.day)
      })
      return { mending, printing }
    })

    // 3. Check: there is one or the other on all seven days, and something to mend on nearly all of them
    const days = Array.from({ length: DAYS_IN_A_MONTH }, (_, index) => index + 1)
    expect(mays.flatMap(({ mending, printing }) => days.filter(day => !mending.has(day) && !printing.has(day)))).toEqual([])
    expect(mays.every(({ mending }) => days.filter(day => mending.has(day)).length >= 6)).toBe(true)
  })

  it('still has somebody waiting for a parcel when you mended everything you could find on the first day', () => {
    // 1. Set up: day one, with everything mended but the tram lever and Pat’s vent, which nobody can have before their day
    const done = free.filter(id => id !== 'tram-lever' && id !== 'vent-clips')
    let save = saveWith({ minute: 21 * 60, open: ['home', 'street'], fitted: fitted(...done), seen: ['first-morning'] })

    // 2. Do one thing: go to bed every night until June, and read the line at the bottom each morning
    const mornings: { day: number, line: string, toDo: number }[] = []
    while (save.day < DAYS_IN_A_MONTH) {
      save = sleep(village, { ...save, minute: 21 * 60 })
      mornings.push({ day: save.day, line: guide(village, save).words, toDo: save.boxes.length + toMend(save).length })
    }

    // 3. Check: there is always something, and the line never says to have a wander
    expect(mornings.map(({ day }) => day)).toEqual([2, 3, 4, 5, 6, 7])
    expect(mornings.filter(({ toDo }) => toDo === 0)).toEqual([])
    expect(mornings.filter(({ line }) => line.includes('wander'))).toEqual([])
  })

  it('keeps everything you can reach without a ticket in your own house and on the high street', () => {
    // 1. Set up: the tram lever on and no ticket, with each free part in turn still to mend, on every day of a year
    const days = Array.from({ length: 84 }, (_, index) => index + 1)
    const saves = days.flatMap(day => free.map(id => saveWith({ day, place: 'shop', open: ['home', 'street', 'harbour', 'allotments'], fitted: fitted(...free.filter(other => other !== id)) })))

    // 2. Do one thing: list everything anybody could ask for or find
    const reached = new Set(saves.flatMap(toMend))

    // 3. Check: all fifteen of the free ones, and nothing past them
    expect([...reached].filter(id => !free.includes(id))).toEqual([])
    expect(reached.size).toBe(free.length)
    expect(free.every(id => ['home', 'street'].includes(find(village, id).area))).toBe(true)
  })

  it('ends with Len and the ticket, which is good for whatever is built next', () => {
    // 1. Set up: day six, with his radio mended, and day five
    const saves = [5, 6].map(day => saveWith({ day, open: ['home', 'street'], fitted: fitted('gate-handle', 'radio-knob'), seen: ['first-morning'] }))

    // 2. Do one thing: see whether he asks about the lever, and then hear him out once it is on
    const asks = saves.map(save => asksToday(village, save).some(({ id }) => id === 'tram-lever'))
    const offer = talkTo(village, saveWith({ day: 6, open: ['home', 'street', 'harbour'], fitted: fitted('gate-handle', 'radio-knob', 'tram-lever'), seen: ['first-morning'] }), 'Len')

    // 3. Check: only as May ends, for good, for anything new as well, and then the ticket itself
    expect([monthOf(6), asks]).toEqual(['May', [false, true]])
    expect(offer.says.map(({ words }) => words).join(' ')).toMatch(/for good.*something new.*still be good.*another penny/)
    expect(offer.then).toEqual({ kind: 'ticket' })
  })
})
