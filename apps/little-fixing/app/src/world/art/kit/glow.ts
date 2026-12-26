import { picture } from '../paint'

/** Light that is painted rather than multiplied: a soft pool of it in dots, to lay over a dark picture with `lighter`. */

export type Rgb = readonly [red: number, green: number, blue: number]

export function rgbOf(colour: string): Rgb {
  const number = Number.parseInt(colour.slice(1), 16)
  return [number >> 16, (number >> 8) & 255, number & 255]
}

/** Four by four, in the order that spreads dots most evenly. From nought up to one. */
const DOTS = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(order => (order + 0.5) / 16)
export const dotAt = (x: number, y: number): number => DOTS[(y & 3) * 4 + (x & 3)]!

/** Paints a picture one pixel at a time. `at` gives red, green, blue and how solid, all out of 255, or null for a clear one. */
export function byPixel(width: number, height: number, at: (x: number, y: number) => readonly [number, number, number, number] | null): HTMLCanvasElement {
  return picture(width, height, (brush) => {
    const image = brush.createImageData(width, height)
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        at(x, y)?.forEach((level, part) => {
          image.data[(y * width + x) * 4 + part] = level
        })
      }
    }
    brush.putImageData(image, 0, 0)
  })
}

const STEPS = 7

/** A round pool, `across` and `down` from its middle, brightest there. It fades in dotted steps, as everything painted here does. */
export function paintGlow(across: number, down: number, colour: string, strength = 0.6): HTMLCanvasElement {
  const [red, green, blue] = rgbOf(colour)
  return byPixel(across * 2, down * 2, (x, y) => {
    const far = Math.hypot((x + 0.5 - across) / across, (y + 0.5 - down) / down)
    if (far >= 1)
      return null
    const level = Math.floor((1 - far) ** 2 * STEPS + dotAt(x, y)) / STEPS
    return level > 0 ? [red, green, blue, Math.round(Math.min(1, level) * strength * 255)] : null
  })
}

/** Lays light over what is there, from its middle. */
export function addLight(brush: CanvasRenderingContext2D, light: HTMLCanvasElement, x: number, y: number, strength = 1) {
  brush.globalCompositeOperation = 'lighter'
  brush.globalAlpha = strength
  brush.drawImage(light, Math.round(x - light.width / 2), Math.round(y - light.height / 2))
  brush.globalAlpha = 1
  brush.globalCompositeOperation = 'source-over'
}
