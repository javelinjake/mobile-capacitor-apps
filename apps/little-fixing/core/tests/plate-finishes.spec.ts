import type { Laying } from '../src/rules/plates'
import type { OnPlate, Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { plateStarted } from '../src/play/plates'
import { spareSpool, takeSpare } from '../src/rules/buying'
import { passTime } from '../src/rules/day'
import { countInTheBox } from '../src/rules/finishes'
import { PRINTS_A_SPOOL } from '../src/rules/items'
import { layOut, looksOn, startPlate, whyNotLay, whyNotPlate, withSpareSquares } from '../src/rules/plates'
import { decodeSave } from '../src/rules/save'
import { spreadOut, thingsOn, whatElse, withGapsFilled } from '../src/rules/spread'
import { village } from '../src/rules/village'
import { boxOf, fitted, printers, saveWith } from './save-with'

/** A plate of things for the stall in silk, or in your own filament from the beach, lumps and all. */

/** Ten on a Saturday morning, with the stall up, two printers, six prints of silk and five of Beach: the first two came out lumpy. */
const morning: Save = saveWith({
  day: 6,
  minute: 600,
  fitted: fitted('stall-pegs'),
  open: ['home', 'street', 'pier'],
  hasTicket: true,
  printers: printers(2),
  spools: { PLA: 4, PETG: 0, TPU: 0, ASA: 0, Nylon: 0 },
  finishes: { silk: 6, wood: 0, glow: 0, beach: 5 },
  beach: { day: 5, taken: [], bits: 0, lumpy: 2 },
})
const eggs = (x: number, y: number): OnPlate => ({ item: 'dragon-eggs', for: 'stall', x, y, block: [3, 2, 2] })
const threeEggs = [eggs(0, 0), { ...eggs(3, 0), block: [2, 3, 2] as [number, number, number] }, eggs(0, 2)]
const lay = (finish: Laying['finish'], ...things: OnPlate[]): Laying => ({ kind: 'small', plastic: 'PLA', ...(finish ? { finish } : {}), things })

describe('a plate in a finish', () => {
  it('uses the finish and leaves the plain PLA alone, and everything on it comes out in it', () => {
    // 1. Set up: three sets of dragon eggs on a plate, in silk
    const laid = layOut(village, morning, [lay('silk', ...threeEggs)])

    // 2. Do one thing: start it, and wait for it
    const started = startPlate(village, laid, 'printer-1', 'plate-1')
    const after = passTime(village, started, 540)

    // 3. Check: three prints less silk, the PLA as it was, and three in silk in the box for the stall
    expect([started.finishes.silk, started.spools.PLA]).toEqual([3, 4])
    expect(after.stock).toEqual({ 'dragon-eggs in silk': 3 })
  })

  it('uses up the lumps first, so one plate can have lumpy things on it and even ones', () => {
    // 1. Set up: the same three in Beach, with two lumpy prints of it left
    const laid = layOut(village, morning, [lay('beach', ...threeEggs)])

    // 2. Do one thing: see what they would look like, then start them and wait
    const looks = looksOn(laid, laid.plates[0]!)
    const after = passTime(village, startPlate(village, laid, 'printer-1', 'plate-1'), 540)

    // 3. Check: two lumpy and one not, as the picture said, all to be sold, and no lumps left to keep count of
    expect(looks).toEqual(['dragon-eggs in beach, lumpy', 'dragon-eggs in beach, lumpy', 'dragon-eggs in beach'])
    expect(after.stock).toEqual({ 'dragon-eggs in beach, lumpy': 2, 'dragon-eggs in beach': 1 })
    expect(countInTheBox(after, 'dragon-eggs')).toBe(3)
    expect([after.finishes.beach, after.beach.lumpy]).toEqual([2, undefined])
  })

  it('is only ever for the stall, and only of things made in PLA', () => {
    // 1. Set up: eggs from a box, a repair, and plant pots, which are ASA, each on a plate in silk, and eggs for the stall
    const save = { ...morning, boxes: [boxOf('box-1', ['dragon-eggs'])], asked: ['cup-hooks'], measured: ['cup-hooks'] }
    const plates = [
      lay('silk', { ...eggs(0, 0), for: 'box-1' }),
      lay('silk', { item: 'cup-hooks', x: 0, y: 0, block: [3, 1, 1] }),
      { ...lay('silk', { item: 'plant-pots', for: 'stall', x: 0, y: 0, block: [2, 2, 2] as [number, number, number] }), plastic: 'ASA' as const },
      lay('silk', eggs(0, 0)),
    ]

    // 2. Do one thing: ask what is wrong with each
    const reasons = plates.map(plate => whyNotLay(village, save, [plate]))

    // 3. Check: the wrong thing to make them in, three times, and nothing wrong with the last
    expect(reasons).toEqual(['other-plastic', 'other-plastic', 'other-plastic', null])
  })

  it('waits when there is not enough of the finish, however much PLA there is', () => {
    // 1. Set up: three sets of eggs in Beach, with two prints of it left and plenty of PLA, and the same in plain
    const short = { ...morning, finishes: { ...morning.finishes, beach: 2 }, spools: { ...morning.spools, PLA: 99 } }

    // 2. Do one thing: ask why each cannot start
    const reasons = [lay('beach', ...threeEggs), lay(undefined, ...threeEggs)].map(plate => whyNotPlate(village, short, 'printer-1', plate))

    // 3. Check: not enough for the first, and nothing in the way of the second
    expect(reasons).toEqual(['no-plastic', null])
  })

  it('never has more put in its spare squares than there are prints left', () => {
    // 1. Set up: an empty plate in silk with six prints left, with two, and in plain
    const few = { ...morning, finishes: { ...morning.finishes, silk: 2 } }
    const tries = [[morning, 'silk'], [few, 'silk'], [few, undefined]] as const

    // 2. Do one thing: fill the spare squares, as the rules do and as the page does
    const byTheRules = tries.map(([save, finish]) => withSpareSquares(village, save, lay(finish)).things.length)
    const byThePage = tries.map(([save, finish]) => thingsOn(withGapsFilled(village, save, spreadOut(village, save, 'small', 'PLA', [], finish), 0), 0).length)

    // 3. Check: no more than two where there were two, and both ways agree
    expect(byTheRules[0]).toBeLessThanOrEqual(6)
    expect(byTheRules[1]).toBe(2)
    expect(byTheRules[2]).toBeGreaterThan(2)
    expect(byThePage).toEqual(byTheRules)
  })

  it('has no repair offered to go on it, and is the same plate when the game is opened again', () => {
    // 1. Set up: cup hooks to print, and a plate in lumpy Beach waiting in the queue
    const save = layOut(village, { ...morning, asked: ['cup-hooks'], measured: ['cup-hooks'] }, [lay('beach', ...threeEggs)])

    // 2. Do one thing: see what else could go on one in silk and one in plain, and open the save again
    const repairs = (['silk', undefined] as const).map(finish => whatElse(village, save, spreadOut(village, save, 'small', 'PLA', [], finish), 0).repairs.length)
    const read = decodeSave(village, JSON.stringify(save))

    // 3. Check: nothing for the silk, the hooks for the plain, and not a thing lost
    expect(repairs).toEqual([0, 1])
    expect(read).toEqual({ ok: true, value: save })
    expect(save.plates[0]!.finish).toBe('beach')
  })

  it('is not what Pat’s spare spool is for: that is still for the oldest box', () => {
    // 1. Set up: nothing left of anything, with a plate in silk in the queue, and a box behind it that wants ASA
    const nothing = { PLA: 0, PETG: 0, TPU: 0, ASA: 0, Nylon: 0 }
    const laid = layOut(village, { ...morning, cash: 0, boxes: [boxOf('box-1', ['plant-pots'])] }, [lay('silk', ...threeEggs)])
    const stuck = { ...laid, spools: nothing, finishes: { ...laid.finishes, silk: 0 } }

    // 2. Do one thing: ask Pat for the spare one
    const after = takeSpare(village, stuck)

    // 3. Check: one spool, of ASA, and not the PLA that silk is made of
    expect(spareSpool(stuck)).toBe('ASA')
    expect(after.spools).toEqual({ ...nothing, ASA: PRINTS_A_SPOOL })
  })

  it('says how many are printing and for how long, like any other plate', () => {
    // 1. Set up: three sets of eggs in silk in the queue, and the same in plain
    const queued = [lay('silk', ...threeEggs), lay(undefined, ...threeEggs)].map(plate => layOut(village, morning, [plate]))

    // 2. Do one thing: start each from its page
    const said = queued.map(save => plateStarted(village, save, 'printer-1', 'plate-1').says)

    // 3. Check: the same words for both
    expect(said[0]!.length).toBeGreaterThan(0)
    expect(said[0]).toEqual(said[1])
  })
})
