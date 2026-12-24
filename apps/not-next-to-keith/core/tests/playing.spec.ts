import type { Playing } from '../src'
import { describe, expect, it } from 'vitest'
import { GAME, moveGuest, nextHint, sendBack, showHint, startPlaying, togglePencil, undo } from '../src'
import { seated, TODAY } from './test-helpers'

const start = startPlaying(TODAY)

describe('moving guests', () => {
  // "Six times you moved Keith" counts chairs he was put in, however he got there.
  it('counts Keith being moved, and nobody else', () => {
    const jeanSeated = moveGuest(TODAY, start, 'jean', 3)
    const keithSeated = moveGuest(TODAY, jeanSeated, 'keith', 4)
    const swapped = moveGuest(TODAY, keithSeated, 'jean', 4)
    expect(jeanSeated.keithMoves).toBe(0)
    expect(keithSeated.keithMoves).toBe(1)
    expect(swapped.keithMoves).toBe(2)
  })

  // Sending him back to stand is not sitting him somewhere new.
  it('does not count Keith standing back up', () => {
    const keithSeated = moveGuest(TODAY, start, 'keith', 4)
    expect(sendBack(TODAY, keithSeated, 'keith').keithMoves).toBe(1)
  })
})

describe('undo', () => {
  // One step back at a time, right to the start and no further.
  it('puts back the last move', () => {
    const one = moveGuest(TODAY, start, 'keith', 4)
    const two = moveGuest(TODAY, one, 'jean', 5)
    expect(undo(two).seating).toEqual(one.seating)
    expect(undo(undo(two)).seating).toEqual(start.seating)
    expect(undo(start)).toBe(start)
  })

  // You still moved him.
  it('does not take back how often Keith was moved', () => {
    const moved = moveGuest(TODAY, start, 'keith', 4)
    expect(undo(moved).keithMoves).toBe(1)
  })

  // A move that changed nothing must not need undoing.
  it('ignores a move that changed nothing', () => {
    const moved = moveGuest(TODAY, start, 'keith', 4)
    expect(moveGuest(TODAY, moved, 'keith', 4)).toBe(moved)
    expect(moveGuest(TODAY, moved, 'priya', 5)).toBe(moved)
  })
})

describe('pencil marks', () => {
  // Up to three possible guests above an empty chair. A fourth is refused, and tapping one again rubs it out.
  it('takes three guests at most and rubs out', () => {
    let playing: Playing = start
    for (const guest of ['keith', 'jean', 'nan', 'mo'] as const)
      playing = togglePencil(playing, 5, guest)
    expect(playing.pencil[5]).toEqual(['keith', 'jean', 'nan'])
    expect(playing.pencil[5]).toHaveLength(GAME.pencilMarks)
    expect(togglePencil(playing, 5, 'jean').pencil[5]).toEqual(['keith', 'nan'])
  })

  // An empty list would still be saved, and a chair with somebody in it has no room for marks.
  it('leaves nothing behind, and does not write over a guest', () => {
    const marked = togglePencil(start, 5, 'keith')
    expect(togglePencil(marked, 5, 'keith').pencil).toEqual({})
    const jeanSeated = moveGuest(TODAY, start, 'jean', 5)
    expect(togglePencil(jeanSeated, 5, 'keith')).toBe(jeanSeated)
  })
})

describe('choosing a hint', () => {
  // Hints follow the order the guests fall into place, and skip anyone who is already right.
  it('starts with the first guest who is not in the right chair', () => {
    expect(TODAY.hints[nextHint(TODAY, start)!].about).toBe('dev')
    const devRight = moveGuest(TODAY, start, 'dev', 6)
    expect(TODAY.hints[nextHint(TODAY, devRight)!].about).toBe('sofia')
  })

  // Asking again moves on. Asking after the last one goes back to the first useful one.
  it('gives a new one each time, then starts again', () => {
    let playing = start
    const given: number[] = []
    for (const _ of TODAY.hints) {
      const hint = nextHint(TODAY, playing)!
      given.push(hint)
      playing = showHint(playing, hint)
    }
    expect(given).toEqual([0, 1, 2, 3, 4, 5])
    expect(nextHint(TODAY, playing)).toBe(0)
  })

  it('has nothing to say when everyone is right', () => {
    expect(nextHint(TODAY, { ...start, seating: seated(TODAY.answer) })).toBeNull()
  })
})
