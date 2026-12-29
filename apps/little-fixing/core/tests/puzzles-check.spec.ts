import type { Board } from '../src/bench/boards'
import type { Drawing } from '../src/bench/drawing'
import type { Block, Part, Village } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { boards } from '../src/bench/boards'
import { drawings } from '../src/bench/shapes'
import { checkAnswer, checkBlocks, checkBoard, checkDrawing, checkVillage, villageWords } from '../src/check'
import { find } from '../src/rules/items'
import { village } from '../src/rules/village'

const roller = boards['belt-roller']!
const coupling = drawings['model-train-coupling']!
const board = (changes: Partial<Board>) => checkBoard({ ...roller, ...changes })
const drawing = (changes: Partial<Drawing>) => checkDrawing({ ...coupling, ...changes })
const part = (changes: Partial<Part>) => checkAnswer({ ...find(village, 'claw-finger'), ...changes })

describe('a part that asks for a skill', () => {
  it('is caught when it waits for something that is not there, has an answer it never asks for, or asks and has none', () => {
    // 1. Set up: a claw finger that is drawn from nothing, one with no board of pegs, one that only ever asks about the fit, and one that wants drawing as well
    const wrong: Partial<Part>[] = [{ skills: ['way', 'shape'], shape: 'a-claw' }, { skills: ['way', 'gears'], gears: 'a-claw' }, { skills: ['fit'] }, { skills: ['way', 'shape'] }]

    // 2. Do one thing: check each, and the real one
    const found = wrong.map(part)

    // 3. Check: one problem each, in words, and none with the real one
    expect(found).toEqual([
      ['Claw finger waits for a drawing called a-claw, which does not exist'],
      ['Claw finger waits for a board called a-claw, which does not exist'],
      ['Claw finger has an answer for “way”, and never asks for it'],
      ['Claw finger asks for “shape”, and has no answer'],
    ])
    expect(part({ skills: ['way'] })).toEqual([])
  })

  it('is asked about piece by piece as well', () => {
    // 1. Set up: the lens gear, and one where no piece is down for a drawing or for gears
    const gear = find(village, 'lens-gear')
    const few: Part = { ...gear, eachPiece: gear.eachPiece!.map(piece => piece.filter(skill => skill === 'way')) }

    // 2. Do one thing: check both
    const found = [gear, few].map(checkAnswer)

    // 3. Check: the real one asks for all three of its answers, and the other never asks for two
    expect(found).toEqual([[], ['Lens gear has an answer for “shape”, and never asks for it', 'Lens gear has an answer for “gears”, and never asks for it']])
  })

  it('is caught when it has two neat ways up', () => {
    // 1. Set up: one that is pulled along its length, and overhangs on its length too
    const both = { way: { pull: 'length', props: 'length' } } as const

    // 2. Do one thing: check it
    const found = part(both)

    // 3. Check: there would be two right answers, and it says so
    expect(found).toEqual(['Claw finger does not have one way up that is neat, one that is fine and one that snaps'])
  })
})

describe('a board of pegs', () => {
  it('is caught when it has no answer, two, a shorter one, or none that goes backwards', () => {
    // 1. Set up: a roller with nothing big enough in the tray, a dome wheel with a peg that one gear does it from, and a roller with no peg to go wrong on
    const dome = boards['dome-wheel']!
    const wrong: Board[] = [
      { ...roller, tray: [1, 2] },
      { ...dome, pegs: [...dome.pegs, { across: 6, down: 5 }] },
      { ...roller, pegs: roller.answer.map(({ across, down }) => ({ across, down })) },
    ]

    // 2. Do one thing: check each
    const found = wrong.map(checkBoard)

    // 3. Check: each is caught, in words, and the real ones are not
    expect(found).toEqual([
      ['The board belt-roller has an answer that its own pegs and tray cannot make', 'The board belt-roller is not turned the right way by the answer it was given'],
      ['The board dome-wheel has 2 right answers', 'The board dome-wheel has a shorter answer than the one it was given'],
      ['The board belt-roller cannot be made to go backwards'],
    ])
    expect([roller, dome].flatMap(checkBoard)).toEqual([])
  })

  it('is caught when a peg is off the edge, or a gear is too big for the page', () => {
    // 1. Set up: a peg ten across, and a gear four squares wide
    const wrong = [{ pegs: [...roller.pegs, { across: 10, down: 1 }] }, { tray: [1, 2, 3, 3, 4] }]

    // 2. Do one thing: check each
    const found = wrong.map(board)

    // 3. Check: the peg and the gear
    expect(found).toEqual([['The board belt-roller has a peg off the edge'], ['The board belt-roller has a gear there is no room for']])
  })
})

describe('a drawing', () => {
  it('is caught when it cannot be worked out, or would come out in bits', () => {
    // 1. Set up: numbers that do not match, two numbers gone, a loose square, a lopsided wheel, and a row too short
    const { rows } = coupling
    const smudge = (squares: (number | null)[]) => ({ clue: { kind: 'smudged', runs: 'across', whole: 9, parts: squares.map((size, index) => ({ name: `part ${index}`, squares: size })) } }) as Partial<Drawing>
    const wheel = drawings['suitcase-wheel']!
    const wrong = [
      drawing(smudge([3, null, 2])),
      drawing(smudge([2, null, null])),
      drawing({ rows: rows.with(9, '.........#') }),
      checkDrawing({ ...wheel, rows: wheel.rows.with(0, '..#####...') }),
      drawing({ rows: rows.with(9, '...') }),
    ]

    // 2. Do one thing: look for the problem in each
    const expected = [
      'The drawing model-train-coupling cannot be worked out from its clue',
      'The drawing model-train-coupling should have one number gone and no more',
      'The drawing model-train-coupling would come out in bits',
      'The drawing suitcase-wheel cannot be worked out from its clue',
      'The drawing model-train-coupling is not ten rows of ten dots and hashes',
    ]

    // 3. Check: each is caught, and the real one is not
    expect(wrong.map((problems, index) => problems.includes(expected[index]!))).toEqual(expected.map(() => true))
    expect(drawing({})).toEqual([])
  })
})

