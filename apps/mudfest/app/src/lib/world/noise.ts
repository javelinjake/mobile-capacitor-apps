import { createRng } from '@ld/utils/random/rng'
import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat } from 'three'

const SIZE = 256

/** Smooth random hills that meet themselves at the edges, so the picture can be laid side by side for ever. */
function hills(cells: number, seed: number): (x: number, y: number) => number {
  const rng = createRng(seed)
  const grid = Float32Array.from({ length: cells * cells }, () => rng.next())
  const soft = (t: number) => t * t * (3 - 2 * t)
  return (x, y) => {
    const u = x / SIZE * cells
    const v = y / SIZE * cells
    const x0 = Math.floor(u)
    const y0 = Math.floor(v)
    const fx = soft(u - x0)
    const fy = soft(v - y0)
    const point = (px: number, py: number) => grid[(py % cells) * cells + px % cells]!
    return (point(x0, y0) * (1 - fx) + point(x0 + 1, y0) * fx) * (1 - fy) + (point(x0, y0 + 1) * (1 - fx) + point(x0 + 1, y0 + 1) * fx) * fy
  }
}

/** How far each place is from the nearest of some scattered points: what clods of earth look like. */
function clods(cells: number, seed: number): (x: number, y: number) => number {
  const rng = createRng(seed)
  const points = Array.from({ length: cells * cells }, () => [rng.next(), rng.next()] as const)
  return (x, y) => {
    const u = x / SIZE * cells
    const v = y / SIZE * cells
    const x0 = Math.floor(u)
    const y0 = Math.floor(v)
    let least = 9
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const [px, py] = points[((y0 + dy + cells) % cells) * cells + (x0 + dx + cells) % cells]!
        least = Math.min(least, (x0 + dx + px - u) ** 2 + (y0 + dy + py - v) ** 2)
      }
    }
    return Math.min(1, Math.sqrt(least))
  }
}

/** One small picture of noise that all the shaders share. Red is broad, green is finer, blue is clods, alpha is grit. */
export function createNoise(): DataTexture {
  const broad = [hills(4, 1), hills(8, 2), hills(16, 3)] as const
  const fine = [hills(16, 4), hills(32, 5), hills(64, 6)] as const
  const lumps = clods(20, 7)
  const smallLumps = clods(44, 8)
  const grit = createRng(9)
  const data = new Uint8Array(SIZE * SIZE * 4)
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const i = (y * SIZE + x) * 4
      data[i] = 255 * (broad[0](x, y) * 0.55 + broad[1](x, y) * 0.3 + broad[2](x, y) * 0.15)
      data[i + 1] = 255 * (fine[0](x, y) * 0.5 + fine[1](x, y) * 0.32 + fine[2](x, y) * 0.18)
      data[i + 2] = 255 * (1 - (lumps(x, y) * 0.65 + smallLumps(x, y) * 0.35))
      data[i + 3] = 255 * grit.next()
    }
  }
  const texture = new DataTexture(data, SIZE, SIZE, RGBAFormat)
  texture.wrapS = RepeatWrapping
  texture.wrapT = RepeatWrapping
  texture.magFilter = LinearFilter
  texture.minFilter = LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}
