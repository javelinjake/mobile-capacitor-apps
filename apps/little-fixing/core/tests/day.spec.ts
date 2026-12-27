import type { Printer, Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { passTime, sleep } from '../src/rules/day'
import { fillForMe, layOut } from '../src/rules/plates'
import { village } from '../src/rules/village'
import { boxOf, everywhere, fitted, plenty, printers, saveWith } from './save-with'

describe('the day', () => {
  it('lets you go to bed from 8pm, and not a minute before', () => {
    // 1. Set up: 7:59pm and 8:00pm
    const early = saveWith({ minute: 20 * 60 - 1 })
    const late = saveWith({ minute: 20 * 60 })

    // 2. Do one thing: go to bed
    const [awake, asleep] = [early, late].map(save => sleep(village, save))

    // 3. Check: the very same save, then 7am tomorrow
    expect(awake).toBe(early)
    expect([asleep!.day, asleep!.minute]).toEqual([2, 7 * 60])
  })

  it('ends at 1am, when you nod off and lose nothing', () => {
    // 1. Set up: ten minutes to one in the morning, with a part in your hands
    const save = saveWith({ minute: 24 * 60 + 50, carrying: [{ part: 'gate-handle', plastic: 'ASA' }] })

    // 2. Do one thing: let nine minutes go by, and then half an hour
    const nearly = passTime(village, save, 9)
    const after = passTime(village, save, 30)

    // 3. Check: still up at 12:59am. Then it is 7am the next day, and you still have the part and your money
    expect([nearly.day, nearly.minute]).toEqual([1, 24 * 60 + 59])
    expect([after.day, after.minute]).toEqual([2, 7 * 60])
    expect([after.carrying.length, after.cash]).toEqual([1, 22])
  })

  it('gives back the same save when no time has passed', () => {
    // 1. Set up: an ordinary morning
    const save = saveWith()

    // 2. Do one thing: pass no time at all
    const after = passTime(village, save, 0)

    // 3. Check: the very same save, so nothing redraws
    expect(after).toBe(save)
  })

  it('comes to the same thing in one go as it does minute by minute', () => {
    // 1. Set up: a Friday afternoon at a busy shop, with five boxes laid out, the stall running and everybody helping
    const all = village.parts.filter(part => part.id !== 'lens-gear').map(part => part.id)
    const large: Printer = { id: 'printer-9', kind: 'large', job: null }
    const boxes = Array.from({ length: 5 }, (_, index) => boxOf(`box-${index + 1}`, ['cup-hooks', 'dragon-eggs', 'plant-labels', 'egg-cups', 'dragon-eggs']))
    const busy = saveWith({ day: 5, minute: 14 * 60, place: 'works-1', open: everywhere, hasTicket: true, fitted: fitted(...all), printers: [...printers(8), large], spools: plenty, boxes, canCarry: 8 })
    const laid = boxes.reduce((save, box) => layOut(village, save, fillForMe(village, save, box, 'small')), busy)

    // 2. Do one thing: let 520 minutes go by, past ten at night, in one go and one at a time
    const inOneGo = passTime(village, laid, 520)
    let oneByOne: Save = laid
    for (let minute = 0; minute < 520; minute++)
      oneByOne = passTime(village, oneByOne, 1)

    // 3. Check: the very same village, and it was not an empty evening
    expect(inOneGo).toEqual(oneByOne)
    expect(inOneGo.today[0]!.count).toBeGreaterThan(3)
  })

  it('starts the takings again each morning', () => {
    // 1. Set up: late on a day when two things were mended
    const save = saveWith({ minute: 21 * 60, today: [{ what: 'mended', count: 2, money: 13 }] })

    // 2. Do one thing: go to bed
    const morning = sleep(village, save)

    // 3. Check: a clean page, and the money still in your pocket
    expect([morning.today, morning.cash]).toEqual([[], 22])
  })
})
