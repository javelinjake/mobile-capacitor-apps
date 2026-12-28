import type { ShapeMove, Square } from '../src/bench/shape'
import { describe, expect, it } from 'vitest'
import { ACROSS, isInOnePiece, shownOf, THERE, underTheSmudge, workOut } from '../src/bench/drawing'
import { makeDrawing, makeHalf } from '../src/bench/drawing-maker'
import { countWrong, isYours, litSquares, onTheMat, shapeSkill } from '../src/bench/shape'
import { drawings } from '../src/bench/shapes'
import { isFromAway } from '../src/rules/away'
import { everyPart } from '../src/rules/items'
import { village } from '../src/rules/village'
import { atTheBench, playing } from './bench-start'

const all = Object.values(drawings)
const SQUARES: Square[] = Array.from({ length: ACROSS * ACROSS }, (_, index) => ({ across: index % ACROSS, down: Math.floor(index / ACROSS) }))
const isDrawn = (rows: string[], { across, down }: Square) => rows[down]![across] === THERE
const just = (square: Square, isThere: boolean): ShapeMove => ({ do: 'draw', from: square, to: square, isThere })

/** Drawn a square at a time, all but the last few of the ones that can be got wrong. */
function drawnWith(id: string, wrong: number) {
  const start = onTheMat(drawings[id]!)
  const yours = SQUARES.filter(square => isYours(start, square))
  return playing(shapeSkill.move, start, yours.map((square, index) => just(square, isDrawn(start.drawing.rows, square) !== (index < wrong))))
}

