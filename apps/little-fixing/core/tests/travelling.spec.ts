import type { BenchId, Printer, Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { passTime } from '../src/rules/day'
import { find } from '../src/rules/items'
import { pickUp } from '../src/rules/jobs'
import { benchInUse } from '../src/rules/printers'
import { printMinutes, startPrint, whyNot } from '../src/rules/printing'
import { village } from '../src/rules/village'
import { saveWith } from './save-with'

const bag: Printer = { id: 'bag', kind: 'travelling', job: null }
const measured = (...parts: string[]) => ({ asked: parts, measured: parts })
/** Two jobs measured, and the travelling printer with you. */
const outAndAbout = saveWith({ ...measured('gate-handle', 'radio-knob'), printers: [bag], canCarry: 4 })
const start = (save: Save, part: string, bench?: BenchId) => startPrint(village, save, 'bag', part, 'ASA', bench)

describe('the travelling printer', () => {
  it('only takes prints of an hour or less, and rounds up', () => {
    // 1. Set up: three parts that take 35, 60 and 65 minutes at home
    const parts = ['printer-feet', 'washing-machine-foot', 'missing-f']
    const save = saveWith({ ...measured(...parts), printers: [bag] })

    // 2. Do one thing: ask why not, and how long
    const reasons = parts.map(part => whyNot(village, save, 'bag', part, 'ASA', 'harbour'))
    const [feet] = parts.map(part => printMinutes(village, bag, part))

    // 3. Check: the hour is allowed and 65 minutes is not, and half as long again as 35 is 53
    expect(parts.map(part => find(village, part).minutes)).toEqual([35, 60, 65])
    expect(reasons).toEqual([null, null, 'too-big'])
    expect(feet).toBe(53)
  })

  it('takes half as long again as the ones at home', () => {
    // 1. Set up: the 40 minute gate handle on the travelling printer, plugged in at the harbour
    const save = startPrint(village, saveWith({ ...measured('gate-handle'), printers: [bag] }), 'bag', 'gate-handle', 'ASA', 'harbour')

    // 2. Do one thing: wait 59 minutes, then one more
    const nearly = passTime(village, save, 59)
    const done = passTime(village, nearly, 1)

    // 3. Check: ready on the 60th minute and not before
    expect([nearly.shelf.length, done.shelf.length]).toEqual([0, 1])
  })

  it('only prints at a workbench, and the ones at home never do', () => {
    // 1. Set up: the travelling printer, and a small one beside it
    const save = { ...outAndAbout, printers: [bag, { ...bag, id: 'small', kind: 'small' as const }] }

    // 2. Do one thing: try each of them with a workbench and without
    const tries = [start(save, 'gate-handle'), start(save, 'gate-handle', 'harbour'), startPrint(village, save, 'small', 'gate-handle', 'ASA', 'harbour'), startPrint(village, save, 'small', 'gate-handle', 'ASA')]

    // 3. Check: each starts in its own place, and gives back the very same save in the other
    expect(tries.map(after => after === save)).toEqual([true, false, true, false])
  })

  it('leaves what it made on the workbench, for when you are standing at it', () => {
    // 1. Set up: a handle finished at the harbour
    const save = passTime(village, start(outAndAbout, 'gate-handle', 'harbour'), 60)

    // 2. Do one thing: try to pick it up at home, at the allotments, and at the harbour
    const tries = [pickUp(save, 'gate-handle'), pickUp(save, 'gate-handle', 'allotments'), pickUp(save, 'gate-handle', 'harbour')]

    // 3. Check: only at the harbour, and then it is like any other part in your hands
    expect(tries.map(({ carrying }) => carrying.length)).toEqual([0, 0, 1])
    expect(tries[2]!.carrying).toEqual([{ part: 'gate-handle', plastic: 'ASA' }])
  })

  it('is only ever on one workbench, until you fetch what it made', () => {
    // 1. Set up: a handle finished and waiting at the harbour
    const waiting = passTime(village, start(outAndAbout, 'gate-handle', 'harbour'), 60)
    const fetched = pickUp(waiting, 'gate-handle', 'harbour')

    // 2. Do one thing: ask why it will not start at the allotments, before you fetch the handle and after
    const reasons = [waiting, fetched].map(save => whyNot(village, save, 'bag', 'radio-knob', 'ASA', 'allotments'))

    // 3. Check: it was at the harbour, and is not any more. At the harbour it could have gone again at once
    expect(reasons).toEqual(['busy', null])
    expect([start(outAndAbout, 'gate-handle', 'harbour'), waiting, fetched].map(benchInUse)).toEqual(['harbour', 'harbour', null])
    expect(whyNot(village, waiting, 'bag', 'radio-knob', 'ASA', 'harbour')).toBeNull()
  })
})
