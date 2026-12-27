import type { Block } from '../src/rules/types'
import { createRng } from '@ld/utils/random/rng'
import { describe, expect, it } from 'vitest'
import { bestWay, filled, fitsAt, isLaidRight, laidOf, lowest, plateSkill, tallest, turned, waysRound } from '../src/bench'
import { find } from '../src/rules/items'
import { packLazily, packWell, totalHeight } from '../src/rules/packing'
import { village } from '../src/rules/village'
import { saveWith } from './save-with'

const things = (...blocks: Block[]) => blocks.map(block => ({ block }))

describe('the grid', () => {
  it('has six ways round for a block with three different sides, and fewer when two are the same', () => {
    // 1. Set up: a block with three different sides, one with two the same, and a cube
    const blocks: Block[] = [[3, 2, 1], [2, 2, 1], [2, 2, 2]]

    // 2. Do one thing: turn each until it is the way it started
    const turns = blocks.map((block) => {
      const seen: Block[] = [block]
      for (let now = turned(block, block); now.join() !== block.join(); now = turned(block, now))
        seen.push(now)
      return seen
    })

    // 3. Check: six, three and one, no two the same, and always the same amount of plastic
    expect(turns.map(seen => new Set(seen.map(way => way.join())).size)).toEqual([6, 3, 1])
    expect(turns.flat().map(([across, along, up]) => across * along * up)).toEqual([6, 6, 6, 6, 6, 6, 4, 4, 4, 8])
  })

  it('never lets a block go over another or off the edge, however it is turned', () => {
    // 1. Set up: a plate five across with a cube in one corner, and every way round of a three by two by one
    const others = [{ x: 0, y: 0, block: [2, 2, 2] as Block }]
    const ways = waysRound([3, 2, 1])

    // 2. Do one thing: try each of them on every square, and well off the plate on both sides
    const squares = Array.from({ length: 9 }, (_, index) => index - 2)
    const tries = ways.flatMap(block => squares.flatMap(x => squares.map(y => ({ x, y, block }))))
    const allowed = tries.filter(laid => fitsAt(5, others, laid))

    // 3. Check: whatever is allowed keeps every one of its squares on the plate and off the cube, and whatever is not does not
    const squaresOf = ({ x, y, block: [across, along] }: typeof tries[number]) => Array.from({ length: across * along }, (_, index) => [x + index % across, y + Math.floor(index / across)] as const)
    const isClear = (laid: typeof tries[number]) => squaresOf(laid).every(([x, y]) => x >= 0 && y >= 0 && x < 5 && y < 5 && (x > 1 || y > 1))
    expect(tries.map(isClear)).toEqual(tries.map(laid => allowed.includes(laid)))
    expect(allowed.length).toBeGreaterThan(20)
    expect(fitsAt(5, [], { x: 0.5, y: 0, block: [1, 1, 1] })).toBe(false)
  })
})

describe('packing a box', () => {
  const box = things([2, 2, 2], [3, 1, 1], [3, 2, 1], [4, 1, 1], [3, 2, 2], [2, 2, 1])

  it('gets everything on, both ways, with nothing over anything else', () => {
    // 1. Set up: a hundred boxes of between one and thirteen things, for each size of plate
    const kinds: Block[] = [[3, 1, 1], [4, 1, 1], [2, 2, 1], [3, 2, 1], [2, 2, 2], [3, 2, 2]]
    const boxes = Array.from({ length: 100 }, (_, seed) => {
      const dice = createRng(seed)
      return { seed, size: dice.pick([5, 6, 8]), things: things(...Array.from({ length: dice.int(1, 13) }, () => dice.pick(kinds))) }
    })

    // 2. Do one thing: pack each of them, the lazy way and well
    const packed = boxes.map(({ seed, size, things: all }) => ({ size, all, lazy: packLazily(size, all), well: packWell(size, all, createRng(seed)) }))

    // 3. Check: every piece is on once, a turn of what it was, and the good way is never the slower of the two
    const blocks = (plates: readonly (readonly { block: Block }[])[]) => plates.flat().map(({ block }) => block.toSorted().join()).toSorted()
    for (const { size, all, lazy, well } of packed) {
      expect([lazy, well].map(blocks)).toEqual([blocks([all]), blocks([all])])
      expect([...lazy, ...well].every(plate => plate.length > 0 && isLaidRight(size, plate))).toBe(true)
      expect(totalHeight(well)).toBeLessThanOrEqual(totalHeight(lazy))
    }
  })

  it('goes in order the lazy way, and never turns anything over', () => {
    // 1. Set up: six things, some of them tall
    const all = box

    // 2. Do one thing: pack them the lazy way
    const plates = packLazily(5, all)

    // 3. Check: the very order and the very way round they came in, so a tall one holds up the flat ones beside it
    expect(plates.flat().map(({ block }) => block)).toEqual(all.map(({ block }) => block))
    expect(plates.map(tallest)).toEqual([2, 2])
  })

  it('finds the same good way every time, for the same dice', () => {
    // 1. Set up: the same six things and the same dice, twice, and other dice
    const dice = [7, 7, 8]

    // 2. Do one thing: pack them well with each
    const [first, again, other] = dice.map(seed => packWell(5, box, createRng(seed)))

    // 3. Check: the same to the last square for the same dice. Other dice may lay it out another way, and it is no quicker
    expect(again).toEqual(first)
    expect(totalHeight(other!)).toBe(totalHeight(first!))
  })
})

/** The five that come as several pieces, and the lens gear. */
const IN_PIECES = ['hive-spacers', 'scarecrow-hand', 'hook-a-duck-rings', 'fair-organ-keys', 'star-map-pins', 'lens-gear']

