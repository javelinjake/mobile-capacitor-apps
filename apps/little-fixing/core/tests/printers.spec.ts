import type { Job, PlaceId, Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { printerAt, standOf } from '../src/places/stands'
import { gearCosts, whyNotGear } from '../src/rules/buying'
import { BENCHES, BIG_PLATE, ownPrinters, plateSize, printersItHolds, printing, printsOn, roomForPrinters } from '../src/rules/printers'
import { decodeSave } from '../src/rules/save'
import { village } from '../src/rules/village'
import { everywhere, printers, saveWith } from './save-with'

const bag = { id: 'bag', kind: 'travelling' as const, job: null }

describe('what your printers can take', () => {
  it('is five squares across on a small plate and eight on a large, until the works give you a bigger small one', () => {
    // 1. Set up: a village before that reward and after it
    const saves = [saveWith(), saveWith({ rewards: [BIG_PLATE] })]

    // 2. Do one thing: measure both plates in each
    const sizes = saves.map(save => [plateSize(village, save, 'small'), plateSize(village, save, 'large')])

    // 3. Check: only the small ones grew
    expect(sizes).toEqual([[5, 8], [6, 8]])
  })

  it('says what is on one, whether that is one thing or a plateful', () => {
    // 1. Set up: a printer with nothing on, one with a knob, and one with a plate of two things
    const knob = { part: 'radio-knob', plastic: 'ASA' as const }
    const plateful: Job = { ...knob, left: 100, takes: 180, plate: [{ print: knob, x: 0, y: 0, block: [2, 2, 1] }, { print: { ...knob, for: 'stall' }, x: 2, y: 0, block: [2, 2, 1] }] }
    const jobs = [null, { ...knob, left: 5, takes: 45 }, plateful]

    // 2. Do one thing: read each, and all three together
    const each = jobs.map(printsOn)
    const all = printing({ printers: jobs.map((job, index) => ({ id: `printer-${index}`, kind: 'small', job })) })

    // 3. Check: nothing, the knob without its minutes, and both of the two
    expect(each).toEqual([[], [knob], [knob, { ...knob, for: 'stall' }]])
    expect(all).toHaveLength(3)
  })
})

describe('room for printers', () => {
  it('goes by where you work, and the travelling one takes up none', () => {
    // 1. Set up: every place there is to work, with two printers and the travelling one
    const saves = village.places.map(({ id }) => saveWith({ place: id, printers: [...printers(2), bag] }))

    // 2. Do one thing: see how many each holds, and how many more would go in
    const room = saves.map(save => printersItHolds(village, save) - roomForPrinters(village, save))

    // 3. Check: each holds more than the last, and two are in already wherever it is
    const holds = saves.map(save => printersItHolds(village, save))
    expect(holds).toEqual(holds.toSorted((a, b) => a - b))
    expect(new Set(holds).size).toBe(holds.length)
    expect(room).toEqual(saves.map(() => 2))
    expect(ownPrinters(saves[0]!)).toHaveLength(2)
  })

  it('keeps every printer in a save from when there was room for more, and sells no more', () => {
    // 1. Set up: the last bay with 24 printers in it, as it used to hold
    const save: Save = saveWith({ place: 'works-3', open: everywhere, cash: 5000, printers: printers(24) })

    // 2. Do one thing: open that save, and try to buy another
    const read = decodeSave(village, JSON.stringify(save))

    // 3. Check: all 24 are there, there is no room, and it is never less than none
    expect(read.ok && read.value.printers).toHaveLength(24)
    expect([roomForPrinters(village, save), whyNotGear(village, save, 'small-printer')]).toEqual([0, 'no-room'])
    expect(gearCosts(village, save, 'small-printer')).toBeGreaterThan(0)
  })
})

describe('workbenches', () => {
  it('are one list, and every bench on it has a print that a save can keep', () => {
    // 1. Set up: a finished print on each bench, and on one that is not there
    const on = (bench: string) => ({ ...saveWith(), shelf: [{ part: 'net-floats', plastic: 'PETG', bench }] })

    // 2. Do one thing: open a save with each
    const opened = [...BENCHES, 'moon'].map(bench => decodeSave(village, JSON.stringify(on(bench))).ok)

    // 3. Check: every one of the list, and not the moon
    expect(opened).toEqual([...BENCHES.map(() => true), false])
  })
})

describe('where a printer stands', () => {
  const inPlace = (place: PlaceId, count: number): Save => saveWith({ place, printers: printers(count) })
  const everyStand = Array.from({ length: 24 }, (_, stand) => stand)

  it('is the bay you have just bought, for the one more that it has room for', () => {
    // 1. Set up: as many printers as each bay of the works has room for
    const saves = [inPlace('works-1', 5), inPlace('works-2', 6), inPlace('works-3', 7)]

    // 2. Do one thing: see which stands have one
    const stands = saves.map(save => everyStand.filter(stand => printerAt(save, stand)))

    // 3. Check: five in the first bay, then one more in the second, then one more in the third
    expect(stands).toEqual([[0, 1, 2, 3, 4], [0, 1, 2, 3, 4, 12], [0, 1, 2, 3, 4, 12, 18]])
  })

  it('has every printer of an old save on one, in a bay it has bought, and never two on the same one', () => {
    // 1. Set up: as many as there could be when a printer made one thing at a time, in each place
    const most: [PlaceId, number][] = [['box-room', 2], ['garage', 4], ['shop', 8], ['works-1', 12], ['works-2', 18], ['works-3', 24]]

    // 2. Do one thing: see who is on each stand
    const found = most.map(([place, count]) => everyStand.flatMap(stand => printerAt(inPlace(place, count), stand)?.id ?? []))

    // 3. Check: all of them, once each, and nobody past the last stand there was room for then
    expect(found.map(ids => new Set(ids).size)).toEqual(most.map(([, count]) => count))
    expect(most.map(([place, count]) => Math.max(...printers(count).map((_, index) => standOf({ place }, index))))).toEqual(most.map(([, count]) => count - 1))
  })
})