describe('drawing one that has gone', () => {
  it('is neat with every square right, fine with two wrong, and sticks out with three', () => {
    // 1. Set up: a coupling drawn four times, with none, one, two and three squares wrong
    const drawn = [0, 1, 2, 3].map(wrong => drawnWith('model-train-coupling', wrong))

    // 2. Do one thing: print each
    const results = drawn.map(state => shapeSkill.result(shapeSkill.move(state, { do: 'settle' })))

    // 3. Check: two is the most you get away with
    expect(results).toEqual(['neat', 'fine', 'fine', 'sticks-out'])
  })

  it('is right wherever on the paper you drew it, from a sketch or a photograph', () => {
    // 1. Set up: the coupling and the latch, right in every square but one square over, and the same with one square rubbed out
    const over = ['model-train-coupling', 'picnic-box-latch'].map((id) => {
      const { rows } = drawings[id]!
      const squares = SQUARES.filter(({ across, down }) => rows[down]?.[across - 1] === THERE)
      const [whole, almost] = [squares, squares.slice(1)].map(some => playing(shapeSkill.move, onTheMat(drawings[id]!), some.map(square => just(square, true))))
      return { whole: whole!, almost: almost!, missing: squares[0]! }
    })

    // 2. Do one thing: hold them all up, and look at what is lit for somebody who has a feel for it
    const wrong = over.map(({ whole, almost }) => [whole, almost].map(countWrong))
    const lit = over.map(({ whole, almost }) => [whole, almost].map(state => litSquares(state, 'hint').map(({ down }) => down)))

    // 3. Check: nothing is wrong with the whole ones. The others want their one square, in the row where you would look for it
    expect(wrong).toEqual([[0, 1], [0, 1]])
    expect(lit.map(([whole]) => whole)).toEqual([[], []])
    expect(lit.map(([, almost]) => [...new Set(almost)])).toEqual(over.map(({ missing }) => [missing.down]))
    expect(over.map(({ whole }) => shapeSkill.result(shapeSkill.move(whole, { do: 'settle' })))).toEqual(['neat', 'neat'])
  })

  it('goes in one place only when half of it is there already, and counts every square that is not in it', () => {
    // 1. Set up: a whistle with room above it and below it, and its other half drawn a row too low
    const start = onTheMat(drawings['guards-whistle']!)
    const { rows } = start.drawing
    const yours = SQUARES.filter(square => isYours(start, square))
    const over = playing(shapeSkill.move, start, yours.map(square => just(square, rows[square.down - 1]?.[square.across] === THERE)))

    // 2. Do one thing: hold it up
    const wrong = countWrong(over)

    // 3. Check: each square of yours that should be the other way, and a bit would stick out
    expect(wrong).toBe(yours.filter(({ across, down }) => over.rows[down]![across] !== rows[down]![across]).length)
    expect(shapeSkill.result(shapeSkill.move(over, { do: 'settle' }))).toBe('sticks-out')
  })

  it('says how many squares are wrong when you hold it up, and never which', () => {
    // 1. Set up: the same wheel with two squares wrong at the top, and with two wrong at the bottom
    const right = drawnWith('suitcase-wheel', 0)
    const yours = SQUARES.filter(square => isYours(right, square))
    const [top, bottom] = [yours.slice(0, 2), yours.slice(-2)].map(squares => playing(shapeSkill.move, right, squares.map(square => just(square, !isDrawn(right.rows, square)))))

    // 2. Do one thing: hold each up
    const held = [top!, bottom!].map(state => shapeSkill.move(state, { do: 'hold-up' }))

    // 3. Check: two, both times. All that is new is the number, and nothing is settled
    expect(held.map(({ wrong }) => wrong)).toEqual([2, 2])
    expect(held[0]).toEqual({ ...top, wrong: 2 })
    expect(held.map(shapeSkill.result)).toEqual([null, null])
  })

  it('forgets how many were wrong as soon as you change one', () => {
    // 1. Set up: one that has been held up
    const held = shapeSkill.move(drawnWith('hello-letter', 1), { do: 'hold-up' })

    // 2. Do one thing: rub out a corner
    const after = shapeSkill.move(held, just({ across: 9, down: 9 }, false))

    // 3. Check: the old number would be a lie, so it has gone
    expect([held.wrong, after.wrong]).toEqual([1, null])
    expect(countWrong(after)).toBe(2)
  })

  it('leaves alone the half that is still there', () => {
    // 1. Set up: the whistle, with its top half left
    const start = shapeSkill.begin(atTheBench('guards-whistle'))

    // 2. Do one thing: rub out the whole page
    const after = shapeSkill.move(start, { do: 'draw', from: { across: 0, down: 0 }, to: { across: 9, down: 9 }, isThere: false })

    // 3. Check: nothing has changed, because none of what was there was yours
    expect(start.rows.slice(0, 5)).toEqual(start.drawing.rows.slice(0, 5))
    expect(after).toBe(start)
  })

  it('draws everything between two corners, whichever you start from', () => {
    // 1. Set up: an empty page for the letter
    const start = onTheMat(drawings['hello-letter']!)
    const [one, other] = [{ across: 7, down: 5 }, { across: 2, down: 4 }]

    // 2. Do one thing: go from corner to corner, and then the other way round
    const [there, back] = [[one, other], [other, one]].map(([from, to]) => shapeSkill.move(start, { do: 'draw', from: from!, to: to!, isThere: true }))

    // 3. Check: the bar of the letter, both times
    expect(there!.rows.slice(3, 7)).toEqual(['..........', '..######..', '..######..', '..........'])
    expect(back!.rows).toEqual(there!.rows)
  })

  it('does not print an empty page, and starts again when asked', () => {
    // 1. Set up: an empty page, and one with a line on it
    const start = onTheMat(drawings['ticket-machine-gear']!)
    const drawn = shapeSkill.move(start, just({ across: 3, down: 3 }, true))

    // 2. Do one thing: print the first, and start the second again
    const after = [shapeSkill.move(start, { do: 'settle' }), shapeSkill.move(drawn, { do: 'start-again' })]

    // 3. Check: there was nothing to print, and the line has gone
    expect(after[0]).toBe(start)
    expect(after[1]).toEqual(start)
  })

  it('is the very same page when you hold it up twice, or start again with nothing on it', () => {
    // 1. Set up: an empty page, and one that has been held up
    const start = onTheMat(drawings['hello-letter']!)
    const held = shapeSkill.move(drawnWith('hello-letter', 2), { do: 'hold-up' })

    // 2. Do one thing: start the empty one again, and hold the other up again
    const after = [shapeSkill.move(start, { do: 'start-again' }), shapeSkill.move(held, { do: 'hold-up' })]

    // 3. Check: nothing new
    expect(after[0]).toBe(start)
    expect(after[1]).toBe(held)
  })

  it('lights the squares to change the first time, and just the row once you have a feel for it', () => {
    // 1. Set up: a wheel with one square wrong, in the corner of the top row
    const [first] = SQUARES.filter(square => isYours({ drawing: drawings['suitcase-wheel']! }, square))
    const almost = drawnWith('suitcase-wheel', 1)

    // 2. Do one thing: look at what is lit, from never having met this to knowing it well
    const [asNew, learning, hint] = (['new', 'learning', 'hint'] as const).map(knack => litSquares(almost, knack))

    // 3. Check: that square, nothing, and then all of its row that is yours to draw, so you still have to find it
    expect(asNew).toEqual([first])
    expect(learning).toEqual([])
    expect(hint).toEqual(SQUARES.filter(square => square.down === first!.down && isYours(almost, square)))
    expect(hint).toHaveLength(5)
  })

  it('can be made neat for everything that uses it, by filling in what is lit', () => {
    // 1. Set up: the five repairs with a drawing, the two side quests, the lamp on your landing, two at Nether Creak, one at Great Wobbling, the code wheel and the five from away, less the lens gear, which has one for its sixth piece
    const repairs = everyPart(village).filter(part => part.shape && !part.pieces).map(({ id }) => id)

    // 2. Do one thing: change every square that is lit the first time, and print it
    const results = repairs.map((id) => {
      const start = shapeSkill.begin(atTheBench(id))
      const moves = litSquares(start, 'new').map(square => just(square, isDrawn(start.drawing.rows, square)))
      return shapeSkill.result(playing(shapeSkill.move, start, [...moves, { do: 'settle' }]))
    })

    // 3. Check: all seventeen are neat
    expect(repairs.filter(isFromAway)).toHaveLength(5)
    expect(repairs.filter(id => !isFromAway(id)).sort()).toEqual(['code-wheel', 'guards-whistle', 'landing-lamp', 'loom', 'model-train-coupling', 'organ-card', 'pattern-drawer-pulls', 'picnic-box-latch', 'platform-letters', 'shutter-dog', 'suitcase-wheel', 'ticket-machine-gear'])
    expect(results).toEqual(repairs.map(() => 'neat'))
  })
})