describe('filling the plate, for a repair', () => {
  const save = saveWith()
  const begin = (id: string) => plateSkill.begin({ village, save, part: find(village, id) })

  it('can be done neatly for every one that asks for it, and the lazy way always gets everything on and is slower', () => {
    // 1. Set up: all six of them, with nothing on the plate
    const parts = IN_PIECES.map(id => ({ id, state: begin(id) }))

    // 2. Do one thing: lay each out the best way there is, and with "Fill it for me"
    const ways = parts.map(({ state }) => {
      const blocks = state.pieces.map(({ block }) => block)
      return { best: bestWay(state.size, blocks), lazy: laidOf(plateSkill.move(state, { do: 'fill' })), blocks }
    })

    // 3. Check: the best is as low as the thickest piece, and the lazy one is all there and stands higher
    for (const { best, lazy, blocks } of ways) {
      expect(tallest(best!)).toBe(lowest(blocks))
      expect(lazy).toHaveLength(blocks.length)
      expect(tallest(lazy)).toBeGreaterThan(lowest(blocks))
      // A plate of theirs never takes more than twice as long for not being bothered.
      expect(tallest(lazy)).toBeLessThanOrEqual(2 * lowest(blocks))
    }
    expect(village.parts.filter(({ plate }) => plate).map(({ id }) => id).toSorted()).toEqual(IN_PIECES.toSorted())
  })

  it('is neat with everything lying down, and prints just the same when it is not', () => {
    // 1. Set up: the star map pins, laid out the best way there is, and with "Fill it for me"
    const state = begin('star-map-pins')
    const best = bestWay(state.size, state.pieces.map(({ block }) => block))!
    const byHand = best.reduce((now, { x, y, block }, piece) => {
      let next = now
      while (next.pieces[piece]!.now.join() !== block.join())
        next = plateSkill.move(next, { do: 'turn', piece })
      return plateSkill.move(next, { do: 'put', piece, x, y })
    }, state)

    // 2. Do one thing: settle both, and one with a piece still beside the plate
    const [neat, lazy, short] = [byHand, plateSkill.move(state, { do: 'fill' }), plateSkill.move(byHand, { do: 'lift', piece: 0 })].map(each => plateSkill.move(each, { do: 'settle' }))

    // 3. Check: neat, fine, and not finished at all
    expect([neat, lazy, short].map(each => plateSkill.result(each!))).toEqual(['neat', 'fine', null])
  })

  it('turns a piece where it is, or in the nearest room to that, and puts it back beside the plate when there is none', () => {
    // 1. Set up: a piece in the far corner, by itself, then with one thing in its way, and then with others all round it
    const state = begin('fair-organ-keys')
    const inTheCorner = plateSkill.move(state, { do: 'put', piece: 0, x: 1, y: 4 })
    const crowded = [1, 2, 3].reduce((now, piece) => plateSkill.move(now, { do: 'put', piece, x: 0, y: piece }), inTheCorner)
    const nudged = ([{ do: 'turn', piece: 1 }, { do: 'put', piece: 1, x: 1, y: 0 }] as const).reduce(plateSkill.move, inTheCorner)

    // 2. Do one thing: turn it a quarter way round, each time
    const [free, along, stuck] = [inTheCorner, nudged, crowded].map(each => plateSkill.move(each, { do: 'turn', piece: 0 }).pieces[0]!)

    // 3. Check: moved in from the edge so that it fits, then beside the one in its way, and then nowhere, but turned all the same
    expect([free!.now, free!.at]).toEqual([[1, 4, 1], { x: 1, y: 1 }])
    expect([along!.now, along!.at]).toEqual([[1, 4, 1], { x: 0, y: 1 }])
    expect([stuck!.now, stuck!.at]).toEqual([[1, 4, 1], null])
  })

  it('does nothing for a move that cannot be made', () => {
    // 1. Set up: one piece on, one beside it, and a plate that is settled
    const state = plateSkill.move(begin('star-map-pins'), { do: 'put', piece: 0, x: 0, y: 0 })
    const settled = plateSkill.move(plateSkill.move(state, { do: 'fill' }), { do: 'settle' })

    // 2. Do one thing: put one on top of the other, off the edge and where it is, lift what is not there, and stir after it is settled
    const after = [
      plateSkill.move(state, { do: 'put', piece: 1, x: 1, y: 1 }),
      plateSkill.move(state, { do: 'put', piece: 1, x: 4, y: 0 }),
      plateSkill.move(state, { do: 'put', piece: 0, x: 0, y: 0 }),
      plateSkill.move(state, { do: 'lift', piece: 1 }),
      plateSkill.move(settled, { do: 'lift', piece: 0 }),
    ]

    // 3. Check: the very same plate, every time
    expect(after.map((each, index) => each === (index < 4 ? state : settled))).toEqual([true, true, true, true, true])
  })

  it('fills in round what you have put on already, and starts again when that leaves no room', () => {
    // 1. Set up: one piece where it should be, and one in the very middle, with all the rest still to go
    const state = begin('hook-a-duck-rings')
    const plates = [plateSkill.move(state, { do: 'put', piece: 0, x: 0, y: 0 }), plateSkill.move(state, { do: 'put', piece: 1, x: 2, y: 2 })]

    // 2. Do one thing: press "Fill it for me" on both
    const [round, afresh] = plates.map(each => plateSkill.move(each, { do: 'fill' }))

    // 3. Check: everything is on, both times, and what fitted is where you put it
    expect([round, afresh].map(each => each!.pieces.filter(({ at }) => !at).length)).toEqual([0, 0])
    expect(round!.pieces[0]!.at).toEqual({ x: 0, y: 0 })
    expect(filled(state.size, state.pieces.map(({ block }) => block))).not.toBeNull()
  })
})