/** What the check of the blocks says about the village once some of the things in it are changed. */
function blocksWith(changes: Record<string, Partial<Part>>): string[] {
  const changed = <T extends { id: string }>(things: T[]) => things.map(thing => ({ ...thing, ...changes[thing.id] }))
  return checkBlocks({ ...village, parts: changed(village.parts), extras: changed(village.extras), everyday: changed(village.everyday) })
}

describe('a block for the plate', () => {
  it('is asked for on everything small: on the pegboard, off it, down the line and for a side quest', () => {
    // 1. Set up: a gate handle, some egg cups, a drum foot and a chess knight with none, and a big thing with one it has no use for
    const changes = { 'gate-handle': { block: undefined }, 'egg-cups': { block: undefined }, 'drum-foot': { block: undefined }, 'chess-knight': { block: undefined }, 'marrow-cradle': { block: [3, 3, 1] as Block } }

    // 2. Do one thing: check the village with those, and as it is
    const [found, asItIs] = [changes, {}].map(blocksWith)

    // 3. Check: all five, and nothing wrong with the real one
    expect(found.toSorted()).toEqual([
      'Drum foot is small enough to share a plate, and has no block to lay on one',
      'Egg cups is small enough to share a plate, and has no block to lay on one',
      'Gate handle is small enough to share a plate, and has no block to lay on one',
      'Knight is small enough to share a plate, and has no block to lay on one',
      'Marrow cradle is big and takes a whole plate, so it has no use for a block',
    ])
    expect(asItIs).toEqual([])
  })

  it('is caught when it is too big for a small plate, starts off on its end, or is not in whole squares', () => {
    // 1. Set up: a handle six squares long, a knob standing up, and pegs a square and a half across
    const changes = { 'gate-handle': { block: [6, 1, 1] as Block }, 'radio-knob': { block: [2, 1, 2] as Block }, 'shelf-pegs': { block: [3, 1.5, 1] as Block } }

    // 2. Do one thing: check them
    const found = blocksWith(changes)

    // 3. Check: each in its own words
    expect(found.toSorted()).toEqual([
      'Gate handle has a block too big for a plate 5 squares across',
      'Radio knob has a block that does not start off lying down',
      'Shelf pegs has a block that is not in whole squares',
    ])
  })

  it('is caught when a repair in pieces cannot be laid out well, or cannot be laid out badly', () => {
    // 1. Set up: pins that never all lie down, spacers that do it by themselves, keys nobody has cut up, and rings that never ask
    const changes: Record<string, Partial<Part>> = {
      'star-map-pins': { plate: [[4, 4, 1], [4, 4, 1]] },
      'hive-spacers': { plate: [[2, 2, 1], [2, 2, 1]] },
      'fair-organ-keys': { plate: undefined },
      'hook-a-duck-rings': { skills: ['layer'] },
    }

    // 2. Do one thing: check them
    const found = blocksWith(changes)

    // 3. Check: a problem for each, and two for the pins, which do not go on any other way
    expect(found.toSorted()).toEqual([
      'Fair organ keys asks for “plate”, and nobody has said what pieces it comes in',
      'Hive spacers has pieces that go on lying down by themselves, so there is nothing to work out',
      'Hook-a-duck rings comes in pieces for a plate, and never asks for it',
      'Star map pins has pieces that never all go on lying down',
    ])
  })
})

describe('the check of the whole village', () => {
  it('reads the bench as well, on the pegboard and off it', () => {
    // 1. Set up: a village where the claw finger has two neat ways up, and one more job, for the house, with no board of pegs
    const rail: Part = { ...find(village, 'gate-handle'), id: 'towel-rail', name: 'Towel rail', set: 'house', skills: ['gears'], gears: 'a-towel-rail' }
    const changed: Village = {
      ...village,
      parts: village.parts.map(one => one.id === 'claw-finger' ? { ...one, way: { pull: 'width', props: 'width' } } : one),
      extras: [...village.extras, rail],
    }

    // 2. Do one thing: check it all, and take away what it says about the real one
    const words = villageWords(village)
    const known = checkVillage(village, words)
    const news = checkVillage(changed, words).filter(problem => !known.includes(problem))

    // 3. Check: those two, that it has no words at all, or for when it droops or goes backwards, and nothing about the bench in the real village
    expect(news).toEqual([
      'Towel rail: nobody has written any words for it',
      'Towel rail has nothing to see when it droops',
      'Towel rail has nothing to see when it goes backwards',
      'Towel rail: nobody has said what happens when it goes backwards',
      'Claw finger does not have one way up that is neat, one that is fine and one that snaps',
      'Towel rail waits for a board called a-towel-rail, which does not exist',
    ])
    expect(known.filter(problem => /board|drawing|skill/.test(problem))).toEqual([])
  })
})
