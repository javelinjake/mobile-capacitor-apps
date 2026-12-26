import type { Printer, Save, WhyNot } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { passTime, sleep } from '../src/rules/day'
import { pickUp, stillToPrint } from '../src/rules/jobs'
import { onTheBed } from '../src/rules/printers'
import { startPrint, whyNot } from '../src/rules/printing'
import { decodeSave } from '../src/rules/save'
import { village } from '../src/rules/village'
import { plenty, saveWith } from './save-with'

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

  it('finishes a print that was already running at 10pm', () => {
    // 1. Set up: a 40 minute print started at 9:50pm
    const save = startPrint(village, saveWith({ ...measured('gate-handle'), printers: [small], minute: 21 * 60 + 50 }), 'small', 'gate-handle', 'ASA')

    // 2. Do one thing: wait until 10:29pm, then one more minute
    const nearly = passTime(village, save, 39)
    const done = passTime(village, nearly, 1)

    // 3. Check: ready at half past ten
    expect([nearly.shelf.length, done.shelf.length, done.minute]).toEqual([0, 1, 22 * 60 + 30])
  })

  it('finishes overnight, ready for the morning', () => {
    // 1. Set up: a print started just before bed
    const save = startPrint(village, saveWith({ ...measured('gate-handle'), printers: [small], minute: 21 * 60 }), 'small', 'gate-handle', 'ASA')

    // 2. Do one thing: go to sleep
    const morning = sleep(village, save)

    // 3. Check: it is 7am on day two, and the handle is waiting on the printer
    expect([morning.day, morning.minute]).toEqual([2, 7 * 60])
    expect(morning.shelf).toEqual([{ part: 'gate-handle', plastic: 'ASA', printer: 'small' }])
  })
})

describe('a finished print', () => {
  const large: Printer = { id: 'large', kind: 'large', job: null }
  const PEGS = 'shelf-pegs'
  const RINGS = 'hook-a-duck-rings'
  /** Both printers have just finished: pegs on the small one, and rings on the large one. */
  function bothDone(changes: Partial<Save> = {}): Save {
    const start = saveWith({ ...measured(PEGS, RINGS, 'gate-handle'), printers: [small, large], spools: plenty, canCarry: 4, ...changes })
    const running = startPrint(village, startPrint(village, start, 'small', PEGS, 'PLA'), 'large', RINGS, 'PLA')
    return passTime(village, running, 300)
  }
  const onBoth = (save: Save) => save.printers.map(printer => onTheBed(save, printer)?.part ?? null)

  it('stays on the printer that made it, whichever of them you take', () => {
    // 1. Set up: something finished on each of two printers
    const save = bothDone()

    // 2. Do one thing: pick up the pegs, or the rings
    const after = [pickUp(save, PEGS), pickUp(save, RINGS)]

    // 3. Check: the other one has not moved, and what is in your hands is only itself
    expect(onBoth(save)).toEqual([PEGS, RINGS])
    expect(after.map(onBoth)).toEqual([[null, RINGS], [PEGS, null]])
    expect(after.map(({ carrying }) => carrying)).toEqual([[{ part: PEGS, plastic: 'PLA' }], [{ part: RINGS, plastic: 'PLA' }]])
  })

  it('goes on the shelf when its printer starts something else', () => {
    // 1. Set up: the same two, and nothing taken
    const save = bothDone()

    // 2. Do one thing: put the gate handle on the small one
    const after = startPrint(village, save, 'small', 'gate-handle', 'ASA')

    // 3. Check: the pegs are off it and still yours to pick up, and the rings are where they were
    expect(onBoth(after)).toEqual([null, RINGS])
    expect(after.shelf).toEqual([{ part: PEGS, plastic: 'PLA' }, { part: RINGS, plastic: 'PLA', printer: 'large' }])
    expect(pickUp(after, PEGS).carrying).toHaveLength(1)
  })

  it('from a game that did not keep count is on the shelf', () => {
    // 1. Set up: a save from before a print remembered its printer
    const old = JSON.stringify(saveWith({ ...measured(PEGS), printers: [small], shelf: [{ part: PEGS, plastic: 'PLA' }] }))

    // 2. Do one thing: open it, and one where the printer is not a name at all
    const opened = decodeSave(village, old)
    const spoiled = decodeSave(village, old.replace('"plastic":"PLA"}', '"plastic":"PLA","printer":3}'))

    // 3. Check: it opens with the print still there and no printer claiming it, and the spoiled one does not
    expect(opened.ok && [opened.value.shelf.length, ...onBoth(opened.value)]).toEqual([1, null])
    expect(spoiled.ok).toBe(false)
  })
})

describe('what is still to print', () => {
  it('counts down the eight pieces of the lens gear, wherever each one has got to', () => {
    // 1. Set up: Ida has asked. Two pieces are in, one is in your hands, one is on the shelf and one is printing
    const piece = { part: 'lens-gear', plastic: 'Nylon' as const }
    const save = saveWith({
      ...measured('lens-gear', 'gate-handle'),
      fitted: { 'lens-gear': { day: 25, plastic: 'Nylon', pieces: 2 } },
      carrying: [piece],
      shelf: [piece],
      printers: [{ id: 'large', kind: 'large', job: { ...piece, left: 100, takes: 240 } }],
    })

    // 2. Do one thing: count what is left, for the gear, for Bex, and for something nobody has asked for
    const left = ['lens-gear', 'gate-handle', 'radio-knob'].map(part => stillToPrint(village, save, part))

    // 3. Check: three more pieces, one handle, and nothing
    expect(left).toEqual([3, 1, 0])
  })
})
