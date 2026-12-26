import { describe, expect, it } from 'vitest'
import { bentAloud, boardAloud, clueAloud, layAloud, pegAloud, rowAloud, tooCloseAloud, touchingAloud, turningAloud, wrongAloud } from '../src/bench/aloud'
import { boards } from '../src/bench/boards'
import { gearsSkill, onThePegs } from '../src/bench/gears'
import { drawings } from '../src/bench/shapes'
import { find } from '../src/rules/items'
import { village } from '../src/rules/village'
import { playing } from './bench-start'

describe('what a screen reader is told at the bench', () => {
  it('says what a gear touches as it goes on, since anybody looking can see that', () => {
    // 1. Set up: the ferry winder, with its whole answer on
    const board = boards['ferry-winder']!
    const state = { board, on: board.answer }

    // 2. Do one thing: ask about the first of them, and about a small one on a peg by itself
    const words = [touchingAloud(state, board.answer[0]!), touchingAloud({ board, on: [] }, { across: 6, down: 1, size: 1 })]

    // 3. Check: the gear before it and the gear after it, and nothing at all
    expect(words).toEqual(['It touches the gear at 1 across, 2 down and the gear at 8 across, 2 down.', 'It doesn’t touch anything.'])
  })

  it('has the rows of a drawing as numbers', () => {
    // 1. Set up: a row with one run, one with two, one with a single square, an empty one, and one that broke off
    const rows = ['.###......', '####..#...', '....#.....', '..........', '??????????']

    // 2. Do one thing: read them out
    const words = rows.map(rowAloud)

    // 3. Check: counted from one, the way you would say it
    expect(words).toEqual([
      'Row 1: squares 2 to 4 are there.',
      'Row 2: squares 1 to 4 and 7 are there.',
      'Row 3: square 5 is there.',
      'Row 4: nothing there.',
      'Row 5: gone.',
    ])
  })

  it('has everything each clue shows, and not the number that has gone', () => {
    // 1. Set up: one of each kind, and a smudged one whose sizes run down the page
    const [half, photograph, smudged, down] = ['guards-whistle', 'hello-letter', 'model-train-coupling', 'loom-reed'].map(id => drawings[id]!)

    // 2. Do one thing: read out what there is to go on
    const words = [half!, photograph!, smudged!, down!].map(clueAloud)

    // 3. Check: which half, how big the hat is, and every length but the one under the smudge
    expect(words[0]!.slice(0, 4)).toEqual([
      'The top half of the whistle is still there. The other half has gone.',
      'It was the same on both sides, like something in a mirror.',
      'Row 1: nothing there.',
      'Row 2: squares 5 to 7 are there.',
    ])
    expect(words[1]!.slice(0, 3)).toEqual([
      'An old photograph of the letter, with Arthur’s hat beside it.',
      'In the photograph Arthur’s hat is 1 square across. A real one is 2 squares.',
      'Row 1: squares 1 and 5 are there.',
    ])
    expect(words[2]).toEqual([
      'A drawing of the coupling, with a smudge on it. All of it is 9 squares across, starting at square 1.',
      'The plate: 2 squares across. It fills rows 3 to 8.',
      'The bar: the number has gone. It fills rows 5 to 6.',
      'The hook: 2 squares across. It fills rows 2 to 6.',
    ])
    expect(words[3]!.slice(0, 3)).toEqual([
      'A drawing of the reed, with a smudge on it. All of it is 10 rows, starting at row 1.',
      'The top bar: 2 rows. It fills squares 1 to 10 of each.',
      'The teeth: the number has gone. It fills squares 1, 4, 7 and 10 of each.',
    ])
  })

  it('says how many squares are wrong', () => {
    // 1. Set up: not held up yet, then three times with fewer wrong
    const held = [null, 12, 1, 0]

    // 2. Do one thing: read each out
    const words = held.map(wrong => wrongAloud({ wrong }))

    // 3. Check: nothing, some, one and none
    expect(words).toEqual(['', '12 squares are wrong.', '1 square is wrong.', 'Every square is right.'])
  })

  it('says how a part is lying, what it gets pulled along and whether it needs props', () => {
    // 1. Set up: the signal lever cap
    const facts = find(village, 'signal-lever-cap').way!

    // 2. Do one thing: lay it two ways, and bend one of each
    const words = [layAloud(facts, 'side'), layAloud(facts, 'flat'), bentAloud(facts, 'side'), bentAloud(facts, 'flat')]

    // 3. Check: what there is to see, and what happened, but not which way is right until it is bent
    expect(words).toEqual([
      'On its side. The layers are stacked along its width. It gets pulled along its height. It overhangs, so it needs props.',
      'Flat. The layers are stacked along its height. It gets pulled along its height. It needs no props.',
      'On its side: you bend one. It holds.',
      'Flat: you bend one. Ping. It snaps between the layers.',
    ])
  })

  it('has pegs as places, and says which way everything turns', () => {
    // 1. Set up: the belt roller, with one gear on that sends it backwards
    const board = boards['belt-roller']!
    const start = onThePegs(board)
    const after = playing(gearsSkill.move, start, [{ do: 'put', peg: { across: 5, down: 1 }, size: 3 }, { do: 'take', peg: { across: 5, down: 1 } }, { do: 'put', peg: { across: 2, down: 5 }, size: 2 }, { do: 'turn' }])

    // 2. Do one thing: read out the board, two pegs, one that will not go on, and the turning
    const words = [boardAloud(start), [pegAloud(after, { across: 2, down: 5 }), pegAloud(after, { across: 4, down: 3 }), tooCloseAloud(board.turns)], turningAloud(board, after.turned!)]

    // 3. Check: enough to play it with your eyes shut
    expect(words).toEqual([
      [
        'The motor turns the gear at 2 across, 1 down. It’s size 2, and it goes clockwise.',
        'The roller is on the gear at 7 across, 1 down. It’s size 1, and it ought to go anticlockwise.',
        'Two gears touch when, from middle to middle, they are as far apart as their two sizes added up.',
        'In the tray: gears of size 1, 2, 3 and 3.',
      ],
      ['Peg 2 across, 5 down: a gear of size 2.', 'Peg 4 across, 3 down: empty.', 'That won’t go on. It’s too close to the gear at 2 across, 1 down.'],
      ['The gear at 2 across, 1 down goes clockwise.', 'The gear at 2 across, 5 down goes anticlockwise.', 'The roller doesn’t move. Nothing reaches it.'],
    ])
  })
})
