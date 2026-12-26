import type { Save } from '@ld/little-fixing-core'
import type { AppPage } from '@/game/pages'
import { drawings, NOT_THERE, THERE } from '@ld/little-fixing-core'
import { act, cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { haptics } from '@/lib/feedback'
import { DEFAULTS, updatePrefs } from '@/lib/prefs'
import { sound } from '@/lib/sound'
import { FingerEvent } from '../finger'
import { openPage } from '../page'

/** The paper is a hundred points across in these, so a square is ten. */
const PAPER = 100

beforeEach(() => {
  vi.stubGlobal('PointerEvent', FingerEvent)
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ x: 0, y: 0, left: 0, top: 0, right: PAPER, bottom: PAPER, width: PAPER, height: PAPER, toJSON: () => '' })
  vi.useFakeTimers()
})
afterEach(() => {
  cleanup()
  updatePrefs(DEFAULTS)
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

/** The gear has a photograph, and the whistle has half of itself. */
const GEAR = 'ticket-machine-gear'
const WHISTLE = 'guards-whistle'
const PLASTIC = { PLA: 9, PETG: 9, TPU: 9, ASA: 9, Nylon: 9 }

/** At the page for drawing something, with this many neat ones behind you. */
function drawing(part: string, neatSoFar: number | null, patch: Partial<Save> = {}, page: AppPage = { kind: 'bench', part, skill: 'shape' }) {
  return openPage(page, { save: { asked: [part], measured: [part], spools: PLASTIC, skills: neatSoFar === null ? {} : { shape: neatSoFar }, ...patch } })
}

/** A hundred at a time is slow to look up by what they are, so these are found by where they are. */
const squares = () => [...screen.getByTestId('shape').querySelectorAll<HTMLButtonElement>('[role="gridcell"]')]
const square = (across: number, down: number) => squares()[down * 10 + across]!
const isThere = (across: number, down: number) => square(across, down).getAttribute('aria-selected') === 'true'
function drawn() {
  const all = squares().map(one => one.getAttribute('aria-selected') === 'true' ? THERE : NOT_THERE).join('')
  return Array.from({ length: 10 }, (_, down) => all.slice(down * 10, down * 10 + 10))
}
const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name })
const press = (name: string) => fireEvent.click(button(name))
const said = () => screen.getByRole('status').textContent
/** Points from the edge to the middle of a square. Every square of the picture is as many points as it is pixels, twice over. */
const paper = () => screen.getByTestId('shape').querySelector<HTMLElement>('[role="grid"]')!
const pointsPer = () => Number.parseFloat(paper().style.width) / 10
const middleOf = (place: number) => (place + 0.5) * pointsPer()
function finger(kind: 'pointerDown' | 'pointerMove' | 'pointerUp', across: number, down: number) {
  fireEvent[kind](paper(), { pointerId: 1, clientX: middleOf(across), clientY: middleOf(down) })
}
function drag(from: [number, number], to: [number, number]) {
  finger('pointerDown', ...from)
  finger('pointerMove', ...to)
  finger('pointerUp', ...to)
  // The browser presses whatever was under the finger too.
  fireEvent.click(square(...to))
}
/** Every run of squares in the right answer, as somebody would drag them. */
function drawAnswer(part: string) {
  drawings[part]!.rows.forEach((row, down) => {
    for (const run of row.matchAll(/#+/g))
      drag([run.index, down], [run.index + run[0].length - 1, down])
  })
}

describe('no hole to measure', () => {
  it('lights every square to change the first time ever, and a drawing made from the lights is neat', () => {
    // 1. Set up: somebody who has never been asked before
    const { shown } = drawing(GEAR, null)
    const lit = squares().flatMap((one, index) => one.getAttribute('aria-label')!.endsWith(', lit') ? [index] : [])
    expect(said()).toMatch(/Drag over the squares that are lit/)

    // 2. Do one thing: fill in just those, and agree to it
    for (const index of lit)
      drag([index % 10, Math.floor(index / 10)], [index % 10, Math.floor(index / 10)])
    expect(drawn()).toEqual(drawings[GEAR]!.rows)
    press('That’ll do')

    // 3. Check: it is neat, and the page is gone
    expect(shown().save.settled[GEAR]?.shape).toBe('neat')
  })

  it('lights nothing the second time, and tells you how much bigger than the photograph it is', () => {
    // 1. Set up: one neat one behind you
    drawing(GEAR, 1)

    // 2. Do one thing: look at the squares
    const lit = squares().filter(one => one.getAttribute('aria-label')!.endsWith(', lit'))

    // 3. Check: it is up to you, and there is nothing of yours to agree to yet
    expect(lit).toHaveLength(0)
    expect(said()).toBe('A ticket is 2 squares long in the photo, and 4 really. So it’s all twice as big.')
    expect([button('That’ll do'), button('Hold it up'), button('Start again')].every(({ disabled }) => disabled)).toBe(true)
  })

  it('fills in everything from where a finger lands to where it lifts, and says how big that is on the way', () => {
    // 1. Set up: empty paper
    drawing(GEAR, 1)

    // 2. Do one thing: drag from one corner to another
    finger('pointerDown', 2, 1)
    finger('pointerMove', 5, 3)
    const onTheWay = said()
    finger('pointerUp', 5, 3)
    fireEvent.click(square(5, 3))

    // 3. Check: four across and three down, and nothing round them
    expect(onTheWay).toBe('4 across and 3 down.')
    expect(drawn().map(row => [...row].filter(one => one === THERE).length)).toEqual([0, 4, 4, 4, 0, 0, 0, 0, 0, 0])
    expect(isThere(2, 1) && isThere(5, 3)).toBe(true)
  })

  it('rubs out when the first square is already full, and a tap is just the one', () => {
    // 1. Set up: a block of squares
    drawing(GEAR, 1)
    drag([0, 0], [4, 4])

    // 2. Do one thing: go back over a corner of it, and then tap one more
    drag([3, 3], [6, 6])
    drag([0, 0], [0, 0])

    // 3. Check: what was gone over has gone, nothing new came past the edge of it, and so has the one that was tapped
    expect(drawn().slice(0, 7)).toEqual(['.####.....', '#####.....', '#####.....', '###.......', '###.......', '..........', '..........'])
  })

  it('leaves the half that is still there alone, whatever you drag over it', () => {
    // 1. Set up: a whistle with its top half left
    drawing(WHISTLE, 1)
    const before = drawn()
    const top = before.slice(0, 5)
    expect(top.join('')).toContain(THERE)
    expect(said()).toMatch(/The other half was the same, like in a mirror/)

    // 2. Do one thing: drag over all of it, and back again
    drag([0, 9], [9, 0])
    const full = drawn()
    drag([0, 9], [9, 0])

    // 3. Check: only the bottom half ever changed
    expect(full.slice(0, 5)).toEqual(top)
    expect(full.slice(5)).toEqual(Array.from({ length: 5 }, () => THERE.repeat(10)))
    expect(drawn()).toEqual(before)
  })

  it('goes on filling in when you start from the half that is still there', () => {
    // 1. Set up: a whistle with its top half left, which has something all along the middle
    drawing(WHISTLE, 1)
    expect(isThere(4, 4)).toBe(true)

    // 2. Do one thing: drag down out of it
    drag([4, 4], [5, 6])

    // 3. Check: two rows of two, under it
    expect(drawn().slice(5)).toEqual(['....##....', '....##....', '..........', '..........', '..........'])
  })

  it('says how many squares are wrong when you hold it up, and never which', () => {
    // 1. Set up: everything right but one square too many
    drawing(GEAR, 1)
    drawAnswer(GEAR)
    const spare = drawings[GEAR]!.rows.findIndex(row => row.includes(NOT_THERE))
    const across = drawings[GEAR]!.rows[spare]!.indexOf(NOT_THERE)
    drag([across, spare], [across, spare])

    // 2. Do one thing: hold it up, put it right, and hold it up again
    press('Hold it up')
    const first = said()
    const names = squares().map(one => one.getAttribute('aria-label')!)
    drag([across, spare], [across, spare])
    press('Hold it up')

    // 3. Check: one, and that it would do. Then none
    expect(first).toBe('1 square is wrong. It’d go in like that.')
    expect(names.some(name => /wrong|lit/.test(name))).toBe(false)
    expect(said()).toBe('Every square is right.')
  })

  it('warns you that it would stick out before you print it like that, and lets you', () => {
    // 1. Set up: one square, and nothing else
    const { shown } = drawing(GEAR, 1)
    drag([4, 4], [4, 4])

    // 2. Do one thing: hold it up, and agree to it all the same
    press('Hold it up')
    const warned = said()
    press('That’ll do')

    // 3. Check: it said so, and that is how it will come out
    expect(warned).toMatch(/squares are wrong. That many, and a bit would stick out.$/)
    expect(shown().save.settled[GEAR]?.shape).toBe('sticks-out')
  })

  it('can all be drawn with the keyboard: press one corner, go to the other, and press again', () => {
    // 1. Set up: the first square, with the keyboard on it
    drawing(GEAR, 1)
    square(0, 0).focus()

    // 2. Do one thing: press it, go two along and one down, and press that
    fireEvent.click(square(0, 0))
    const next = said()
    for (const key of ['ArrowRight', 'ArrowRight', 'ArrowDown'])
      fireEvent.keyDown(document.activeElement!, { key })
    expect(document.activeElement).toBe(square(2, 1))
    fireEvent.click(square(2, 1))

    // 3. Check: it said what to do next, and there are three across and two down
    expect(next).toBe('1 across and 1 down. Press again at the other corner.')
    expect(drawn().slice(0, 3)).toEqual(['###.......', '###.......', '..........'])
    expect(squares().filter(({ tabIndex }) => tabIndex === 0)).toEqual([square(2, 1)])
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

  it('reads out what there is to go on and what you have drawn, a row at a time', () => {
    // 1. Set up: a drawing with a number gone, and a bar drawn along the top
    drawing('model-train-coupling', 1)
    drag([0, 0], [8, 0])

    // 2. Do one thing: read what is there for somebody who cannot see it
    const words = screen.getByTestId('shape').textContent

    // 3. Check: the sketch, the number that has gone, and yours
    expect(words).toMatch(/with a smudge on it/)
    expect(words).toMatch(/the number has gone/)
    expect(words).toMatch(/You have drawn: Row 1: squares 1 to 9 are there/)
    expect(square(0, 0).getAttribute('aria-label')).toBe('Row 1, square 1: there')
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

  it('goes back to the printer it was going to be printed on', () => {
    // 1. Set up: the bench, from the printer
    const { shown } = drawing(GEAR, 1, { seen: ['taught-shape'] }, { kind: 'printer', printer: 'printer-1', item: GEAR })
    press('To the bench')
    drawAnswer(GEAR)

    // 2. Do one thing: agree to it
    press('That’ll do')

    // 3. Check: the printer’s page, and it is neat
    expect(shown().page?.kind).toBe('printer')
    expect(shown().save.settled[GEAR]?.shape).toBe('neat')
  })

  it('makes a sound and a tick for what your finger does, and only then', () => {
    // 1. Set up: something to listen with
    const heard = vi.spyOn(sound, 'play').mockImplementation(() => {})
    const felt = vi.spyOn(haptics, 'tick').mockResolvedValue()
    drawing(GEAR, 1)
    heard.mockClear()

    // 2. Do one thing: draw a line and rub it out
    drag([0, 0], [6, 0])
    drag([0, 0], [6, 0])

    // 3. Check: a pencil and a rubber, and one tick as the finger lands and none on the way
    expect(heard.mock.calls.map(([name]) => name)).toEqual(['pencil', 'rubber'])
    expect(felt).toHaveBeenCalledTimes(2)
  })

  it('leaves nothing running once it is shut, however soon', () => {
    // 1. Set up: something held up, so it is on its way back down
    const { unmount } = drawing(GEAR, 1)
    drag([0, 0], [6, 0])
    press('Hold it up')
    act(() => vi.advanceTimersByTime(80))

    // 2. Do one thing: shut the page
    unmount()

    // 3. Check: nothing is waiting
    expect(vi.getTimerCount()).toBe(0)
  })
})
