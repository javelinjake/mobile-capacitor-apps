import type { Save, Tile } from '../src'
import { describe, expect, it } from 'vitest'
import { describe as describeRoom, isThere, labelFor, partWords, press, rooms, STALL_CLOSES, STALL_OPENS, targetOn, trail, village, walkTo, whoIsIn } from '../src'
import * as told from '../src/story/told'
import { everywhere, fitted, saveWith } from './save-with'

const { pier } = rooms
const SATURDAY = 6
const at = (changes: Partial<Save> = {}): Save => saveWith({ day: SATURDAY, minute: STALL_OPENS, open: everywhere, hasTicket: true, fitted: fitted('stall-pegs'), stock: { 'cup-hooks': 2 }, ...changes })
/** The front of the table, from its left end to its right. */
const table = [10, 11, 12, 13, 14].map((x): Tile => ({ x, y: 12 }))
const usedAt = (save: Save, tile: Tile) => targetOn(pier, save, tile, [])!
const customersOf = (save: Save) => pier.things.filter(thing => thing.id.startsWith('customer') && isThere(save, thing)).length

describe('the table on the pier', () => {
  it('is Bex’s, with an awning on it, from one end to the other until there are pegs', () => {
    // 1. Set up: a Monday, before anybody has said a word about a stall
    const save = at({ day: 8, fitted: fitted('gate-handle') })

    // 2. Do one thing: press A all along the front of it
    const said = table.map(tile => press(village, save, usedAt(save, tile), 0).says.map(({ words }) => words).join())
    const labels = table.map(tile => labelFor(village, save, usedAt(save, tile)))

    // 3. Check: it is the awning every time, and nobody calls it your stall
    expect(new Set(said)).toEqual(new Set([[partWords['stall-pegs']!.broken, told.toBeAsked[0]!.words].join()]))
    expect(new Set(labels)).toEqual(new Set(['Look at the awning']))
  })

  it('is your stall once the awning is up, but for the end with the pegs', () => {
    // 1. Set up: a Saturday evening with the pegs in
    const save = at()

    // 2. Do one thing: see what A would do all along the front of it
    const labels = table.map(tile => labelFor(village, save, usedAt(save, tile)))

    // 3. Check: two tiles to look at the awning from, and three to sell from
    expect(labels).toEqual(['Look at the awning', 'Look at the awning', 'Open the stall', 'Open the stall', 'Open the stall'])
  })

  it('takes you round to the pegs, and not to the stall, when it is the awning you want', () => {
    // 1. Set up: at the wrong end of the table, with a new set of pegs because the first has split
    const save = at({ day: 10, asked: ['stall-pegs'], fitted: { 'stall-pegs': { day: 1, plastic: 'PLA', pieces: 1 } }, carrying: [{ part: 'stall-pegs', plastic: 'ASA' }] })
    const from = { x: 16, y: 11 }

    // 2. Do one thing: tap the awning’s end of the table, and follow the footprints
    const walk = walkTo(pier, save, from, table[0]!, [])
    const steps = trail(village, save, { room: 'pier', at: from }, { room: 'pier', thing: 'stall-pegs' }, [])

    // 3. Check: both stop beside a tile where A fits them
    const { x, y } = walk.path.at(-1)!
    const facing = { up: { x, y: y - 1 }, down: { x, y: y + 1 }, left: { x: x - 1, y }, right: { x: x + 1, y } }[walk.turn!]
    expect(labelFor(village, save, usedAt(save, facing))).toBe('Fit the pegs')
    expect(steps).toEqual(walk.path)
  })

  it('tells somebody listening where the awning is, and not where the stall is', () => {
    // 1. Set up: in front of the middle of your stall
    const save = at({ day: 10 })

    // 2. Do one thing: listen, looking away from it
    const heard = describeRoom(pier, save, { x: 13, y: 13 }, 'down', [], null)

    // 3. Check: the stall is in front of you, and the awning is along to the left
    expect(heard).toContain('The stall is next to you, up.')
    expect(heard).toContain('The awning is two steps left and one up.')
  })
})

describe('the stall on a Saturday', () => {
  it('has people round it for exactly as long as you can open it, and Bex behind it from when it opens', () => {
    // 1. Set up: a full box, at four, a minute before it opens, as it does, a minute before it shuts, as it does, and packed up early
    const saves = [16 * 60, STALL_OPENS - 1, STALL_OPENS, STALL_CLOSES - 1, STALL_CLOSES].map(minute => at({ minute }))
    const packedUp = at({ minute: STALL_OPENS + 60, lastStall: SATURDAY })

    // 2. Do one thing: look at it each time, and see what A says
    const customers = [...saves, packedUp].map(customersOf)
    const opens = [...saves, packedUp].map(save => labelFor(village, save, usedAt(save, table[3]!)) === 'Open the stall')
    const bex = saves.slice(0, 3).map(save => whoIsIn(village, save, 'pier').some(({ who }) => who === 'Bex'))

    // 3. Check: the picture and the button agree, and nobody is there an hour early
    expect(opens).toEqual([false, false, true, true, false, false])
    expect(customers).toEqual([0, 0, 3, 3, 0, 0])
    expect(bex).toEqual([false, false, true])
  })

  it('has nobody picking things up off a table with nothing on it', () => {
    // 1. Set up: a Saturday evening, and nothing in the box
    const save = at({ stock: {} })

    // 2. Do one thing: look for customers
    const customers = customersOf(save)

    // 3. Check: there are none, and Bex is there with her cloth all the same
    expect(customers).toBe(0)
    expect(whoIsIn(village, save, 'pier').map(({ who }) => who)).toContain('Bex')
  })
})

describe('number seven', () => {
  it('has no queue on the day she is mended, and does not say she has', () => {
    // 1. Set up: her corner went on this morning
    const save = at({ fitted: { 'dodgem-corner': { day: SATURDAY, plastic: 'TPU', pieces: 1 } } })
    const queue = pier.things.find(({ id }) => id === 'queue')!

    // 2. Do one thing: look at her
    const says = press(village, save, usedAt(save, { x: 44, y: 10 }), 0).says.map(({ words }) => words).join()

    // 3. Check: nobody is waiting, today or in the words, and tomorrow somebody is
    expect(isThere(save, queue)).toBe(false)
    expect(says).toBe(partWords['dodgem-corner']!.mended)
    expect(says).not.toMatch(/queue/)
    expect(isThere({ ...save, day: SATURDAY + 1 }, queue)).toBe(true)
  })
})
