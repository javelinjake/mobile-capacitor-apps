import type { TableState } from '@/features/table/table-state'
import { pickUpWhereLeft } from '@ld/not-next-to-keith-core'
import { describe, expect, it } from 'vitest'
import { dropBack, dropInto, sitDownToPlay, takeBack, tapChair, tapGuest } from '@/features/table/table-state'
import { saveWith, PRIYA_AND_TOM as wedding } from './helpers'

const start = sitDownToPlay(pickUpWhereLeft(saveWith({}), wedding))

/** Taps a standing guest and then a chair, which is how most moves are made. */
function seatByTapping(state: TableState, person: 'keith' | 'jean' | 'nan', chair: number): TableState {
  return tapChair(wedding, tapGuest(wedding, state, person), chair)
}

describe('tapping', () => {
  // Tap and tap is the whole game for anybody who does not drag.
  it('seats a guest with one tap on them and one on a chair, and puts them down', () => {
    const after = seatByTapping(start, 'keith', 4)
    expect(after.playing.seating.keith).toBe(4)
    expect(after.held).toBeNull()
  })

  // A second tap on the same person is a change of mind.
  it('puts a guest back down when they are tapped twice', () => {
    const held = tapGuest(wedding, start, 'nan')
    expect(held.held).toBe('nan')
    expect(tapGuest(wedding, held, 'nan').held).toBeNull()
  })

  // With nobody in hand, a chair with somebody in it picks them up.
  it('picks up whoever is in a chair', () => {
    const seated = seatByTapping(start, 'keith', 4)
    expect(tapChair(wedding, seated, 4).held).toBe('keith')
  })

  // Tapping a taken chair must never lose anybody.
  it('swaps two seated guests', () => {
    const both = seatByTapping(seatByTapping(start, 'keith', 4), 'jean', 5)
    const swapped = tapChair(wedding, tapChair(wedding, both, 4), 5)
    expect(swapped.playing.seating).toMatchObject({ keith: 5, jean: 4 })
  })

  // An empty chair with nobody in hand is left to the screen, which opens the pencil.
  it('does nothing to an empty chair when nobody is held', () => {
    expect(tapChair(wedding, start, 4)).toBe(start)
  })

  // The couple are not guests to be moved about.
  it('never picks up the couple', () => {
    expect(tapGuest(wedding, start, 'priya')).toBe(start)
    expect(tapChair(wedding, start, 0)).toBe(start)
  })
})

describe('dragging', () => {
  // Dragging and tapping are two ways to make the same move, so they have to agree.
  it('ends up exactly where tapping does', () => {
    expect(dropInto(wedding, start, 'keith', 4)).toEqual(seatByTapping(start, 'keith', 4))
  })

  // Dropping somebody on the cream sheet stands them up again.
  it('sends a seated guest back to the others', () => {
    const seated = dropInto(wedding, start, 'keith', 4)
    expect(dropBack(wedding, seated, 'keith').playing.seating.keith).toBeUndefined()
  })

  // Picking somebody up and putting them back where they were is not a move, so there is nothing to undo.
  it('does not count a drop into the same chair', () => {
    const seated = dropInto(wedding, start, 'keith', 4)
    expect(dropInto(wedding, seated, 'keith', 4).playing).toBe(seated.playing)
  })
})

describe('checking and undoing', () => {
  // "Checked" is about the table as it was. One move later it says nothing.
  it('needs checking again after any move', () => {
    const checked: TableState = { ...dropInto(wedding, start, 'keith', 4), checked: true }
    expect(dropInto(wedding, checked, 'jean', 6).checked).toBe(false)
    expect(takeBack(checked).checked).toBe(false)
  })

  // Undo goes back one move at a time, however the move was made.
  it('takes back the last move', () => {
    const one = seatByTapping(start, 'keith', 4)
    const two = dropInto(wedding, one, 'jean', 5)
    expect(takeBack(two).playing.seating).toEqual(one.playing.seating)
  })
})
