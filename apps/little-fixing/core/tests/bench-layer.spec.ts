import type { LayerState } from '../src'
import { describe, expect, it } from 'vitest'
import { bedOf, cornersSkill, find, heightOf, isGoodLine, LAST_TURN, LAYER, LAYER_STEPS, layerDone, layerSkill, loseLayer, mostlyOff, steadyHand, toSettle, village } from '../src'
import { saveWith } from './save-with'

const atThePrinter = saveWith({ day: 2, asked: ['letterbox-flap'], measured: ['letterbox-flap'], skills: { layer: 0 } })
const start = { village, save: atThePrinter, part: find(village, 'letterbox-flap'), printer: 'printer-1' }
/** A frame of a game that draws sixty of them a second. */
const FRAME = 1000 / 60

/** Plays a whole line, holding whenever this says to. */
function playLine(isHeld: (state: LayerState) => boolean, state = layerSkill.begin(start)): LayerState {
  let line = layerSkill.move(state, { ms: FRAME, isHeld: true })
  while (layerSkill.result(line) === null)
    line = layerSkill.move(line, { ms: FRAME, isHeld: isHeld(line) })
  return line
}
/** A finished line with this many good steps in every hundred. */
function lineWith(good: number): LayerState {
  const line = Array.from({ length: LAYER_STEPS }, (_, step) => step % 100 < good ? LAYER.rightGap : 0)
  return { ...layerSkill.begin(start), line }
}

describe('the bed', () => {
  it('is the same shape however often you try, and another one on another printer or another day', () => {
    // 1. Set up: a printer today, the same again, the one beside it, and the first one tomorrow
    const beds = [bedOf(atThePrinter, 'printer-1'), bedOf(atThePrinter, 'printer-1'), bedOf(atThePrinter, 'printer-2'), bedOf({ ...atThePrinter, day: 3 }, 'printer-1')]

    // 2. Do one thing: compare them
    const [today, again, beside, tomorrow] = beds

    // 3. Check: five heights, and only the first two the same
    expect(today).toHaveLength(5)
    expect(again).toEqual(today)
    expect(beside).not.toEqual(today)
    expect(tomorrow).not.toEqual(today)
  })
})

