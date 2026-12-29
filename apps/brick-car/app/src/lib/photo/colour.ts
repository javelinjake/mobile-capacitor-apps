/** A picture as three numbers a pixel (lightness, then two for the hue), in which far apart means looks different. */
export interface LabImage {
  width: number
  height: number
  /** l, a, b for each pixel, row by row. */
  data: Float32Array
}

function linear(channel: number) {
  const c = channel / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}
const LINEAR = Float32Array.from({ length: 256 }, (_, i) => linear(i))
const f = (t: number) => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116

export function toLab(r: number, g: number, b: number): [number, number, number] {
  const [lr, lg, lb] = [LINEAR[r]!, LINEAR[g]!, LINEAR[b]!]
  const x = f((0.4124 * lr + 0.3576 * lg + 0.1805 * lb) / 0.95047)
  const y = f(0.2126 * lr + 0.7152 * lg + 0.0722 * lb)
  const z = f((0.0193 * lr + 0.1192 * lg + 0.9505 * lb) / 1.08883)
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)]
}

export function hexToLab(hex: string): [number, number, number] {
  const value = Number.parseInt(hex.slice(1), 16)
  return toLab((value >> 16) & 255, (value >> 8) & 255, value & 255)
}

/** `rgba` as a canvas gives it. */
export function labImage(rgba: Uint8ClampedArray, width: number, height: number): LabImage {
  const data = new Float32Array(width * height * 3)
  for (let i = 0; i < width * height; i++)
    data.set(toLab(rgba[i * 4]!, rgba[i * 4 + 1]!, rgba[i * 4 + 2]!), i * 3)
  return { width, height, data }
}

/**
 * Sorts colours into `count` groups of like ones, from a sample of the pixels. `light` is how much lightness matters
 * next to hue: less, and a colour in shadow stays with the same colour in the sun. Starts from the same places every
 * time, so a picture always gives the same answer.
 */
export function groupColours(image: LabImage, pixels: readonly number[], count: number, light = 1): Array<{ centre: [number, number, number], members: number[] }> {
  if (pixels.length === 0)
    return []
  const at = (pixel: number): [number, number, number] => [image.data[pixel * 3]!, image.data[pixel * 3 + 1]!, image.data[pixel * 3 + 2]!]
  const apart = (a: readonly number[], b: readonly number[]) => ((a[0]! - b[0]!) * light) ** 2 + (a[1]! - b[1]!) ** 2 + (a[2]! - b[2]!) ** 2
  const stride = Math.max(1, Math.floor(pixels.length / 2500))
  const sample = pixels.filter((_, index) => index % stride === 0)
  // Each new centre is the colour least like any there is, leaving out the few oddest: they are usually noise.
  const centres = [at(sample[sample.length >> 1]!)]
  while (centres.length < count) {
    const ranked = sample.map(pixel => ({ pixel, far: Math.min(...centres.map(centre => apart(at(pixel), centre))) })).sort((a, b) => a.far - b.far)
    const next = ranked[Math.floor(ranked.length * 0.98)]!
    if (next.far < 9)
      break
    centres.push(at(next.pixel))
  }
  const nearest = (pixel: number) => {
    const colour = at(pixel)
    let best = 0
    for (let index = 1; index < centres.length; index++) {
      if (apart(colour, centres[index]!) < apart(colour, centres[best]!))
        best = index
    }
    return best
  }
  for (let round = 0; round < 6; round++) {
    const sums = centres.map(() => [0, 0, 0, 0])
    for (const pixel of sample) {
      const sum = sums[nearest(pixel)]!
      const colour = at(pixel)
      colour.forEach((value, axis) => sum[axis]! += value)
      sum[3]!++
    }
    sums.forEach((sum, index) => {
      if (sum[3]! > 0)
        centres[index] = [sum[0]! / sum[3]!, sum[1]! / sum[3]!, sum[2]! / sum[3]!]
    })
  }
  const groups = centres.map(centre => ({ centre, members: [] as number[] }))
  for (const pixel of pixels)
    groups[nearest(pixel)]!.members.push(pixel)
  return groups.filter(group => group.members.length > 0)
}
