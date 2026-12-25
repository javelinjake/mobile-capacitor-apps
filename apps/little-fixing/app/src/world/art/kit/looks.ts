import type { Brush } from '../paint'

/** Anything that fills a rectangle: a wallpaper, a floor, any of the grounds outside. */
export type Look = (brush: Brush, x: number, y: number, width: number, height: number) => void

/** A rectangle of the picture, in art pixels. */
export interface Area {
  x: number
  y: number
  width: number
  height: number
}