describe('the first layer', () => {
  it('is neat at 70 in a hundred, fine at 69 and at 40, and a nest at 39', () => {
    // 1. Set up: finished lines, by how much of each is the right thickness
    const lines = [100, 70, 69, 40, 39, 0].map(lineWith)

    // 2. Do one thing: see what each comes to
    const results = lines.map(layerSkill.result)

    // 3. Check: right on the two edges
    expect(results).toEqual(['neat', 'neat', 'fine', 'fine', 'lost', 'lost'])
  })

  it('is too low under the band and too high over it, and right on both edges of it', () => {
    // 1. Set up: lines as thick as the edges of the band, and a hair past each
    const [least, most] = [LAYER.rightGap - LAYER.bandEitherSide, LAYER.rightGap + LAYER.bandEitherSide]

    // 2. Do one thing: ask what to call out about each
    const heights = [0, least - 0.1, least, most, most + 0.1, LAYER.nozzleHighest].map(heightOf)

    // 3. Check: low, right and high, and right is just what counts as good
    expect(heights).toEqual(['low', 'low', 'right', 'right', 'high', 'high'])
    expect([least - 0.1, least, most, most + 0.1].map(isGoodLine)).toEqual([false, true, true, false])
  })

  it('can say which way a nest went wrong: whichever it was for longer', () => {
    // 1. Set up: lines that were low for a bit more than they were high, and the other way about
    const [low, right, high] = [0, LAYER.rightGap, LAYER.nozzleHighest]
    const lines = [[low, low, right, right, right, high], [low, high, high]].map(line => ({ line }))

    // 2. Do one thing: ask about each
    const off = lines.map(mostlyOff)

    // 3. Check: however much of it was right
    expect(off).toEqual(['low', 'high'])
  })

  it('comes out neat for a steady hand, on any printer and any day', () => {
    // 1. Set up: thirty different beds
    const pages = Array.from({ length: 30 }, (_, day) => layerSkill.begin({ ...start, save: { ...atThePrinter, day: day + 1 } }))

    // 2. Do one thing: hold when it is too high and let go when it is too low
    const results = pages.map(page => layerSkill.result(playLine(steadyHand, page)))

    // 3. Check: there is no bed that cannot be done
    expect(new Set(results)).toEqual(new Set(['neat']))
  })

  it('is a nest for somebody who never lets go, and for somebody who never holds again', () => {
    // 1. Set up: the two ways of not trying
    const ways = [() => true, () => false]

    // 2. Do one thing: play a line each way
    const results = ways.map(way => layerSkill.result(playLine(way)))

    // 3. Check: squashed flat, and laid on thin air
    expect(results).toEqual(['lost', 'lost'])
  })

  it('has a way to go drawn on it the first time and after four neat ones, and not in between', () => {
    // 1. Set up: somebody who has never laid one, and people with none, three, four and nine neat ones behind them
    const skills = [{}, { layer: 0 }, { layer: 3 }, { layer: 4 }, { layer: 9 }]

    // 2. Do one thing: open the line and the corners for each of them
    const shown = [layerSkill, cornersSkill].map(({ begin }) => skills.map(known => begin({ ...start, save: { ...atThePrinter, skills: known } }).isShown))

    // 3. Check: the same for both
    expect(shown).toEqual([[true, false, false, true, true], [true, false, false, true, true]])
  })

  it('never puts the nozzle through the bed, or up out of sight', () => {
    // 1. Set up: somebody who never lets go, and somebody who taps once
    const [low, high] = [() => true, () => false]

    // 2. Do one thing: play a whole line each way
    const [scraped, dropped] = [playLine(low), playLine(high)]

    // 3. Check: it is on the bed at the lowest, and still in the picture at the highest
    expect(Math.min(...scraped.line)).toBe(0)
    expect(dropped.nozzle).toBe(LAYER.nozzleHighest)
  })

  it('waits for you to begin, and takes eight seconds from there', () => {
    // 1. Set up: the page, which has been open for a minute with nobody touching it
    const page = layerSkill.begin(start)
    const untouched = Array.from({ length: 60 * 60 }).reduce<LayerState>(state => layerSkill.move(state, { ms: FRAME, isHeld: false }), page)

    // 2. Do one thing: hold, and count the seconds until it is done
    let line = untouched
    let ms = 0
    for (; layerSkill.result(line) === null; ms += FRAME)
      line = layerSkill.move(line, { ms: FRAME, isHeld: true })

    // 3. Check: nothing had happened, and then eight seconds, to a frame
    expect(untouched).toBe(page)
    expect(Math.abs(ms - 8000)).toBeLessThan(2 * FRAME)
    expect(layerDone(line)).toBe(1)
  })

  it('does not run on without you when the phone stops for a while', () => {
    // 1. Set up: half a second in
    const begun = layerSkill.move(layerSkill.begin(start), { ms: 100, isHeld: true })

    // 2. Do one thing: come back from a phone call five minutes later
    const after = layerSkill.move(begun, { ms: 5 * 60 * 1000, isHeld: false })

    // 3. Check: a tenth of a second has gone by, and no more
    expect(after.line.length - begun.line.length).toBe(5)
  })

  it('comes out the same however many frames a second the phone draws', () => {
    // 1. Set up: the same presses, half a second at a time, on a quick phone and a slow one
    const presses = Array.from({ length: 16 }, (_, index) => index % 2 === 0)
    const play = (ms: number) => presses.reduce((state, isHeld) => Array.from({ length: 500 / ms }).reduce<LayerState>(now => layerSkill.move(now, { ms, isHeld }), state), layerSkill.begin(start))

    // 2. Do one thing: play it on both
    const [quick, slow] = [play(10), play(50)]

    // 3. Check: the same line, to the last step
    expect(quick.line).toEqual(slow.line)
    expect(quick.line.some(isGoodLine)).toBe(true)
  })

  it('takes that print’s plastic when it is lost, and never the job', () => {
    // 1. Set up: a flap about to go on, in ASA, and a gear that takes three times as much
    const gear = saveWith({ asked: ['big-wheel-gear'], measured: ['big-wheel-gear'], spools: { PLA: 0, PETG: 0, TPU: 0, ASA: 0, Nylon: 4 } })

    // 2. Do one thing: lose the first layer of each
    const [flap, big] = [loseLayer(village, atThePrinter, 'letterbox-flap', 'ASA'), loseLayer(village, gear, 'big-wheel-gear', 'Nylon')]

    // 3. Check: the plastic is the only thing that has changed, and it is still to do
    expect(flap).toEqual({ ...atThePrinter, spools: { ...atThePrinter.spools, ASA: atThePrinter.spools.ASA - 1 } })
    expect(big.spools.Nylon).toBe(1)
    expect(toSettle(village, flap, 'letterbox-flap', 'printer-1')).toEqual(['layer'])
  })
})

