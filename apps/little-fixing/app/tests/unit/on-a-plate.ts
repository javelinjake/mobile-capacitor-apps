import type { Save } from '@ld/little-fixing-core'
import { fireEvent, screen } from '@testing-library/react'
import { onBed, planPlate } from '@/world/art/plate/plan'
import { boxOf } from './box'
import { FingerEvent } from './finger'
import { openPage } from './page'

/** The page for laying out a plate, with a finger to use on it. Every block is where the page would have it on an ordinary phone. */

interface Spot { x: number, y: number }

const done = (...parts: string[]): Save['fitted'] => Object.fromEntries(parts.map(part => [part, { day: 1, plastic: 'ASA', pieces: 1 }]))
/** A cube, which is two high whichever way up it is, and two flat things. */
const box = boxOf('box-1', ['fender-plugs', 'crane-switch', 'cable-clips'], { plastic: 'PETG', note: 5 })
export const GAME: Partial<Save> = { day: 3, minute: 9 * 60, spools: { PLA: 9, PETG: 9, TPU: 9, ASA: 9, Nylon: 9 }, fitted: done('gate-handle'), boxes: [box], nextBox: 9 }

export const openPlate = (save: Partial<Save> = GAME) => openPage({ kind: 'plate', printer: 'printer-1', box: 'box-1' }, { save })
export const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
export const block = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}\\.`) })
export const labelOf = (name: string) => block(name).getAttribute('aria-label')
export const takes = () => screen.getByTestId('takes').textContent

/** With nothing drawn, the page is as big as an ordinary phone, two points to a pixel. */
const plan = planPlate(187, 250, 5, [[2, 2, 2], [3, 2, 1], [3, 1, 1]].map(([across, along, up], id) => ({ id, block: [across!, along!, up!] })))
/** The middle of the place that is kept beside the plate for the first, second or third of them. */
export function besideAt(id: number): Spot {
  const { x, y, width, height } = plan.places.get(id)!
  return { x: x + width / 2, y: y + height / 2 }
}
/** The middle of a square, counted from the back left corner. */
export const squareAt = (x: number, y: number): Spot => onBed(plan, { x: x + 0.5, y: y + 0.5 })

export function finger(type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel', at: Spot, pointerId = 0) {
  return fireEvent(screen.getByRole('group', { name: /^The plate/ }), new FingerEvent(type, { bubbles: true, cancelable: true, pointerId, clientX: at.x * 2, clientY: at.y * 2 }))
}
export function drag(from: Spot, to: Spot, letsGo = true) {
  finger('pointerdown', from)
  finger('pointermove', { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 })
  finger('pointermove', to)
  if (letsGo)
    finger('pointerup', to)
}
export function tap(at: Spot) {
  finger('pointerdown', at)
  finger('pointerup', at)
}
