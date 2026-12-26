import type { Save } from '@ld/little-fixing-core'
import type { AppPage } from '@/game/pages'
import { drawings, NOT_THERE, THERE } from '@ld/little-fixing-core'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { vi } from 'vitest'
import { DEFAULTS, updatePrefs } from '@/lib/prefs'
import { FingerEvent } from './finger'
import { openPage } from './page'

/** For the page where you draw a part there is nothing left of: opening it, drawing on it, and reading what is there. */

/** The paper is a hundred points across in these, so a square is ten. */
const PAPER = 100

export function layPaper() {
  vi.stubGlobal('PointerEvent', FingerEvent)
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ x: 0, y: 0, left: 0, top: 0, right: PAPER, bottom: PAPER, width: PAPER, height: PAPER, toJSON: () => '' })
  vi.useFakeTimers()
}
export function clearPaper() {
  cleanup()
  updatePrefs(DEFAULTS)
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
}

/** The gear has a photograph, and the whistle has half of itself. */
export const GEAR = 'ticket-machine-gear'
export const WHISTLE = 'guards-whistle'
const PLASTIC = { PLA: 9, PETG: 9, TPU: 9, ASA: 9, Nylon: 9 }

/** At the page for drawing something, with this many neat ones behind you. */
export function drawing(part: string, neatSoFar: number | null, patch: Partial<Save> = {}, page: AppPage = { kind: 'bench', part, skill: 'shape' }) {
  return openPage(page, { save: { asked: [part], measured: [part], spools: PLASTIC, skills: neatSoFar === null ? {} : { shape: neatSoFar }, ...patch } })
}
/** The same page from the printer’s, which is where "Not now" goes back to. */
export const atThePrinter = (part: string): AppPage => ({ kind: 'bench', part, skill: 'shape', at: { printer: 'printer-1' } })

/** A hundred at a time is slow to look up by what they are, so these are found by where they are. */
export const squares = () => [...screen.getByTestId('shape').querySelectorAll<HTMLButtonElement>('[role="gridcell"]')]
export const square = (across: number, down: number) => squares()[down * 10 + across]!
export const isThere = (across: number, down: number) => square(across, down).getAttribute('aria-selected') === 'true'
/** Where in the hundred the lit ones are. */
export const lit = () => squares().flatMap((one, index) => one.getAttribute('aria-label')!.endsWith(', lit') ? [index] : [])
export function drawn() {
  const all = squares().map(one => one.getAttribute('aria-selected') === 'true' ? THERE : NOT_THERE).join('')
  return Array.from({ length: 10 }, (_, down) => all.slice(down * 10, down * 10 + 10))
}
export const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name })
export const press = (name: string) => fireEvent.click(button(name))
export const said = () => screen.getByRole('status').textContent

/** Points from the edge to the middle of a square. Every square of the picture is as many points as it is pixels, twice over. */
const paper = () => screen.getByTestId('shape').querySelector<HTMLElement>('[role="grid"]')!
const pointsPer = () => Number.parseFloat(paper().style.width) / 10
const middleOf = (place: number) => (place + 0.5) * pointsPer()
export function finger(kind: 'pointerDown' | 'pointerMove' | 'pointerUp' | 'pointerCancel', across: number, down: number, more: PointerEventInit = {}) {
  fireEvent[kind](paper(), { pointerId: 1, clientX: middleOf(across), clientY: middleOf(down), ...more })
}
export function drag(from: [number, number], to: [number, number]) {
  finger('pointerDown', ...from)
  finger('pointerMove', ...to)
  finger('pointerUp', ...to)
  // The browser presses whatever was under the finger too.
  fireEvent.click(square(...to))
}
/** Every run of squares in the right answer, as somebody would drag them. */
export function drawAnswer(part: string) {
  drawings[part]!.rows.forEach((row, down) => {
    for (const run of row.matchAll(/#+/g))
      drag([run.index, down], [run.index + run[0].length - 1, down])
  })
}