describe('a nest there is no plastic for, or no job', () => {
  it('takes nothing, and never leaves you owing', () => {
    // 1. Set up: a flap with no ASA left, and one nobody has asked for
    const saves = [{ ...atThePrinter, spools: { ...atThePrinter.spools, ASA: 0 } }, { ...atThePrinter, asked: [] }]

    // 2. Do one thing: lose the first layer of each
    const after = saves.map(save => loseLayer(village, save, 'letterbox-flap', 'ASA'))

    // 3. Check: the very same saves
    expect(after.map((save, index) => save === saves[index])).toEqual([true, true])
  })
})

describe('doing the corners instead', () => {
  it('is neat when the paper drags at all four, with no clock in it anywhere', () => {
    // 1. Set up: the page, where every knob has some way to go
    const page = cornersSkill.begin(start)
    const turnAll = (state: typeof page, by: number) => state.corners.reduce((now, { right }, corner) => cornersSkill.move(now, { do: 'turn', corner, to: Math.min(right + by, LAST_TURN) }), state)

    // 2. Do one thing: turn each until it drags, and settle it
    const done = cornersSkill.move(turnAll(page, 0), { do: 'settle' })

    // 3. Check: neat, and only fine if you settle for how they were
    expect(page.corners.every(({ at, right }) => at !== right)).toBe(true)
    expect(cornersSkill.result(done)).toBe('neat')
    expect(cornersSkill.result(cornersSkill.move(page, { do: 'settle' }))).toBe('fine')
    expect(cornersSkill.result(page)).toBeNull()
  })

  it('never has a corner that is right already, and one that is wrong is enough for it not to be neat', () => {
    // 1. Set up: the page on a hundred different days, and one of them with all but the last corner turned
    const days = Array.from({ length: 100 }, (_, day) => cornersSkill.begin({ ...start, save: { ...atThePrinter, day: day + 1 } }))
    const three = days[0]!.corners.slice(0, -1).reduce((now, { right }, corner) => cornersSkill.move(now, { do: 'turn', corner, to: right }), days[0]!)

    // 2. Do one thing: settle for three out of four
    const result = cornersSkill.result(cornersSkill.move(three, { do: 'settle' }))

    // 3. Check: there was something to do at every corner of every one, and three is only fine
    expect(days.flatMap(({ corners }) => corners).filter(({ at, right }) => at === right)).toEqual([])
    expect(result).toBe('fine')
  })

  it('is the same four corners if you leave and come back, and shows you the right ones the first time', () => {
    // 1. Set up: somebody who has met it, and somebody who has not
    const again = cornersSkill.begin(start)
    const first = cornersSkill.begin({ ...start, save: { ...atThePrinter, skills: {} } })

    // 2. Do one thing: open it once more
    const page = cornersSkill.begin(start)

    // 3. Check: the same places, marked only for the newcomer
    expect(page).toEqual(again)
    expect(first.corners).toEqual(page.corners)
    expect([page.isShown, first.isShown]).toEqual([false, true])
  })

  it('takes no notice of a knob that is not there, or a turn that goes nowhere', () => {
    // 1. Set up: the page
    const page = cornersSkill.begin(start)

    // 2. Do one thing: turn a fifth knob, turn one too far, and turn one to where it is
    const moves = [{ corner: 4, to: 1 }, { corner: 0, to: LAST_TURN + 1 }, { corner: 0, to: page.corners[0]!.at }]
    const after = moves.map(move => cornersSkill.move(page, { do: 'turn', ...move }))

    // 3. Check: the very same page each time
    expect(after.every(state => state === page)).toBe(true)
  })
})
