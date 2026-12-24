import type { Save, ThingId } from '../src'
import { describe, expect, it } from 'vitest'
import { fit, labelFor, lines, newSave, notebook, passTime, press, printIn, village, WHY_NOT_WORDS } from '../src'
import { saveWith } from './save-with'

const HANDLE = 'gate-handle'
const print = { part: HANDLE, plastic: 'PLA' } as const
const asked = saveWith({ asked: [HANDLE] })
const measured = saveWith({ asked: [HANDLE], measured: [HANDLE] })
const printing = printIn(village, measured, 'PLA').save
const ready = passTime(village, printing, 40)
const holding: Save = { ...measured, carrying: [print] }
const mended = fit(village, holding, HANDLE, 0)
/** The last evening before the PLA handle cracks, which is five days on when the dice say 0. */
const evening: Save = { ...mended, day: 5, minute: 21 * 60 }

const pressed = (save: Save, thing: ThingId) => press(village, save, thing, 0)

describe('what A does', () => {
  it.each<[thing: ThingId, when: string, save: Save, says: typeof lines[keyof typeof lines]]>([
    ['bex', 'before you have looked at the gate', asked, lines.bexBeforeLooking],
    ['bex', 'once you have measured it', measured, lines.bexMeasured],
    ['bex', 'while it prints', printing, lines.bexPrinting],
    ['bex', 'when the print is ready', ready, lines.bexReady],
    ['bex', 'with the handle in your hands', holding, lines.bexWatching],
    ['bex', 'when the gate is open', mended, lines.bexFree],
    ['gate', 'when it is measured and nothing is printed', measured, lines.gateMeasured],
    ['gate', 'when it is mended', mended, lines.gateMended],
    ['printer', 'before you have measured anything', asked, lines.printerFirst],
    ['printer', 'when the print is ready and your hands are full', { ...ready, carrying: [print] }, lines.printerHandsFull],
    ['pegboard', 'before the gate is mended', asked, lines.pegboard],
    ['pegboard', 'after it', mended, lines.pegboardStarted],
    ['parcel', 'before the gate is mended', asked, lines.parcelShut],
    ['parcel', 'after it', mended, lines.parcelOpen],
  ])('has its own words for %s %s, and changes nothing', (thing, _, save, says) => {
    // 1. Set up: that moment

    // 2. Do one thing: press A on it
    const outcome = pressed(save, thing)

    // 3. Check: those words, and the very same save
    expect(outcome.says).toEqual(says)
    expect(outcome.save).toBe(save)
  })

  it('says why, and prints nothing, when the printer will not start', () => {
    // 1. Set up: nothing measured, a printer already busy, no plastic left, and five past ten at night
    const tries = [
      printIn(village, asked, 'ASA'),
      printIn(village, printing, 'ASA'),
      printIn(village, measured, 'Nylon'),
      printIn(village, { ...measured, minute: 22 * 60 + 5 }, 'ASA'),
    ]

    // 2. Do one thing: read what you are told
    const told = tries.map(({ says }) => says[0]!.words)

    // 3. Check: each has its own reason, and the save is the one you had
    expect(told).toEqual([WHY_NOT_WORDS['not-measured'], WHY_NOT_WORDS.busy, WHY_NOT_WORDS['no-plastic'], WHY_NOT_WORDS.quiet])
    expect(tries.map(({ save }) => save)).toEqual([asked, printing, measured, { ...measured, minute: 22 * 60 + 5 }])
  })

  it('turns the bed from a seat into a bed at 8pm', () => {
    // 1. Set up: a minute before, and on the hour
    const saves = [20 * 60 - 1, 20 * 60].map(minute => saveWith({ minute }))

    // 2. Do one thing: read the button, and press it
    const seen = saves.map(save => [labelFor(save, 'bed'), pressed(save, 'bed').then])

    // 3. Check: sit, then sleep
    expect(seen).toEqual([['Sit on the bed', 'sit'], ['Go to sleep', 'wake']])
  })

  it('has a notebook that says so when it is empty', () => {
    // 1. Set up: nobody has asked for anything
    const save = newSave()

    // 2. Do one thing: open it
    const page = notebook(village, save)

    // 3. Check: one line, from nobody
    expect(page).toEqual([{ who: null, words: 'Your notebook. Nobody needs anything today.' }])
  })
})

describe('a handle in the wrong plastic', () => {
  it('is news from Bex on the morning it cracks, and only then', () => {
    // 1. Set up: the evening before, and the evening before that
    const early: Save = { ...evening, day: 4 }

    // 2. Do one thing: sleep through each
    const quiet = pressed(early, 'bed')
    const morning = pressed(evening, 'bed')
    const after = pressed({ ...morning.save, minute: 21 * 60 }, 'bed')

    // 3. Check: she asks once, on day 6, and the gate is still open
    expect([quiet, morning, after].map(({ says }) => says.includes(lines.handleCracked[0]!))).toEqual([false, true, false])
    expect([morning.save.day, morning.save.asked]).toEqual([6, [HANDLE]])
    expect(morning.save.open).toContain('street')
  })

  it('can be mended all over again, for no money', () => {
    // 1. Set up: the morning it cracked
    const { save } = pressed(evening, 'bed')
    const told = [pressed(save, 'gate').says, pressed(save, 'bex').says]

    // 2. Do one thing: print another, in the right plastic this time, and fit it
    const again = passTime(village, printIn(village, save, 'ASA').save, 40)
    const after = pressed(pressed(again, 'printer').save, 'gate')

    // 3. Check: you were told it cracked, the gate takes the new one, and nothing more will crack
    expect(told).toEqual([lines.gateCracked, lines.bexCracked])
    expect(after.fitted).toBe(HANDLE)
    expect([after.save.asked, after.save.cracks, after.save.cash - save.cash]).toEqual([[], [], 0])
  })
})
