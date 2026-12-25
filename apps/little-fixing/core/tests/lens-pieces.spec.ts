import type { Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { gearsSkill } from '../src/bench/gears'
import { lensPieces, pieceToMake, pieceUses } from '../src/bench/lens-pieces'
import { shapeSkill } from '../src/bench/shape'
import { rightLay, waySkill } from '../src/bench/way'
import { find } from '../src/rules/items'
import { village } from '../src/rules/village'
import { saveWith } from './save-with'

const gear = find(village, 'lens-gear')
const eight = Array.from({ length: 8 }, (_, index) => index + 1)
/** This many in, and this many more printed and on the shelf. */
function havingFitted(pieces: number, onTheShelf = 0): Save {
  return saveWith({
    asked: ['lens-gear'],
    measured: ['lens-gear'],
    fitted: pieces > 0 ? { 'lens-gear': { day: 48, plastic: 'Nylon', pieces } } : {},
    shelf: Array.from({ length: onTheShelf }, () => ({ part: 'lens-gear', plastic: 'Nylon' })),
  })
}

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

  it('has a way up, a drawing and a board of pegs for the pieces that ask for them', () => {
    // 1. Set up: the bench, with the lens gear on it
    const start = { village, save: havingFitted(4), part: gear }

    // 2. Do one thing: sit down to the fifth piece, the sixth and the seventh
    const [fifth, sixth, seventh] = [waySkill.begin(start), shapeSkill.begin(start), gearsSkill.begin(start)]

    // 3. Check: it stands up, it is the corner that never turned up, and the last thing it turns is the lens
    expect(rightLay(fifth.way)).toBe('standing')
    expect(sixth.drawing.name).toBe('the corner')
    expect(seventh.board.thing).toBe('the lens')
  })

  it('counts the pieces that are in and the ones on their way', () => {
    // 1. Set up: none in, three in, three in and one printed, and all but one
    const saves = [havingFitted(0), havingFitted(3), havingFitted(3, 1), havingFitted(7)]

    // 2. Do one thing: ask which piece the next print is
    const next = saves.map(save => pieceToMake(village, save, gear))

    // 3. Check: the first, the fourth, the fifth and the eighth
    expect(next).toEqual([1, 4, 5, 8])
  })
})
