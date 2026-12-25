import type { Colour, Light } from '@ld/little-fixing-core'

/** A round pool of lamplight, in the picture's own pixels. */
export interface Glow {
  x: number
  y: number
  /** Across and down, from the middle. A pool on the ground is wider than it is tall. */
  reach: { x: number, y: number }
}

const WARM: Colour = [255, 233, 190]
/** From the outside in: how big each step of a pool is, and how near to the lamp's own colour. */
const STEPS = [{ size: 1, near: 0.28 }, { size: 0.7, near: 0.55 }, { size: 0.42, near: 0.85 }]

/**
 * The light over the whole place, on its own canvas. The village is multiplied by it, so white changes nothing. It
 * covers the map rather than the screen, so turning the phone never makes a new one.
 */
export function paintLight(canvas: HTMLCanvasElement, light: Light, glows: readonly Glow[]) {
  const brush = canvas.getContext('2d')
  if (!brush)
    return
  brush.fillStyle = css(light.colour)
  brush.fillRect(0, 0, canvas.width, canvas.height)
  if (light.lamps === 0)
    return
  for (const { size, near } of STEPS) {
    brush.fillStyle = css(light.colour.map((from, channel) => Math.round(from + (WARM[channel]! - from) * near * light.lamps)) as Colour)
    for (const glow of glows)
      round(brush, glow, size)
  }
}

/** A filled oval, a row at a time, so its edge is made of whole pixels. */
function round(brush: CanvasRenderingContext2D, { x, y, reach }: Glow, size: number) {
  const across = reach.x * size
  const down = Math.round(reach.y * size)
  for (let row = -down; row <= down; row++) {
    const half = Math.round(across * Math.sqrt(1 - (row / (down + 0.5)) ** 2))
    brush.fillRect(x - half, y + row, half * 2, 1)
  }
}

function css([red, green, blue]: Colour): string {
  return `rgb(${red}, ${green}, ${blue})`
}
