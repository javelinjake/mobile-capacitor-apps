import { box, picture } from '../paint'
import { TRAM_PICTURE } from './layout'

/**
 * Evening and night outside the tram. Everywhere else the time of day is laid over the whole picture at once. Here it is
 * dark on one side of the glass and lamplight on the other, so what is outside brings its own.
 */

/** A picture with the night over it, and nothing over the holes in it. */
export function atNight(source: HTMLCanvasElement) {
  return picture(source.width, source.height, (brush) => {
    brush.drawImage(source, 0, 0)
    brush.globalCompositeOperation = 'source-atop'
    box(brush, 'rgba(16, 22, 104, 0.6)', 0, 0, source.width, source.height)
  })
}

/** The pink light before it. */
export function paintDusk() {
  return picture(TRAM_PICTURE.width, TRAM_PICTURE.height, brush => box(brush, 'rgba(124, 34, 92, 0.3)', 0, 0, TRAM_PICTURE.width, TRAM_PICTURE.height))
}
