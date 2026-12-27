import type { Laying } from '../src/rules/plates'
import type { OnPlate, Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { BENCHES, decodeSave, everyPart, find, passTime, printJob, village, villages } from '../src'
import { momentFor } from '../src/bench/skills'
import { boxPays } from '../src/rules/boxes'
import { layOut, repairsToLay, startPlate, toSettleOn, whyNotLay } from '../src/rules/plates'
import { readyFor } from './quest-player'
import { boxOf, everywhere, fitted, plenty, printers, saveWith } from './save-with'

/** Who shares a plate with a box now that there are side quests and villages down the line, and what is left to do at the bench. */

const wanting = (...ids: string[]): Partial<Save> => ({ asked: ids, measured: ids })
const onItsOwn = (id: string, whoFor?: string): OnPlate => ({ item: id, ...(whoFor ? { for: whoFor } : {}), x: 0, y: 0, block: find(village, id).block! })
const lay = (plastic: Laying['plastic'], ...things: OnPlate[]): Laying => ({ kind: 'small', plastic, things })
/** Every part made for a favour. */
const favours = everyPart(village).filter(({ set }) => set === 'quests')

describe('who can share a plate', () => {
  it('has everything small that anybody could ask for, unless it is in pieces or which way up it goes is the question', () => {
    // 1. Set up: every part there is, at home, down the line and for a side quest, all asked for and measured
    const all = everyPart(village)
    const save = saveWith({ day: 99, open: everywhere, ...wanting(...all.map(({ id }) => id)) })

    // 2. Do one thing: see which of them could go on a plate with something else
    const could = repairsToLay(village, save).map(({ item }) => item)

    // 3. Check: all of them but the big ones, the ones in pieces and the ones you turn to stop them snapping
    const alone = all.filter(({ id }) => !could.includes(id))
    expect(alone.filter(({ big, pieces, plate, way }) => !big && !pieces && !plate && !way)).toEqual([])
    expect(could.filter(id => find(village, id).way)).toEqual([])
    expect(could.some(id => favours.some(part => part.id === id)) && could.includes('drum-foot')).toBe(true)
  })

  it('can have a thing for a side quest on it beside a box, and each goes where it belongs', () => {
    // 1. Set up: Dev’s knight measured, and a box with one set of cup hooks in it, on one plate
    const knight = favours.find(({ id }) => id === 'chess-knight')!
    const box = boxOf('box-1', ['cup-hooks'])
    const save = readyFor('missing-knight', { minute: 600, printers: printers(1), boxes: [box], ...wanting(knight.id), settled: { [knight.id]: { layer: 'neat' } } })
    const hooks: OnPlate = { ...onItsOwn('cup-hooks', 'box-1'), y: 3 }

    // 2. Do one thing: start the plate, and wait for it
    const laid = layOut(village, save, [lay('PLA', onItsOwn(knight.id), hooks)])
    const after = passTime(village, startPlate(village, laid, 'printer-1', 'plate-1'), 180)

    // 3. Check: the knight on the shelf with its neat first layer, for Dev, and the box taped up, posted by whoever helps by day, and paid for
    expect(after.shelf.find(({ part }) => part === knight.id)).toMatchObject({ plastic: 'PLA', isNeat: true })
    expect([after.boxes, after.cash]).toEqual([[], save.cash + boxPays(box)])
  })

  it('never has one on it where which way up it goes is what might go wrong', () => {
    // 1. Set up: every part like that, asked for and measured, and each on a plate by itself
    const snaps = everyPart(village).filter(({ way, block }) => way && block)
    const save = saveWith({ day: 99, open: everywhere, ...wanting(...snaps.map(({ id }) => id)) })

    // 2. Do one thing: try to put each in the queue
    const reasons = snaps.map(({ id, plastic }) => whyNotLay(village, save, [lay(plastic, onItsOwn(id))]))

    // 3. Check: none of them, and there are several it is true of
    expect(snaps.length).toBeGreaterThan(3)
    expect(new Set(reasons)).toEqual(new Set(['not-wanted']))
  })

  it('has nothing on the bench at Much Rattling, which prints one thing at a time', () => {
    // 1. Set up: the bag on the bench there with a drum foot to print, and the same foot on a plate laid out at home
    const save = saveWith({ day: 60, open: everywhere, spools: plenty, fitted: fitted('gate-handle'), printers: [...printers(1), { id: 'bag', kind: 'travelling', job: null }], ...wanting('drum-foot') })
    const laid = layOut(village, save, [lay('TPU', onItsOwn('drum-foot'))])

    // 2. Do one thing: start the plate on the bag, and then the foot by itself
    const [plate, alone] = [startPlate(village, laid, 'bag', 'plate-1'), printJob(village, save, 'bag', 'drum-foot', 'TPU', 'much-rattling').save]

    // 3. Check: every village has a bench of its own, the plate stays in the queue, and the foot goes on by itself
    expect(villages.every(({ id }) => BENCHES.includes(id))).toBe(true)
    expect(plate).toBe(laid)
    expect(alone.printers.find(({ id }) => id === 'bag')!.job?.part).toBe('drum-foot')
  })
})

describe('what is left to do at the bench for a repair on a plate', () => {
  it('can be left, all but a first layer, once you say to print it as it is', () => {
    // 1. Set up: everything that can share a plate and has something to settle, all of it asked for
    const all = everyPart(village).filter(({ skills, block, way, plate }) => skills && block && !way && !plate)
    const save = saveWith({ day: 99, open: everywhere, ...wanting(...all.map(({ id }) => id)) })
    const laying = lay('PLA', ...all.map(({ id }) => onItsOwn(id)))

    // 2. Do one thing: ask what is left, and again once you have said that
    const [before, asItIs] = [false, true].map(isAsItIs => toSettleOn(village, save, laying, undefined, isAsItIs))

    // 3. Check: only first layers are left, and there was something else that is not any more
    expect(asItIs!.length).toBeGreaterThan(0)
    expect(asItIs!.every(({ skill }) => momentFor(skill) === 'starting')).toBe(true)
    expect(before!.length).toBeGreaterThan(asItIs!.length)
  })

  it('goes with it either way: neat when you saw to it, and nothing the matter when you did not', () => {
    // 1. Set up: something with a side to choose, seen to at the bench and not, on a plate each
    const part = everyPart(village).find(({ skills, block, way, plate }) => skills?.join() === 'shape' && block && !way && !plate)!
    const save = saveWith({ minute: 600, day: 99, open: everywhere, spools: plenty, ...wanting(part.id) })
    const saves = [{ ...save, settled: { [part.id]: { shape: 'neat' as const } } }, save]

    // 2. Do one thing: start each plate, and see what is on the printer
    const jobs = saves.map(each => startPlate(village, layOut(village, each, [lay(part.plastic, onItsOwn(part.id))]), 'printer-1', 'plate-1').printers[0]!.job)

    // 3. Check: the first is neat, and the second is not and is none the worse for it
    expect(jobs[0]).toMatchObject({ part: part.id, isNeat: true })
    expect([jobs[1]!.part, jobs[1]!.isNeat, jobs[1]!.mistake]).toEqual([part.id, undefined, undefined])
  })
})

describe('a plate in the queue, when the game is opened again', () => {
  it('lets go of a thing for a side quest that has not come round yet, and keeps what is beside it', () => {
    // 1. Set up: Dev’s knight and some cup hooks for the café on one plate, stored, and the same with nobody having asked about the knight
    const hooks: OnPlate = { ...onItsOwn('cup-hooks'), y: 3 }
    const save = readyFor('missing-knight', { minute: 600, printers: printers(1), quests: { 'missing-knight': { step: 3, day: 5, answer: 'copy' } }, fitted: {}, ...wanting('chess-knight', 'cup-hooks') })
    const laid = layOut(village, save, [lay('PLA', onItsOwn('chess-knight'), hooks)])
    const { 'missing-knight': _asked, ...quests } = laid.quests
    const early = { ...laid, quests }

    // 2. Do one thing: open both
    const read = [laid, early].map((each) => {
      const result = decodeSave(village, JSON.stringify(each))
      return result.ok ? result.value : null
    })

    // 3. Check: both of them on the plate, and then only the hooks, and the knight out of the notebook as well
    expect(read[0]!.plates).toEqual(laid.plates)
    expect(read[1]!.asked).toEqual(['cup-hooks'])
    expect(read[1]!.plates.map(({ things }) => things)).toEqual([[hooks]])
  })
})
