import type { Printer, Save, WhyNot } from '../src'
import { describe, expect, it } from 'vitest'
import { passTime, pickUp, sleep, startPrint, village, whyNot } from '../src'
import { saveWith } from './save-with'

const small: Printer = { id: 'small', kind: 'small', job: null }
const measured = (...parts: string[]) => ({ asked: parts, measured: parts })

describe('printing', () => {
  it('uses one print of plastic, or three for a big part', () => {
    // 1. Set up: a large printer and a full spool each of ASA and Nylon
    const save = saveWith({ ...measured('gate-handle', 'dome-wheel'), printers: [{ id: 'large', kind: 'large', job: null }], spools: { PLA: 0, PETG: 0, TPU: 0, ASA: 9, Nylon: 9 } })

    // 2. Do one thing: print a small part, and on another day a big one
    const handle = startPrint(village, save, 'large', 'gate-handle', 'ASA')
    const wheel = startPrint(village, save, 'large', 'dome-wheel', 'Nylon')

    // 3. Check: one print gone, then three
    expect(handle.spools.ASA).toBe(8)
    expect(wheel.spools.Nylon).toBe(6)
  })

  it('says why it cannot start, for each of the five reasons', () => {
    // 1. Set up: five mornings, each with one thing wrong
    const ready = { ...measured('gate-handle', 'dome-wheel'), printers: [small] }
    const wrong: Record<WhyNot, [Save, string]> = {
      'busy': [saveWith({ ...ready, printers: [{ ...small, job: { part: 'gate-handle', plastic: 'ASA', left: 5, takes: 40 } }] }), 'gate-handle'],
      'not-measured': [saveWith({ ...ready, measured: [] }), 'gate-handle'],
      'too-big': [saveWith(ready), 'dome-wheel'],
      'no-plastic': [saveWith({ ...ready, spools: { PLA: 4, PETG: 4, TPU: 4, ASA: 0, Nylon: 0 } }), 'gate-handle'],
      'quiet': [saveWith({ ...ready, minute: 22 * 60 }), 'gate-handle'],
    }

    // 2. Do one thing: ask each one why not
    const answers = Object.values(wrong).map(([save, part]) => whyNot(village, save, 'small', part, 'ASA'))

    // 3. Check: five different answers, each the right one
    expect(answers).toEqual(Object.keys(wrong))
  })

  it('stays quiet after 10pm until the printer has soft feet', () => {
    // 1. Set up: one minute past ten, without the feet and then with them
    const late = { ...measured('gate-handle'), printers: [small], minute: 22 * 60 + 1 }
    const without = saveWith(late)
    const withFeet = saveWith({ ...late, fitted: { 'printer-feet': { day: 1, plastic: 'TPU', pieces: 1 } } })

    // 2. Do one thing: try to print
    const answers = [without, withFeet].map(save => whyNot(village, save, 'small', 'gate-handle', 'ASA'))

    // 3. Check: refused, then allowed
    expect(answers).toEqual(['quiet', null])
  })

  it('finishes overnight, ready for the morning', () => {
    // 1. Set up: a print started just before bed
    const save = startPrint(village, saveWith({ ...measured('gate-handle'), printers: [small], minute: 21 * 60 }), 'small', 'gate-handle', 'ASA')

    // 2. Do one thing: go to sleep
    const morning = sleep(village, save)

    // 3. Check: it is 7am on day two, and the handle is waiting
    expect([morning.day, morning.minute]).toEqual([2, 7 * 60])
    expect(morning.shelf).toEqual([{ part: 'gate-handle', plastic: 'ASA' }])
  })

  it('takes half as long again on the travelling printer', () => {
    // 1. Set up: the 40 minute gate handle on the travelling printer
    const save = startPrint(village, saveWith({ ...measured('gate-handle'), printers: [{ id: 'bag', kind: 'travelling', job: null }] }), 'bag', 'gate-handle', 'ASA')

    // 2. Do one thing: wait 59 minutes, then one more
    const nearly = passTime(village, save, 59)
    const done = passTime(village, nearly, 1)

    // 3. Check: ready on the 60th minute and not before
    expect([nearly.shelf.length, done.shelf.length]).toEqual([0, 1])
  })
})

describe('the day', () => {
  it('ends at 1am, when you nod off and lose nothing', () => {
    // 1. Set up: ten minutes to one in the morning, with a part in your hands
    const save = saveWith({ minute: 24 * 60 + 50, carrying: [{ part: 'gate-handle', plastic: 'ASA' }] })

    // 2. Do one thing: let half an hour go by
    const after = passTime(village, save, 30)

    // 3. Check: it is 7am the next day, and you still have the part and your money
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
})

describe('carrying', () => {
  it('stops at what you can carry', () => {
    // 1. Set up: two finished parts on the shelf, and room for one
    const shelf = [{ part: 'gate-handle', plastic: 'ASA' as const }, { part: 'radio-knob', plastic: 'ASA' as const }]
    const save = saveWith({ shelf, canCarry: 1 })

    // 2. Do one thing: try to pick up both
    const one = pickUp(save, 'gate-handle')
    const two = pickUp(one, 'radio-knob')

    // 3. Check: the second stays where it is until you have a backpack
    expect(two).toBe(one)
    expect(pickUp({ ...one, canCarry: 4 }, 'radio-knob').carrying).toHaveLength(2)
  })
})
