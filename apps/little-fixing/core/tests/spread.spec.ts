import type { Block, Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { boxStage } from '../src/rules/boxes'
import { fillForMe, isPackedNeatly, layOut, stallThings, whyNotLay } from '../src/rules/plates'
import { canHaveAnother, layingsOf, leftOver, quickest, spreadBox, spreadMoved, spreadOut, theUsualSpread, thingsOn, whatElse, withGapsFilled, withOneMore } from '../src/rules/spread'
import { village } from '../src/rules/village'
import { boxOf, fitted, plenty, printers, saveWith } from './save-with'

/** Two pots and three handles: a plate six hours high if they are together, and two plates if they go on as they come. */
const pots = boxOf('box-1', ['plant-pots', 'gate-handle', 'plant-pots', 'gate-handle', 'plant-pots'])
const save: Save = saveWith({ day: 3, open: ['home', 'street'], spools: plenty, printers: printers(1), fitted: fitted('gate-handle', 'shelf-pegs', 'shower-bracket'), boxes: [pots] })
const spread = spreadBox(village, save, 'small', pots)

describe('laying a box out by hand', () => {
  it('begins with all of it beside one plate, and nothing on', () => {
    // 1. Set up: a box of five, with one of them on a printer already
    const job = { part: 'gate-handle', plastic: 'ASA' as const, for: 'box-1', left: 10, takes: 40 }
    const started = { ...save, printers: [{ ...printers(1)[0]!, job }] }

    // 2. Do one thing: spread out what is left of it
    const begun = spreadBox(village, started, 'small', pots)

    // 3. Check: four of them, none of them anywhere, and nothing to hand in
    expect(begun.things.map(({ item, at }) => [item, at])).toEqual([['plant-pots', null], ['gate-handle', null], ['plant-pots', null], ['plant-pots', null]])
    expect([begun.plates, layingsOf(begun)]).toEqual([1, []])
  })

  it('keeps what is on one plate out of the way of the other', () => {
    // 1. Set up: a pot in the corner of the first plate, and a second plate
    const one = spreadMoved(spread, { do: 'put', thing: 0, plate: 0, x: 0, y: 0 })
    const two = spreadMoved(one, { do: 'another' })

    // 2. Do one thing: put another pot in the same corner of each
    const [same, other] = [0, 1].map(plate => spreadMoved(two, { do: 'put', thing: 2, plate, x: 0, y: 0 }))

    // 3. Check: there is no room for it on the first, and there is on the second
    expect(same).toBe(two)
    expect([0, 1].map(plate => thingsOn(other!, plate).length)).toEqual([1, 1])
  })

  it('has one more plate only when there is something for it and none of the others is empty', () => {
    // 1. Set up: nothing on, one thing on, and everything on
    const one = spreadMoved(spread, { do: 'put', thing: 0, plate: 0, x: 0, y: 0 })
    const all = spreadMoved(spread, { do: 'fill', plate: 0 })

    // 2. Do one thing: ask about each
    const could = [spread, one, all].map(canHaveAnother)

    // 3. Check: only the one in the middle
    expect(could).toEqual([false, true, false])
  })

  it('comes to the same with “Fill it for me” as the rules make it, round whatever is on already', () => {
    // 1. Set up: nothing on yet, and then a handle in the middle of the plate
    const begun = spreadMoved(spread, { do: 'put', thing: 1, plate: 0, x: 0, y: 2 })

    // 2. Do one thing: have each filled
    const [fresh, round] = [spread, begun].map(each => spreadMoved(each, { do: 'fill', plate: 0 }))

    // 3. Check: the lazy way to the last square, and the handle has not moved
    expect(layingsOf(fresh!)).toEqual(fillForMe(village, save, pots, 'small'))
    expect([leftOver(round!), round!.things[1]!.at]).toEqual([[], { plate: 0, x: 0, y: 2 }])
  })

  it('fills the plate you are looking at before it takes another', () => {
    // 1. Set up: a pot on the first plate and a pot on the second
    let two = spreadMoved(spread, { do: 'put', thing: 0, plate: 0, x: 0, y: 0 })
    two = spreadMoved(two, { do: 'another' })
    two = spreadMoved(two, { do: 'put', thing: 2, plate: 1, x: 0, y: 0 })

    // 2. Do one thing: fill it while you look at the first
    const after = spreadMoved(two, { do: 'fill', plate: 0 })

    // 3. Check: the other three are with the first pot, and nothing has joined the second
    expect([0, 1].map(plate => thingsOn(after, plate).length)).toEqual([4, 1])
  })

  it('knows a neat one: as quick as anybody could, however you got there', () => {
    // 1. Set up: the lazy way, and the usual way of somebody who has done it before
    const lazy = spreadMoved(spread, { do: 'fill', plate: 0 })
    const usual = theUsualSpread(village, save, spread, pots)!

    // 2. Do one thing: ask how each is packed
    const isNeat = [lazy, usual].map(each => isPackedNeatly(village, save, layingsOf(each)))

    // 3. Check: only the second, and it comes to what the page says it could be got down to
    expect(isNeat).toEqual([false, true])
    expect(quickest(village, save, spread, pots)).toBe(2)
    expect(layOut(village, save, layingsOf(usual)).boxes[0]!.isNeat).toBe(true)
  })

  it('is measured on the plates it is laid on, whatever size it was drawn for', () => {
    // 1. Set up: a dozen things for the large plate and the first box of five, each spread out for both sizes of printer
    const dozen = boxOf('box-2', Array.from({ length: 4 }, () => ['shower-bracket', 'letterbox-flap', 'radio-knob']).flat(), { isLarge: true, plastic: 'PLA' })
    const both: Save = { ...save, boxes: [pots, dozen], printers: [...printers(1), { id: 'large-1', kind: 'large', job: null }] }
    const spreads = [dozen, pots].flatMap(box => (['small', 'large'] as const).map(kind => ({ box, spread: spreadBox(village, both, kind, box) })))

    // 2. Do one thing: say how low each could be got, and lay each out the usual way for its plates
    const said = spreads.map(({ box, spread: each }) => quickest(village, both, each, box))
    const usual = spreads.map(({ box, spread: each }) => layingsOf(theUsualSpread(village, both, each, box)!))

    // 3. Check: every one of them can be done in what the page says, all of it on, and doing that is neat
    expect(usual.map(layings => layings.reduce((sum, { things }) => sum + Math.max(...things.map(({ block }) => block[2])), 0))).toEqual(said)
    expect(said[0]).toBeGreaterThan(said[1]!)
    expect(usual.map(layings => layings.flatMap(({ things }) => things).length)).toEqual([12, 12, 5, 5])
    expect(usual.map(layings => layOut(village, both, layings).boxes.filter(({ isNeat }) => isNeat).length)).toEqual([1, 1, 1, 1])
  })

  it('can be handed in with only some of it on, and the rest waits for another day', () => {
    // 1. Set up: two of the five on a plate
    const some = [0, 1].reduce((now, thing) => spreadMoved(now, { do: 'put', thing, plate: 0, x: 0, y: thing * 2 }), spread)

    // 2. Do one thing: lay it out
    const after = layOut(village, save, layingsOf(some))

    // 3. Check: one plate in the queue, the box still has three to see to, and nothing has gone missing
    expect(after.plates.map(({ things }) => things.length)).toEqual([2])
    expect(boxStage(after, after.boxes[0]!)).toBe('to-lay')
    expect(spreadBox(village, after, 'small', after.boxes[0]!).things).toHaveLength(3)
  })

  it('starts again with everything as it came', () => {
    // 1. Set up: two plates, with things turned over on both
    let messy = spreadMoved(spread, { do: 'turn', thing: 1 })
    messy = spreadMoved(messy, { do: 'fill', plate: 0 })

    // 2. Do one thing: clear them
    const after = spreadMoved(messy, { do: 'clear' })

    // 3. Check: just what there was to begin with
    expect(after).toEqual(spread)
  })
})

describe('a move that changes nothing', () => {
  it('gives back the very same plates', () => {
    // 1. Set up: nothing on yet, and everything on
    const all = spreadMoved(spread, { do: 'fill', plate: 0 })

    // 2. Do one thing: ask for another plate with nothing to go on it, clear what is clear, fill what is full, and lift what is not on
    const after = [spreadMoved(spread, { do: 'another' }), spreadMoved(all, { do: 'another' }), spreadMoved(spread, { do: 'clear' }), spreadMoved(all, { do: 'fill', plate: 0 }), spreadMoved(spread, { do: 'lift', thing: 0 })]

    // 3. Check: no difference at all, so nothing is drawn again
    expect(after.map((each, index) => each === [spread, all, spread, all, spread][index])).toEqual([true, true, true, true, true])
  })
})

describe('what else goes on a plate', () => {
  /** With a stall on the pier, and a letterbox to mend. */
  const busy: Save = { ...save, fitted: { ...save.fitted, ...fitted('stall-pegs') }, asked: ['radio-knob'], measured: ['radio-knob'] }
  const one = spreadMoved(spreadBox(village, busy, 'small', pots), { do: 'put', thing: 0, plate: 0, x: 0, y: 0 })

  it('is a repair, whatever it ought to be made in, and things for the stall in this plastic', () => {
    // 1. Set up: the same plate, before there is a stall and after
    const saves = [{ ...busy, fitted: save.fitted }, busy]

    // 2. Do one thing: ask what else there is
    const [before, after] = saves.map(each => whatElse(village, each, one, 0))

    // 3. Check: the knob both times, and only then what you make in this plastic
    expect([before!.repairs, after!.repairs].map(repairs => repairs.map(({ item }) => item))).toEqual([['radio-knob'], ['radio-knob']])
    expect(before!.forTheStall).toEqual([])
    expect(after!.forTheStall).toEqual(stallThings(village, busy, 'ASA'))
  })

  it('is not a repair that is on one of the plates already', () => {
    // 1. Set up: the knob for the letterbox on the first plate
    const [knob] = whatElse(village, busy, one, 0).repairs
    const withKnob = withOneMore(one, 0, knob!)

    // 2. Do one thing: ask what else there is, for that plate and for another
    const more = [0, 1].map(plate => whatElse(village, busy, { ...withKnob, plates: 2 }, plate).repairs)

    // 3. Check: it is on, and nobody is offered it twice
    expect(thingsOn(withKnob, 0).map(({ item }) => item)).toContain('radio-knob')
    expect(more).toEqual([[], []])
  })

  it('is never more for the stall than it could sell, over all of the plates', () => {
    // 1. Set up: room for three more on the stall, and two plates with a pot on each
    const nearly = { ...busy, stock: { 'dragon-eggs': village.rules.stall.sells - 3 } }
    const two = spreadMoved(spreadMoved(one, { do: 'another' }), { do: 'put', thing: 2, plate: 1, x: 0, y: 0 })

    // 2. Do one thing: fill the gaps on one, and then on the other
    const full = [0, 1].reduce((now, plate) => withGapsFilled(village, nearly, now, plate), two)

    // 3. Check: three things and no more, and all of it can go in the queue
    expect(full.things.filter(thing => thing.for === 'stall')).toHaveLength(3)
    expect(whyNotLay(village, nearly, layingsOf(full))).toBeNull()
  })

  it('is part of how quick it could be, when it is a repair that is thicker than the box', () => {
    // 1. Set up: a flat box, and a coin scoop that is two squares thick however it lies
    const flat = boxOf('box-1', ['cable-clips', 'cable-clips', 'cable-clips'])
    const waiting = { ...save, boxes: [flat], asked: ['coin-scoop'], measured: ['coin-scoop'] }
    const byItself = spreadMoved(spreadBox(village, waiting, 'small', flat), { do: 'fill', plate: 0 })
    const withScoop = withOneMore(byItself, 0, { item: 'coin-scoop', block: [3, 2, 2] })
    const offAgain = spreadMoved(withScoop, { do: 'lift', thing: withScoop.things.at(-1)!.id })

    // 2. Do one thing: ask what somebody good at this would get each down to
    const said = [byItself, withScoop, offAgain].map(each => quickest(village, waiting, each, flat))

    // 3. Check: one square, two while the scoop is on, and one again once it is off. Nobody is told of a time they cannot get
    expect(said).toEqual([1, 2, 1])
    expect(thingsOn(withScoop, 0)).toHaveLength(4)
  })

  it('goes where it takes no longer, turned if it has to be', () => {
    // 1. Set up: a row of handles, one square high, that leaves one column down the side
    const wall = [0, 1, 2, 3, 4].map(y => ({ item: 'gate-handle', for: 'box-1', block: [4, 1, 1] as Block, y }))
    const full = { ...spreadOut(village, busy, 'small', 'ASA', wall), things: wall.map(({ y, ...thing }, id) => ({ ...thing, id, now: thing.block, at: { plate: 0, x: 0, y } })) }

    // 2. Do one thing: add a handle, and then a pot that has nowhere to go
    const [handle, pot] = [['gate-handle', [4, 1, 1]], ['plant-pots', [2, 2, 2]]].map(([item, block]) => withOneMore(full, 0, { item: item as string, block: block as Block }).things.at(-1)!)

    // 3. Check: the handle is down the side, lying down, and the pot is beside the plate. Nobody ordered either, so neither is left over
    expect([handle!.now, handle!.at]).toEqual([[1, 4, 1], { plate: 0, x: 4, y: 0 }])
    expect(pot!.at).toBeNull()
    expect(leftOver({ ...full, things: [{ ...pot!, for: 'stall' }, { ...pot!, for: undefined }] })).toEqual([])
  })

  it('fills the gaps for the stall without making it take longer, and goes away again when it comes off', () => {
    // 1. Set up: one pot on the plate
    const height = Math.max(...thingsOn(one, 0).map(({ block }) => block[2]))

    // 2. Do one thing: fill the gaps, and then take one of them off again
    const full = withGapsFilled(village, busy, one, 0)
    const added = full.things.filter(thing => thing.for === 'stall')
    const after = spreadMoved(full, { do: 'lift', thing: added[0]!.id })

    // 3. Check: nothing is higher than the pot, and what came off is not left lying about
    expect(added.length).toBeGreaterThan(1)
    expect(Math.max(...thingsOn(full, 0).map(({ block }) => block[2]))).toBe(height)
    expect(after.things).toHaveLength(full.things.length - 1)
    expect(leftOver(after)).toEqual(leftOver(one))
  })

  it('takes something for the stall away when it is turned and there is no room for it that way round', () => {
    // 1. Set up: a pot on the plate, and every gap filled for the stall
    const full = withGapsFilled(village, busy, one, 0)
    const added = full.things.filter(thing => thing.for === 'stall')

    // 2. Do one thing: turn each of those, one at a time
    const turned = added.map(({ id }) => spreadMoved(full, { do: 'turn', thing: id }))

    // 3. Check: at least one had to come off, and none of them is ever left beside the plate, where it has no place
    expect(turned.some(({ things }) => things.length < full.things.length)).toBe(true)
    expect(turned.flatMap(({ things }) => things).filter(({ at, for: whoFor }) => !at && whoFor === 'stall')).toEqual([])
  })
})