describe('the drawings', () => {
  it('can each be worked out from what you are shown, and from nothing else', () => {
    // 1. Set up: what a page may show of all eighteen
    const shown = all.map(shownOf)

    // 2. Do one thing: work them out
    const found = shown.map(workOut)

    // 3. Check: every one is the drawing, and comes out in one piece
    expect(all).toHaveLength(18)
    expect(found).toEqual(all.map(({ rows }) => rows))
    expect(all.every(({ rows }) => isInOnePiece(rows))).toBe(true)
  })

  it('have one number under each smudge, and the others leave it', () => {
    // 1. Set up: the smudged ones, with the numbers you can still read
    const smudged = all.flatMap(({ id, clue }) => clue.kind === 'smudged' ? [{ id, whole: clue.whole, sizes: clue.parts.map(({ squares }) => squares) }] : [])

    // 2. Do one thing: take what you can read from the whole
    const found = Object.fromEntries(smudged.map(({ id, ...numbers }) => [id, underTheSmudge(numbers)]))

    // 3. Check: one has gone from each, and this is what it was
    expect(smudged.map(({ sizes }) => sizes.filter(size => size === null).length)).toEqual(smudged.map(() => 1))
    expect(found).toEqual({ 'model-train-coupling': 5, 'organ-card': 2, 'loom-reed': 5, 'code-wheel': 4, 'lens-corner': 3, 'castle-door': 3, 'rocking-horse-ear': 4 })
  })

  it('show a photograph smaller than the thing, by as much as what is beside it', () => {
    // 1. Set up: the ticket machine gear, by a ticket two squares across that is really four
    const drawing = drawings['ticket-machine-gear']!

    // 2. Do one thing: look at the photograph
    const shown = shownOf(drawing)

    // 3. Check: half the size, both ways
    expect(shown).toMatchObject({ kind: 'photograph', rows: ['#.#.#', '#####', '.#.#.', '#####', '#.#.#'] })
  })
})

describe('a new drawing', () => {
  it('can always be worked out, for four hundred seeds', () => {
    // 1. Set up: four hundred days
    const seeds = Array.from({ length: 400 }, (_, index) => index + 1)

    // 2. Do one thing: make a drawing for each
    const made = seeds.map(makeDrawing)

    // 3. Check: one number gone, the rest leave one answer, it is one print, and hardly any two are alike
    expect(made.map(drawing => workOut(shownOf(drawing)))).toEqual(made.map(({ rows }) => rows))
    expect(made.every(({ clue }) => clue.kind === 'smudged' && clue.parts.filter(({ squares }) => squares === null).length === 1)).toBe(true)
    expect(made.every(({ rows }) => isInOnePiece(rows))).toBe(true)
    expect(new Set(made.map(({ rows }) => rows.join())).size).toBeGreaterThan(350)
  })

  it('is the same for the same seed', () => {
    // 1. Set up: two phones and one date
    const seed = 20270104

    // 2. Do one thing: make it on both, and on one of them the day after
    const [here, there, tomorrow] = [makeDrawing(seed), makeDrawing(seed), makeDrawing(seed + 1)]

    // 3. Check: the same today, and something else tomorrow
    expect(there).toEqual(here)
    expect(tomorrow.rows).not.toEqual(here.rows)
  })

  it('can have half of it gone instead, mirrored or turned round, and what is left is enough', () => {
    // 1. Set up: four hundred seeds
    const seeds = Array.from({ length: 400 }, (_, index) => index + 1)

    // 2. Do one thing: make one for each
    const made = seeds.map(makeHalf)

    // 3. Check: the half and the clue give all of it back, it is one print, either kind comes, and hardly any two are alike
    expect(made.map(drawing => workOut(shownOf(drawing)))).toEqual(made.map(({ rows }) => rows))
    expect(made.every(({ rows }) => isInOnePiece(rows))).toBe(true)
    expect(new Set(made.flatMap(({ clue }) => clue.kind === 'half' ? [`${clue.has} ${clue.other}`] : [])).size).toBe(8)
    expect(new Set(made.map(({ rows }) => rows.join())).size).toBeGreaterThan(350)
  })

  it('is not always in the middle of the paper, or they would all be the leg of a chair', () => {
    // 1. Set up: a hundred of each kind
    const made = Array.from({ length: 100 }, (_, index) => [makeDrawing(index), makeHalf(index)]).flat()

    // 2. Do one thing: see which are the same both ways, left to right and top to bottom
    const plain = made.filter(({ rows }) => rows.join() === rows.map(row => [...row].reverse().join('')).join() || rows.join() === rows.toReversed().join())

    // 3. Check: a good many are not
    expect(plain.length).toBeLessThan(made.length * 0.75)
  })
})
