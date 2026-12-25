import type { Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { gears } from '../src/bench/gears'
import { asPiece, lensPieces, pieceToMake, pieceUses } from '../src/bench/lens-pieces'
import { shape } from '../src/bench/shape'
import { way } from '../src/bench/way'
import { find } from '../src/rules/items'
import { village } from '../src/rules/village'
import { saveWith } from './save-with'

const gear = find(village, 'lens-gear')
const eight = Array.from({ length: 8 }, (_, index) => index + 1)
/** This many in, and this many more printed and on the shelf. */
const havingFitted = (pieces: number, onTheShelf = 0): Save => saveWith({
  asked: ['lens-gear'],
  measured: ['lens-gear'],
  fitted: pieces > 0 ? { 'lens-gear': { day: 48, plastic: 'Nylon', pieces } } : {},
  shelf: Array.from({ length: onTheShelf }, () => ({ part: 'lens-gear', plastic: 'Nylon' })),
})

describe('the lens gear', () => {
  it('asks for one thing you have learnt with each piece, in order, and for nothing with the last', () => {
    // 1. Set up: its eight pieces
    const pieces = eight

    // 2. Do one thing: ask what each one uses
    const uses = pieces.map(pieceUses)

    // 3. Check: the plastic, the six skills, and then you just put it in
    expect(lensPieces).toHaveLength(gear.pieces!)
    expect(uses).toEqual(['plastic', 'layer', 'fit', 'plate', 'way', 'shape', 'gears', null])
  })

  it('goes to the bench as an ordinary part with only that skill in it', () => {
    // 1. Set up: the gear as each piece asks to be made
    const parts = eight.map(piece => asPiece(gear, piece))

    // 2. Do one thing: look at the skills, and do the last three at the bench
    const skills = parts.map(part => part.skills)
    const start = (piece: number) => ({ village, save: havingFitted(piece - 1), part: parts[piece - 1]! })
    const results = [
      way.result(way.move(way.begin(start(5)), { kind: 'usual' })),
      shape.result(shape.move(shape.begin(start(6)), { kind: 'usual' })),
      gears.result(gears.move(gears.begin(start(7)), { kind: 'usual' })),
    ]

    // 3. Check: one skill at most, everything it needs is there, and no piece has an answer to another’s question
    expect(skills).toEqual([[], ['layer'], ['fit'], ['plate'], ['way'], ['shape'], ['gears'], []])
    expect(results).toEqual(['neat', 'neat', 'neat'])
    expect([parts[2]!.fit, parts[3]!.block, parts[7]!.way]).toEqual(['turns', [4, 2, 2], undefined])
  })

  it('counts the pieces that are in and the ones on their way', () => {
    // 1. Set up: none in, three in, three in and one printed, and all but one
    const saves = [havingFitted(0), havingFitted(3), havingFitted(3, 1), havingFitted(7)]

    // 2. Do one thing: ask which piece the next print is
    const next = saves.map(save => pieceToMake(village, save, gear))

    // 3. Check: the first, the fourth, the fifth and the eighth
    expect(next).toEqual([1, 4, 5, 8])
  })

  it('is the only thing that comes in pieces, so nothing else is changed by this', () => {
    // 1. Set up: the gate handle
    const handle = find(village, 'gate-handle')

    // 2. Do one thing: ask for its fifth piece
    const part = asPiece(handle, 5)

    // 3. Check: the very same part
    expect(part).toBe(handle)
  })
})
