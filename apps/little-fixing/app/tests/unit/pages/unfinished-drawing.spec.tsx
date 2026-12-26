import { NOT_THERE, THERE } from '@ld/little-fixing-core'
import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { atThePrinter, button, clearPaper, drag, drawing, drawn, finger, GEAR, isThere, layPaper, press, said, square, WHISTLE } from '../paper'

beforeEach(layPaper)
afterEach(clearPaper)

describe('a drawing you have not finished', () => {
  it('puts it all back if you did not mean to start again, until you draw something else', () => {
    // 1. Set up: something drawn, and a thumb on the wrong one of two buttons that are side by side
    drawing(GEAR, 1)
    drag([2, 1], [5, 3])
    const mine = drawn()
    press('Start again')

    // 2. Do one thing: put it back. Then start again and mean it
    press('Put it back')
    const back = drawn()
    press('Start again')
    drag([0, 0], [0, 0])

    // 3. Check: every square of it came back, and once there is something new there is nothing to put back
    expect(back).toEqual(mine)
    expect(screen.queryByRole('button', { name: 'Put it back' })).toBeNull()
    expect(drawn().join('').replaceAll(NOT_THERE, '')).toBe(THERE)
  })

  it('is still on the bench when you come back to it, and is gone once it is printed', () => {
    // 1. Set up: a bit of the gear drawn, and "Not now"
    const { session, shown } = drawing(GEAR, 1, {}, atThePrinter(GEAR))
    const again = () => act(() => session.open(atThePrinter(GEAR)))
    drag([2, 1], [5, 3])
    const mine = drawn()
    press('Not now')
    expect(shown().page?.kind).not.toBe('bench')

    // 2. Do one thing: open it again, print it like that, and then open it for the next one
    again()
    const back = drawn()
    press('That’ll do')
    again()

    // 3. Check: nothing of yours was lost, and the next one starts from an empty page
    expect(back).toEqual(mine)
    expect(drawn().join('')).not.toContain(THERE)
  })

  it('is on your own bench only: another part, and another game, begin with an empty page', () => {
    // 1. Set up: a bit of the gear drawn, and the page shut
    const { session, unmount } = drawing(GEAR, 1, {}, atThePrinter(GEAR))
    drag([2, 1], [5, 3])
    press('Not now')

    // 2. Do one thing: open the whistle, and then the gear in a new game
    act(() => session.open(atThePrinter(WHISTLE)))
    const whistle = drawn().slice(5)
    unmount()
    drawing(GEAR, 1)

    // 3. Check: nothing under the half that is left, and nothing at all for the gear
    expect(whistle.join('')).not.toContain(THERE)
    expect(drawn().join('')).not.toContain(THERE)
  })

  it('lets go of a corner when you hold it up or start again, and says how that went', () => {
    // 1. Set up: a block of squares, and then one corner pressed with the keyboard and left
    drawing(GEAR, 1)
    drag([0, 0], [6, 6])
    act(() => vi.advanceTimersByTime(600))
    square(8, 8).focus()
    fireEvent.click(square(8, 8))
    expect(said()).toMatch(/Press again at the other corner/)

    // 2. Do one thing: hold it up. Then press a corner again, and start again
    press('Hold it up')
    const heldUp = said()
    fireEvent.click(square(8, 8))
    press('Start again')

    // 3. Check: how many are wrong, and then what there is to go on. Nothing is left waiting for its other corner
    expect(heldUp).toMatch(/squares are wrong/)
    expect(said()).toMatch(/A ticket is 2 squares/)
    expect(isThere(8, 8)).toBe(false)
  })

  it('hears Escape from anywhere on the page while a corner is waiting', () => {
    // 1. Set up: a corner pressed, and then Tab as far as the buttons
    const { shown } = drawing(GEAR, 1)
    drag([0, 0], [6, 6])
    act(() => vi.advanceTimersByTime(600))
    fireEvent.click(square(8, 8))
    button('Hold it up').focus()

    // 2. Do one thing: press Escape there, and again
    fireEvent.keyDown(button('Hold it up'), { key: 'Escape' })
    const after = { page: shown().page?.kind, said: said() }
    fireEvent.keyDown(button('Hold it up'), { key: 'Escape' })

    // 3. Check: only the corner was let go of, and then the page was shut
    expect(after).toEqual({ page: 'bench', said: expect.stringMatching(/A ticket is 2 squares/) as string })
    expect(shown().page?.kind).not.toBe('bench')
  })

  it('gives up on a corner with Escape, and only closes the page the next time', () => {
    // 1. Set up: one corner pressed
    const { shown } = drawing(GEAR, 1)
    square(0, 0).focus()
    fireEvent.click(square(0, 0))

    // 2. Do one thing: press Escape
    fireEvent.keyDown(square(0, 0), { key: 'Escape' })
    const after = { page: shown().page?.kind, isThere: isThere(0, 0), said: said() }
    fireEvent.keyDown(square(0, 0), { key: 'Escape' })

    // 3. Check: nothing was drawn and the page was still there, and then it was not
    expect(after).toEqual({ page: 'bench', isThere: false, said: expect.stringMatching(/A ticket is 2 squares/) as string })
    expect(shown().page?.kind).not.toBe('bench')
  })

  it('starts again when asked, and keeps the half that was there', () => {
    // 1. Set up: a whistle with something drawn under it
    drawing(WHISTLE, 1)
    const before = drawn()
    drag([0, 6], [9, 8])

    // 2. Do one thing: start again
    press('Start again')

    // 3. Check: it is as it was
    expect(drawn()).toEqual(before)
    expect(button('That’ll do').disabled).toBe(true)
  })

  it('goes where the finger lifts, even when it jumped there', () => {
    // 1. Set up: a finger down on one corner
    drawing(GEAR, 1)
    finger('pointerDown', 2, 1)

    // 2. Do one thing: lift it at the other corner, with nothing heard from it in between
    finger('pointerUp', 5, 3)

    // 3. Check: everything between the two
    expect(drawn().join('').replaceAll(NOT_THERE, '')).toHaveLength(12)
    expect(isThere(2, 1) && isThere(5, 3)).toBe(true)
  })

  it('draws nothing when the phone takes the finger away, and is ready for the next one', () => {
    // 1. Set up: half way from one corner to another
    drawing(GEAR, 1)
    finger('pointerDown', 2, 1)
    finger('pointerMove', 5, 3)

    // 2. Do one thing: a call comes in. Then draw one square
    finger('pointerCancel', 5, 3)
    const after = { drawn: drawn().join(''), said: said() }
    drag([0, 0], [0, 0])

    // 3. Check: it is as if you had not begun, and the next one works
    expect(after).toEqual({ drawn: NOT_THERE.repeat(100), said: expect.stringMatching(/A ticket is 2 squares/) as string })
    expect(isThere(0, 0)).toBe(true)
  })

  it('takes no notice of a second finger, or of the other button of a mouse', () => {
    // 1. Set up: one finger half way
    drawing(GEAR, 1)
    finger('pointerDown', 2, 1, { button: 2 })
    const byRight = said()
    finger('pointerDown', 2, 1)
    finger('pointerMove', 5, 3)

    // 2. Do one thing: put another one down in a corner, and lift both
    finger('pointerDown', 9, 9, { pointerId: 2 })
    finger('pointerUp', 9, 9, { pointerId: 2 })
    finger('pointerUp', 5, 3)

    // 3. Check: only what the first of them did
    expect(byRight).toMatch(/A ticket is 2 squares/)
    expect(drawn().join('').replaceAll(NOT_THERE, '')).toHaveLength(12)
    expect(isThere(9, 9)).toBe(false)
  })
})
