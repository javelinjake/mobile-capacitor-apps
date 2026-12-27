import { picture } from '../../paint'

/** Drawn straight, and then stood on a floor that is not. Whole pixels only: nothing here is ever really turned. */

/** The bottom stays where it is and the top goes over by this much, to the right if it is more than none. */
export function leaned(straight: HTMLCanvasElement, by: number): HTMLCanvasElement {
  if (by === 0)
    return straight
  const { width, height } = straight
  return picture(width + Math.abs(by) * 2, height, (brush) => {
    for (let row = 0; row < height; row++)
      brush.drawImage(straight, 0, row, width, 1, Math.abs(by) + Math.round(by * (1 - row / height)), row, width, 1)
  })
}

/** Hung from the top: that stays where it is, and the bottom swings by this much. */
export function swung(straight: HTMLCanvasElement, by: number): HTMLCanvasElement {
  if (by === 0)
    return straight
  const { width, height } = straight
  return picture(width + Math.abs(by) * 2, height, (brush) => {
    for (let row = 0; row < height; row++)
      brush.drawImage(straight, 0, row, width, 1, Math.abs(by) + Math.round(by * row / height), row, width, 1)
  })
}

/** One side goes down by this much and the other goes up. The picture is that much taller at both ends. */
export function tipped(straight: HTMLCanvasElement, by: number): HTMLCanvasElement {
  if (by === 0)
    return straight
  const { width, height } = straight
  const room = Math.abs(by)
  return picture(width, height + room * 2, (brush) => {
    for (let column = 0; column < width; column++)
      brush.drawImage(straight, column, 0, 1, height, column, room + Math.round(by * (column + 0.5 - width / 2) / (width / 2)), 1, height)
  })
}
