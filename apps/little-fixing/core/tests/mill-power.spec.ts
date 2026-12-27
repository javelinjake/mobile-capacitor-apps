import type { Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { hasMillPower, MILL_POWER, pluggedIn } from '../src/rules/mill-power'
import { plateMinutes, startPlate, whyNotPlate } from '../src/rules/plates'
import { FOR_THE_STALL, jobMinutes, printerCalled, runPrinters, saleMinutes, startPrint, startSale } from '../src/rules/printing'
import { decodeSave } from '../src/rules/save'
import { rewarded } from '../src/rules/sets'
import { village } from '../src/rules/village'
import { partsOf, villageCalled } from '../src/rules/villages'
import { everywhere, fitted, plenty, printers, saveWith } from './save-with'

const eleven = partsOf(villageCalled('nether-creak'))
const jobOn = (save: Save, id: string) => printerCalled(save, id).job

/** Three printers and a stall, with the wire on the second of them. */
function wired(changes: Partial<Save> = {}): Save {
  return saveWith({
    day: 50,
    open: everywhere,
    place: 'works-1',
    printers: [...printers(3), { id: 'bag', kind: 'travelling', job: null }],
    spools: plenty,
    asked: ['drum-foot', 'loom'],
    measured: ['drum-foot', 'loom'],
    fitted: fitted('stall-pegs', 'printer-feet'),
    rewards: [MILL_POWER],
    wire: 'printer-2',
    ...changes,
  })
}

describe('mill power', () => {
  it('has the printer on the wire take half the time over a job, a copy for the stall and a whole plate', () => {
    // 1. Set up: two printers with nothing on them, one of them on the wire, and a plate two squares high
    const save = wired()
    const things = [{ block: [2, 2, 2] as [number, number, number] }]

    // 2. Do one thing: ask how long each would take on both
    const [usual, quick] = ['printer-1', 'printer-2'].map(id => [
      jobMinutes(village, save, printerCalled(save, id), 'loom'),
      saleMinutes(village, save, 'cable-clips', id),
      plateMinutes(village, save, things, id),
    ])

    // 3. Check: half, to the minute, with an odd one rounded up
    expect(quick).toEqual(usual!.map(minutes => Math.ceil(minutes / 2)))
    expect(usual![0]).toBe(100)
  })

  it('is as quick as it says: a print and a plate are done when half the usual time has gone by', () => {
    // 1. Set up: the same plate waiting twice, and the same copy for the stall started on both printers
    const plate = { kind: 'small' as const, plastic: 'TPU' as const, things: [{ item: 'drum-foot', x: 0, y: 0, block: [2, 2, 1] as [number, number, number] }] }
    const save = wired({ plates: [{ id: 'plate-1', ...plate }] })
    expect(whyNotPlate(village, save, 'printer-2', plate)).toBeNull()
    const usual = plateMinutes(village, save, plate.things)
    const laid = startPlate(village, save, 'printer-2', 'plate-1')
    const copies = ['printer-1', 'printer-2'].reduce((after, id) => startSale(village, after, id, 'cable-clips', FOR_THE_STALL), save)

    // 2. Do one thing: let half the usual time go by
    const plateAfter = runPrinters(village, laid, Math.ceil(usual / 2))
    const copiesAfter = runPrinters(village, copies, Math.ceil(saleMinutes(village, save, 'cable-clips') / 2))

    // 3. Check: the plate is done, and so is the copy on the wire. The other copy is not
    expect(jobOn(plateAfter, 'printer-2')).toBeNull()
    expect(plateAfter.shelf.map(({ part }) => part)).toEqual(['drum-foot'])
    expect([jobOn(copiesAfter, 'printer-1') !== null, jobOn(copiesAfter, 'printer-2')]).toEqual([true, null])
  })

  it('comes with the last thing you mend at Nether Creak, once ever, and goes to your first printer', () => {
    // 1. Set up: ten of the eleven, and then all of them, with something an hour from done on the first printer
    const print = { part: 'drum-foot', plastic: 'TPU' as const, left: 60, takes: 80 }
    const start = wired({ rewards: [], wire: null, printers: [{ id: 'printer-1', kind: 'small', job: print }, ...printers(3).slice(1)] })
    const [ten, all] = [eleven.slice(1), eleven].map(parts => ({ ...start, fitted: { ...start.fitted, ...fitted(...parts) } }))

    // 2. Do one thing: see what you are given, both times, and again after that
    const [early, given] = [ten!, all!].map(save => rewarded(village, save))
    const again = rewarded(village, given!)

    // 3. Check: nothing before the eleventh. Then the wire, the frog, and half an hour to go
    expect([hasMillPower(early!), early!.wire]).toEqual([false, null])
    expect([given!.rewards.includes(MILL_POWER), given!.wire, given!.designs]).toEqual([true, 'printer-1', ['counting-frog']])
    expect(jobOn(given!, 'printer-1')).toMatchObject({ left: 30, takes: 40 })
    expect(again).toBe(given)
  })

  it('goes to whichever printer you choose, and what is printing on both goes on from where it was', () => {
    // 1. Set up: something on the printer with the wire, and something on the one you would rather had it
    const start = ['printer-1', 'printer-2'].reduce((after, id) => startSale(village, after, id, 'cable-clips', FOR_THE_STALL), wired())
    const [slow, quick] = [jobOn(start, 'printer-1')!, jobOn(start, 'printer-2')!]

    // 2. Do one thing: move it over
    const after = pluggedIn(start, 'printer-1')

    // 3. Check: the one it went to has half as long to go, and the one it left has twice as long
    expect(after.wire).toBe('printer-1')
    expect([jobOn(after, 'printer-1')!.left, jobOn(after, 'printer-2')!.left]).toEqual([Math.ceil(slow.left / 2), quick.left * 2])
    expect([jobOn(after, 'printer-1')!.takes, jobOn(after, 'printer-2')!.takes]).toEqual([Math.ceil(slow.takes / 2), quick.takes * 2])
  })

  it('never makes anything quicker to have moved it there and back', () => {
    // 1. Set up: a job on the wire with an odd number of minutes left
    const start = startPrint(village, wired(), 'printer-2', 'loom', 'Nylon')
    const odd = runPrinters(village, start, 3)

    // 2. Do one thing: move the wire to the next printer and back again, five times
    const after = Array.from({ length: 5 }).reduce<Save>(save => pluggedIn(pluggedIn(save, 'printer-1'), 'printer-2'), odd)

    // 3. Check: not a minute was saved by it
    expect(jobOn(after, 'printer-2')!.left).toBeGreaterThanOrEqual(jobOn(odd, 'printer-2')!.left)
  })

  it('changes nothing when it cannot go there: before you have it, on the travelling printer, or where it is already', () => {
    // 1. Set up: a village without it, and one with
    const [before, save] = [wired({ rewards: [], wire: null }), wired()]

    // 2. Do one thing: try to plug it in at each
    const after = [pluggedIn(before, 'printer-1'), pluggedIn(save, 'bag'), pluggedIn(save, 'printer-2'), pluggedIn(save, 'printer-9')]

    // 3. Check: the very same saves
    expect(after.map((one, index) => one === (index === 0 ? before : save))).toEqual([true, true, true, true])
  })

  it('is unplugged when the printer it went to is not there any more', () => {
    // 1. Set up: a stored village with the wire on a printer nobody has
    const save = wired({ wire: 'printer-9' })

    // 2. Do one thing: open it, and plug it in again
    const read = decodeSave(village, JSON.stringify(save))
    const again = read.ok ? pluggedIn(read.value, 'printer-3') : null

    // 3. Check: it opens, and you can choose another
    expect(read.ok && read.value.wire).toBeNull()
    expect(again?.wire).toBe('printer-3')
  })
})
