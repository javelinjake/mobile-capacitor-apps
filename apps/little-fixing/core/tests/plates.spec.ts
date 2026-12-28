import type { Laying } from '../src/rules/plates'
import type { Box, OnPlate, Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { bestWay, laidOf, laidWell, plateSkill, tallest } from '../src/bench'
import { plateSettled, sharedLayerDown } from '../src/play/bench'
import { goodWay, lazyWay } from '../src/rules/boxes'
import { passTime } from '../src/rules/day'
import { find, salePlastic } from '../src/rules/items'
import { stillToPrint } from '../src/rules/jobs'
import { totalHeight } from '../src/rules/packing'
import { fillForMe, layOut, nextPlateFor, plateMinutes, putBack, repairsToLay, restOf, startPlate, theGoodWay, toSettleOn, whyNotLay, whyNotPlate, withSpareSquares } from '../src/rules/plates'
import { jobMinutes, printMinutes, startPrint, startSale } from '../src/rules/printing'
import { village } from '../src/rules/village'
import { boxOf, fitted, plenty, printers, saveWith } from './save-with'

/** A box in ASA. As it comes, there is a tall thing on both of its plates. */
const box = boxOf('box-1', ['plant-pots', 'gate-handle', 'gate-handle', 'letterbox-flap', 'missing-f', 'plant-pots'])
const large = { id: 'large', kind: 'large' as const, job: null }
/** Ten in the morning, with two printers, plenty of plastic, one box to do and nobody waiting for anything. */
const morning = saveWith({ day: 9, minute: 600, open: ['home', 'street'], place: 'garage', fitted: fitted('gate-handle', 'stall-pegs', 'radio-knob', 'tram-lever'), spools: plenty, printers: printers(2), boxes: [box] })
const lay = (plastic: Laying['plastic'], ...things: OnPlate[]): Laying => ({ kind: 'small', plastic, things })
/** A knob for the steam tap and a coin scoop, both measured. */
const twoRepairs: Partial<Save> = { asked: ['steam-tap-knob', 'coin-scoop'], measured: ['steam-tap-knob', 'coin-scoop'] }

describe('laying a box out', () => {
  it('gets every piece on with “Fill it for me”, and it is neat only when it happens to be as quick', () => {
    // 1. Set up: the box laid out both ways, and one so small that there is only one way to do it
    const tiny: Box = boxOf('box-1', ['radio-knob', 'radio-knob'])
    const saves = [{ save: morning, how: fillForMe }, { save: morning, how: theGoodWay }, { save: { ...morning, boxes: [tiny] }, how: fillForMe }]

    // 2. Do one thing: put them in the queue
    const after = saves.map(({ save, how }) => layOut(village, save, how(village, save, save.boxes[0]!, 'small')))

    // 3. Check: nothing is left to lay out, and only the lazy one of the big box is not neat
    expect(after.map(save => restOf(village, save, save.boxes[0]!))).toEqual([[], [], []])
    expect(after.map(({ boxes }) => boxes[0]!.isNeat)).toEqual([undefined, true, true])
    expect(totalHeight(goodWay(village, morning, box))).toBeLessThan(totalHeight(lazyWay(village, morning, box)))
  })

  it('takes three hours for each square of the tallest thing, whatever else is on', () => {
    // 1. Set up: a flat plate, the same with one tall thing on it, and one stood on its end
    const flat: OnPlate = { item: 'gate-handle', for: 'box-1', x: 0, y: 0, block: [4, 1, 1] }
    const pot: OnPlate = { item: 'plant-pots', for: 'box-1', x: 0, y: 1, block: [2, 2, 2] }
    const plates = [[flat], [flat, pot], [flat, pot, { ...flat, x: 4, block: [1, 1, 4] as [number, number, number] }]]

    // 2. Do one thing: ask how long each takes, and again with the old patterns
    const patterns = { ...morning, fitted: { ...morning.fitted, ...fitted('pattern-drawer-pulls') } }
    const minutes = [morning, patterns].map(save => plates.map(things => plateMinutes(village, save, things)))

    // 3. Check: three, six and twelve hours, and a fifth less with the patterns, as for anything else you sell
    expect(minutes).toEqual([[180, 360, 720], [144, 288, 576]])
  })

  it('is refused when something is over another, off the edge, in the wrong plastic, or not wanted', () => {
    // 1. Set up: one thing wrong with each plate
    const handle: OnPlate = { item: 'gate-handle', for: 'box-1', x: 0, y: 0, block: [4, 1, 1] }
    const wrong: [Save, Laying[]][] = [
      [morning, []],
      [morning, [{ ...lay('ASA', handle), kind: 'large' }]],
      [morning, [lay('ASA', handle, { ...handle, x: 1 })]],
      [morning, [lay('ASA', { ...handle, x: 2 })]],
      [morning, [lay('PLA', handle)]],
      [morning, [lay('ASA', handle, { ...handle, y: 1 }, { ...handle, y: 2 })]],
      [morning, [lay('ASA', { ...handle, block: [2, 2, 1] })]],
      [{ ...morning, fitted: {} }, [lay('ASA', { ...handle, for: 'stall' })]],
    ]

    // 2. Do one thing: try to put each in the queue
    const reasons = wrong.map(([save, layings]) => whyNotLay(village, save, layings))

    // 3. Check: each its own reason, and the very same save. There were only ever two handles in the box
    expect(reasons).toEqual(['nothing', 'no-printer', 'does-not-fit', 'does-not-fit', 'other-plastic', 'not-wanted', 'not-wanted', 'not-wanted'])
    expect(wrong.every(([save, layings]) => layOut(village, save, layings) === save)).toBe(true)
  })

  it('goes back beside the plate, to be laid out some other way', () => {
    // 1. Set up: the box laid out neatly
    const laid = layOut(village, morning, theGoodWay(village, morning, box))

    // 2. Do one thing: take the first plate off the queue
    const after = putBack(laid, laid.plates[0]!.id)

    // 3. Check: what was on it is still to do, and it is not a neat box until it is laid out again
    expect(restOf(village, after, after.boxes[0]!)).toHaveLength(laid.plates[0]!.things.length)
    expect([laid.boxes[0]!.isNeat, after.boxes[0]!.isNeat]).toEqual([true, undefined])
    expect(putBack(after, 'plate-99')).toBe(after)
  })

  it('leaves the rest of the queue where it was when a plate comes out of the middle', () => {
    // 1. Set up: a plate in PLA and the two for the box, in the queue in that order
    const labels = boxOf('box-2', ['plant-labels', 'plant-labels'])
    const both = { ...morning, boxes: [box, labels] }
    const laid = [labels, box].reduce((save, each) => layOut(village, save, fillForMe(village, save, each, 'small')), both)

    // 2. Do one thing: take the second one out
    const after = putBack(laid, laid.plates[1]!.id)

    // 3. Check: the other two are still there, and still in that order
    expect(laid.plates).toHaveLength(3)
    expect(after.plates).toEqual([laid.plates[0], laid.plates[2]])
  })

  it('is only a neat box with the whole of it laid out at once', () => {
    // 1. Set up: the good way to lay it out, and the same with the first thing left beside the plate
    const good = theGoodWay(village, morning, box)
    const most = good.map((laying, index) => index === 0 ? { ...laying, things: laying.things.slice(1) } : laying)

    // 2. Do one thing: put each in the queue
    const after = [most, good].map(layings => layOut(village, morning, layings))

    // 3. Check: both go in, and it is a neat box only with everything on
    expect(after.map(save => restOf(village, save, box).length)).toEqual([1, 0])
    expect(after.map(({ boxes }) => boxes[0]!.isNeat)).toEqual([undefined, true])
  })

  it('goes on a large plate too, and on a smaller one with a bigger plate from the works', () => {
    // 1. Set up: the same box, with a large printer, and with the reward that makes small plates six across
    const withLarge = { ...morning, printers: [...printers(1), large] }
    const withReward = { ...morning, rewards: ['big-plate'] }

    // 2. Do one thing: fill a plate of each with it
    const [five, eight, six] = [fillForMe(village, morning, box, 'small'), fillForMe(village, withLarge, box, 'large'), fillForMe(village, withReward, box, 'small')]

    // 3. Check: it all goes on one large plate, and on no more of the bigger small ones, and all three can be laid out
    expect(eight).toHaveLength(1)
    expect(six!.length).toBeLessThanOrEqual(five!.length)
    expect([[morning, five], [withLarge, eight], [withReward, six]].map(([save, layings]) => whyNotLay(village, save as Save, layings as Laying[]))).toEqual([null, null, null])
    expect(whyNotLay(village, morning, six!)).toBe('does-not-fit')
  })
})

describe('sharing a plate', () => {
  const tap: OnPlate = { item: 'steam-tap-knob', x: 0, y: 0, block: [2, 2, 1] }
  const scoop: OnPlate = { item: 'coin-scoop', x: 2, y: 0, block: [2, 2, 3] }

  it('works for two repairs in the same plastic, which both come off together', () => {
    // 1. Set up: a knob for Marta and a scoop for Olwen, both measured, on one plate
    const save = { ...morning, ...twoRepairs }
    const laid = layOut(village, save, [lay('PETG', tap, scoop)])

    // 2. Do one thing: start it, and wait for it
    const started = startPlate(village, laid, 'printer-1', 'plate-1')
    const after = passTime(village, started, 540)

    // 3. Check: two prints of plastic, both parts on the shelf and for nobody else, and nothing more to print for either
    expect(started.spools.PETG).toBe(plenty.PETG - 2)
    expect(after.shelf.map(({ part, plastic, for: whoFor }) => [part, plastic, whoFor])).toEqual([['steam-tap-knob', 'PETG', undefined], ['coin-scoop', 'PETG', undefined]])
    expect([laid, started, after].map(each => twoRepairs.asked!.map(id => stillToPrint(village, each, id)))).toEqual([[0, 0], [0, 0], [0, 0]])
  })

  it('works for a repair and a box when the plastic is the same, and never when it is not', () => {
    // 1. Set up: a box in ASA, and Pat waiting for a letterbox flap, which goes in any plastic you like
    const save = { ...morning, asked: ['letterbox-flap'], measured: ['letterbox-flap'] }
    const flap: OnPlate = { item: 'letterbox-flap', x: 0, y: 0, block: [3, 2, 1] }
    const handle: OnPlate = { item: 'gate-handle', for: 'box-1', x: 0, y: 2, block: [4, 1, 1] }

    // 2. Do one thing: lay both on one plate, in the box’s plastic and in another
    const after = (['ASA', 'PETG'] as const).map(plastic => layOut(village, save, [lay(plastic, flap, handle)]))

    // 3. Check: one plate in the queue, and then the very same save
    expect(after.map(({ plates }) => plates.length)).toEqual([1, 0])
    expect(after[1]).toBe(save)
  })

  it('says so on the printer when there is a repair on it, whatever else you laid first', () => {
    // 1. Set up: a handle for the box, and then a letterbox flap for Pat, on one plate
    const save = { ...morning, asked: ['letterbox-flap'], measured: ['letterbox-flap'] }
    const handle: OnPlate = { item: 'gate-handle', for: 'box-1', x: 0, y: 2, block: [4, 1, 1] }
    const flap: OnPlate = { item: 'letterbox-flap', x: 0, y: 0, block: [3, 2, 1] }

    // 2. Do one thing: start it
    const { job } = startPlate(village, layOut(village, save, [lay('ASA', handle, flap)]), 'printer-1', 'plate-1').printers[0]!

    // 3. Check: the printer goes by the flap, and both of them are on it
    expect([job!.part, job!.for]).toEqual(['letterbox-flap', undefined])
    expect(job!.plate!.map(({ print }) => print.part)).toEqual(['letterbox-flap', 'gate-handle'])
  })

  it('takes what you settled about a repair with it, and leaves what you settled about another', () => {
    // 1. Set up: a flap with a neat first layer on a plate, and a drawing worked out for something else
    const save: Save = { ...morning, asked: ['letterbox-flap', 'hose-joint'], measured: ['letterbox-flap', 'hose-joint'], settled: { 'letterbox-flap': { layer: 'neat' }, 'hose-joint': { fit: 'neat' } } }
    const laid = layOut(village, save, [lay('ASA', { item: 'letterbox-flap', x: 0, y: 0, block: [3, 2, 1] })])

    // 2. Do one thing: start it, and wait for it
    const started = startPlate(village, laid, 'printer-1', 'plate-1')
    const after = passTime(village, started, 180)

    // 3. Check: a neat flap on the shelf, and only the other one still written down
    expect(after.shelf).toEqual([{ part: 'letterbox-flap', plastic: 'ASA', skills: ['layer'], isNeat: true, printer: 'printer-1' }])
    expect(started.settled).toEqual({ 'hose-joint': { fit: 'neat' } })
  })

  it('is not for a repair that is on a printer already', () => {
    // 1. Set up: a knob and a scoop to print, and then the knob on its way
    const save = { ...morning, ...twoRepairs }
    const started = startPrint(village, save, 'printer-1', 'steam-tap-knob', 'PETG')

    // 2. Do one thing: see what could go on a plate, before and after
    const could = [save, started].map(each => repairsToLay(village, each).map(({ item }) => item))

    // 3. Check: both, and then only the scoop
    expect(could).toEqual([['steam-tap-knob', 'coin-scoop'], ['coin-scoop']])
  })

  it('is not for a big part, one that has not been measured, or one that comes in pieces', () => {
    // 1. Set up: four people waiting, and only the first of them for something that could share
    const save = saveWith({ asked: ['steam-tap-knob', 'dodgem-corner', 'radio-knob', 'star-map-pins'], measured: ['steam-tap-knob', 'dodgem-corner', 'star-map-pins'] })

    // 2. Do one thing: see what could go on a plate
    const could = repairsToLay(village, save).map(({ item }) => item)

    // 3. Check: only the knob for the steam tap
    expect(could).toEqual(['steam-tap-knob'])
  })

  it('has its first layer seen to before the plate starts, and a nest only costs that one its plastic', () => {
    // 1. Set up: a letterbox flap, which is particular about its first layer, on a plate that is about to start
    const save: Save = { ...morning, asked: ['letterbox-flap'], measured: ['letterbox-flap'] }
    const laying = lay('ASA', { item: 'letterbox-flap', x: 0, y: 0, block: [3, 2, 1] })

    // 2. Do one thing: see to it, once well and once not
    const [well, nest] = (['neat', 'lost'] as const).map(result => sharedLayerDown(village, save, 'printer-1', 'letterbox-flap', 'ASA', result).save)

    // 3. Check: there was one thing to settle, and now there is none. After a nest there still is, and a print less plastic
    expect([save, well!, nest!].map(each => toSettleOn(village, each, laying, 'printer-1').length)).toEqual([1, 0, 1])
    expect([well!.spools.ASA, nest!.spools.ASA]).toEqual([99, 98])
    expect([well!, nest!].flatMap(each => each.printers.filter(({ job }) => job))).toEqual([])
  })

  it('leaves a repair on its own taking just what it takes now', () => {
    // 1. Set up: every part of the sixty that has a block, on a printer by itself
    const save = { ...morning, asked: village.parts.map(({ id }) => id), measured: village.parts.map(({ id }) => id) }
    const alone = village.parts.filter(({ block }) => block)

    // 2. Do one thing: time each
    const minutes = alone.map(({ id }) => jobMinutes(village, { ...save, fitted: {} }, save.printers[0]!, id))

    // 3. Check: the minutes on its own card, whatever it would be on a plate
    expect(minutes).toEqual(alone.map(({ minutes: own }) => own))
  })
})

describe('spare squares', () => {
  it('are filled for the stall, in the same plastic and no higher, so that nothing takes longer', () => {
    // 1. Set up: one flat thing and a lot of room, with a stall, and the same in the first week, with no stall yet
    const flap = lay('ASA', { item: 'letterbox-flap', for: 'box-1', x: 0, y: 0, block: [3, 2, 1] })
    const { 'stall-pegs': _, ...noStall } = morning.fitted

    // 2. Do one thing: fill the corners
    const [full, same] = [morning, { ...morning, day: 5, fitted: noStall }].map(save => withSpareSquares(village, save, flap))

    // 3. Check: more on it, all of it for the stall, all of it ASA, and not a minute longer
    const more = full!.things.slice(1)
    expect(more.length).toBeGreaterThan(2)
    expect(more.every(thing => thing.for === 'stall' && salePlastic(village, morning, thing.item) === 'ASA')).toBe(true)
    expect(tallest(full!.things)).toBe(1)
    expect(whyNotLay(village, morning, [full!])).toBeNull()
    expect(same!.things).toEqual(flap.things)
  })

  it('fill the box for the stall when the plate is done, and never past what it sells in an evening', () => {
    // 1. Set up: a plate of nothing but things for the stall, with an empty box and with one that is nearly full
    const nearly = { ...morning, stock: { 'dragon-eggs': 13 } }

    // 2. Do one thing: fill it, start it and wait
    const [first, last] = [morning, nearly].map((save) => {
      const laid = layOut(village, save, [withSpareSquares(village, save, lay('ASA'))])
      return passTime(village, startPlate(village, laid, 'printer-1', 'plate-1'), 540)
    })

    // 3. Check: some of several things in the box, nothing on the shelf, and only the one there was room for
    expect(Object.keys(first!.stock).length).toBeGreaterThan(1)
    expect(first!.shelf).toEqual([])
    expect(Object.values(last!.stock).reduce((sum, count) => sum + count, 0)).toBe(village.rules.stall.sells)
  })
})

describe('spare squares, with more on its way to the stall', () => {
  it('leave room for what is on a printer and in the queue', () => {
    // 1. Set up: room for five more on the stall, with two of those in the queue, and then a plate of two on a printer as well
    const eggs: OnPlate[] = [0, 2].map(y => ({ item: 'dragon-eggs', for: 'stall', x: 0, y, block: [3, 2, 2] }))
    const queued = layOut(village, { ...morning, stock: { 'dragon-eggs': village.rules.stall.sells - 5 } }, [lay('PLA', ...eggs)])
    const printing = startPlate(village, layOut(village, queued, [lay('PLA', ...eggs)]), 'printer-1', 'plate-1')

    // 2. Do one thing: fill an empty plate with each
    const added = [queued, printing].map(save => withSpareSquares(village, save, lay('ASA')).things.length)

    // 3. Check: three, and then one, so that all of it can be sold in an evening
    expect(added).toEqual([3, 1])
  })
})

describe('the queue', () => {
  const laid = layOut(village, morning, fillForMe(village, morning, box, 'small'))

  it('starts on a printer that is free and big enough, with plastic for all of it, before ten', () => {
    // 1. Set up: a plate, and one reason each why it cannot start
    const [plate] = laid.plates
    const busy = startPlate(village, laid, 'printer-1', plate!.id)
    const tries: [Save, string, Laying][] = [
      [busy, 'printer-1', plate!],
      [laid, 'printer-2', { ...plate!, kind: 'large' }],
      [{ ...laid, printers: [{ id: 'bag', kind: 'travelling', job: null }] }, 'bag', plate!],
      [{ ...laid, spools: { ...plenty, ASA: plate!.things.length - 1 } }, 'printer-1', plate!],
      [{ ...laid, minute: 22 * 60 }, 'printer-1', plate!],
      [laid, 'printer-1', plate!],
    ]

    // 2. Do one thing: ask each one why not
    const reasons = tries.map(([save, printer, laying]) => whyNotPlate(village, save, printer, laying))

    // 3. Check: each its own reason, and nothing wrong with the last
    expect(reasons).toEqual(['busy', 'too-big', 'too-big', 'no-plastic', 'quiet', null])
  })

  it('is not held up by a plate that is waiting for plastic', () => {
    // 1. Set up: a plate in PLA with none left, in front of the two in ASA
    const labels = boxOf('box-2', ['plant-labels', 'plant-labels', 'dragon-eggs', 'dragon-eggs'])
    const both = { ...morning, boxes: [labels, box] }
    const save = layOut(village, layOut(village, both, fillForMe(village, both, labels, 'small')), fillForMe(village, both, box, 'small'))

    // 2. Do one thing: ask what goes on next, with PLA and without
    const next = [save, { ...save, spools: { ...plenty, PLA: 0 } }].map(each => nextPlateFor(village, each, 'printer-1')?.plastic)

    // 3. Check: the first one laid out, and then the first there is plastic for
    expect(next).toEqual(['PLA', 'ASA'])
  })

  it('puts a box on the shelf once its last plate is done', () => {
    // 1. Set up: both plates of the box, on two printers
    const started = laid.plates.reduce((save, { id }, index) => startPlate(village, save, `printer-${index + 1}`, id), laid)

    // 2. Do one thing: wait six hours
    const after = passTime(village, started, 360)

    // 3. Check: an empty queue, one parcel for all six things, and six prints of ASA gone
    expect([laid.plates.length, started.plates.length]).toEqual([2, 0])
    expect(after.shelf).toEqual([{ part: 'plant-pots', plastic: 'ASA', for: 'box-1' }])
    expect(after.spools.ASA).toBe(plenty.ASA - 6)
  })

  it('prints a big thing out of a box by itself, on the large printer', () => {
    // 1. Set up: a box with a marrow cradle in it, for somebody’s friend
    const cradle = boxOf('box-3', ['marrow-cradle', 'gate-handle'], { plastic: 'ASA' })
    const save = { ...morning, boxes: [cradle], fitted: { ...morning.fitted, ...fitted('marrow-cradle') }, printers: [...printers(1), large] }

    // 2. Do one thing: lay the rest out, start the cradle, and try to start a small thing the same way
    const after = startSale(village, save, 'large', 'marrow-cradle', 'box-3')
    const small = startSale(village, save, 'large', 'gate-handle', 'box-3')

    // 3. Check: only the handle goes on a plate, the cradle is printing, and a small thing is not let on by itself
    expect(restOf(village, save, cradle).map(({ item }) => item)).toEqual(['gate-handle'])
    expect(after.printers[1]!.job).toMatchObject({ part: 'marrow-cradle', for: 'box-3' })
    expect(small).toBe(save)
  })
})

describe('a repair in several pieces', () => {
  const save = saveWith({ minute: 600, asked: ['star-map-pins'], measured: ['star-map-pins'], spools: plenty, printers: printers(1) })
  const pins = find(village, 'star-map-pins')

  it('takes the minutes it takes now for each square of height', () => {
    // 1. Set up: the pins laid flat, stood up by "Fill it for me", and never laid out at all
    const state = plateSkill.begin({ village, save, part: pins })
    const flat = bestWay(state.size, state.pieces.map(({ block }) => block))!
    const heights = [tallest(flat), tallest(laidOf(plateSkill.move(state, { do: 'fill' }))), undefined]

    // 2. Do one thing: time the print with each
    const minutes = heights.map(tall => jobMinutes(village, { ...save, settled: { 'star-map-pins': tall ? { tall } : {} } }, save.printers[0]!, 'star-map-pins'))

    // 3. Check: the same as now, twice that, and the same as now
    const now = printMinutes(village, save.printers[0]!, 'star-map-pins')
    expect(minutes).toEqual([now, 2 * now, now])
  })

  it('forgets how it was laid out once it is printing', () => {
    // 1. Set up: the pins laid out twice as high as they need be
    const tall = { ...save, settled: { 'star-map-pins': { tall: 2 } } }

    // 2. Do one thing: start them
    const after = startPrint(village, tall, 'printer-1', 'star-map-pins', pins.plastic)

    // 3. Check: they take twice as long, and the next lot is laid out afresh
    expect(after.printers[0]!.job!.takes).toBe(2 * pins.minutes)
    expect(after.settled).toEqual({})
  })

  it('goes on the printer the way its page left it', () => {
    // 1. Set up: the pins laid as low as they go, and with “Fill it for me”, with the page finished and not
    const begun = plateSkill.begin({ village, save, part: pins })
    const [low, lazy] = [laidWell(begun), plateSkill.move(begun, { do: 'fill' })]
    const pages = [plateSkill.move(low, { do: 'settle' }), plateSkill.move(lazy, { do: 'settle' }), lazy]

    // 2. Do one thing: hand each of them in
    const after = pages.map(plate => plateSettled(village, save, 'star-map-pins', plate).save)

    // 3. Check: neat and one square high, fine and two, and nothing at all until it is finished
    expect(after.slice(0, 2).map(({ settled }) => settled)).toEqual([{ 'star-map-pins': { plate: 'neat', tall: 1 } }, { 'star-map-pins': { plate: 'fine', tall: 2 } }])
    expect(after[2]).toBe(save)
  })
})
