import type { Field } from '@ld/thatll-do-core'

/** The smallest field, which every field is drawn as. A bigger one has the camera further back. */
export const BOARD = { width: 390, height: 620 } as const

/** Where the field is on the screen, all in CSS pixels. */
export interface View {
  width: number
  height: number
  /** The top left of the field. */
  left: number
  top: number
  /** Pixels to a unit of the board. */
  zoom: number
  /** Pixels to a unit of the field. */
  scale: number
}

export interface Room { width: number, height: number, top: number, bottom: number }

/**
 * Fits the whole field between the clock at the top and the panel at the bottom, as big as it will go. Whatever is left
 * over is grass and hedge, on a tablet or a very tall phone.
 */
export function viewOf(field: Field, { width, height, top, bottom }: Room): View {
  const tall = Math.max(1, height - top - bottom)
  const zoom = Math.max(0.05, Math.min(width / BOARD.width, tall / BOARD.height))
  return {
    width,
    height,
    left: (width - BOARD.width * zoom) / 2,
    // Against the top, so on a tall phone the spare grass is down by the thumb.
    top,
    zoom,
    scale: zoom / field.scale,
  }
}

/** A place on the screen, as a place in the field. */
export function toField(view: View, at: { x: number, y: number }): { x: number, y: number } {
  return { x: (at.x - view.left) / view.scale, y: (at.y - view.top) / view.scale }
}

export function toScreen(view: View, at: { x: number, y: number }): { x: number, y: number } {
  return { x: view.left + at.x * view.scale, y: view.top + at.y * view.scale }
}
