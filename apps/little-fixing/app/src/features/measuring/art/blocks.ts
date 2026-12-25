import type { Shape, Stuff, Tone } from './carve'
import { INK } from '@/world/art/icons/ink'
import { carve, DEEP, STUFF } from './carve'
import { roundTone } from './rounds'

/** Things seen from the side, with a straight edge for each jaw. */

const WIDEST_BEVEL = 6

/** Light from the left on something flat. */
function flatTone([lit, face, shade]: Stuff, x: number, width: number): string {
  const bevel = Math.max(1, Math.min(WIDEST_BEVEL, Math.round(width * 0.18)))
  if (x < bevel)
    return lit
  return x >= width - bevel ? shade : face
}

/** Changes one place, in pixels. Undefined leaves it as it was. */
type Mark = (x: number, y: number, width: number, height: number) => string | null | undefined

export function slab(stuff: Stuff, mark?: Mark): Shape {
  return (span, tall) => {
    const width = span - 1
    const height = Math.round(tall * 0.9)
    return carve(width, height, (x, y) => {
      const marked = mark?.(x, y, width, height)
      if (marked !== undefined)
        return marked
      return y === height - 1 ? stuff[3] : flatTone(stuff, x, width)
    })
  }
}

export const grain: Mark = (x, y, width) => (x === Math.round(width * 0.4) && y % 23 < 15) || (x === Math.round(width * 0.68) && y % 31 > 12) ? STUFF.wood[2] : undefined

/** Light sliding down a pane of glass. */
export const shine: Mark = (x, y) => (x + y) % 26 < 4 ? INK.W : undefined

export const seam: Mark = (_x, y, _width, height) => y === Math.round(height * 0.72) ? STUFF.ivory[3] : undefined

/** A round barrel or pole from the side: the light runs down it. */
export const bands: Mark = (_x, y, _width, height) => y === 5 || y === height - 7 ? INK.D : undefined

export function square(stuff: Stuff): Shape {
  return (span) => {
    const size = span - 1
    return carve(size, size, (x, y) => {
      const bevel = Math.max(2, Math.round(size * 0.12))
      if (y < bevel || x < bevel)
        return x + y > size * 1.3 ? stuff[1] : stuff[0]
      return x >= size - bevel || y >= size - bevel ? stuff[3] : stuff[1]
    })
  }
}

/** A thread: ridges that lean, and an edge like a saw. */
export function thread(stuff: Stuff): Shape {
  const PITCH = 5
  return (span, tall) => {
    const width = span - 1
    return carve(width, Math.round(tall * 0.9), (x, y) => {
      const turn = (y + Math.floor(x / width * 3)) % PITCH
      if ((x === 0 || x === width - 1) && y % PITCH === 0)
        return null
      return turn === 0 ? stuff[3] : turn === 1 ? stuff[0] : flatTone(stuff, x, width)
    })
  }
}

/** The teeth of a gear, seen edge on. */
export function teeth(stuff: Stuff): Shape {
  const PITCH = 11
  return (span, tall) => {
    const width = span - 1
    return carve(width, Math.round(tall * 0.9), (x, y) => {
      const step = y % PITCH
      if (step > 7)
        return stuff[3]
      return step === 0 ? stuff[0] : flatTone(stuff, x, width)
    })
  }
}

/** One tooth of a gear, wide at the bottom. */
export function tooth(stuff: Stuff): Shape {
  return (span, tall) => {
    const width = span - 1
    const height = Math.min(tall - 2, Math.round(width * 1.1))
    return carve(width, height, (x, y) => {
      const spread = Math.min(1, 0.56 + y / height * 0.72)
      const across = Math.abs((x + 0.5) / width * 2 - 1)
      if (across > spread)
        return null
      return y < 3 ? stuff[0] : flatTone(stuff, x, width)
    })
  }
}

/** One tooth of a ghost, wide at the top. */
export const fang: Shape = (span, tall) => {
  const width = span - 1
  const height = Math.min(tall - 2, Math.round(width * 1.35))
  return carve(width, height, (x, y) => {
    const across = Math.abs((x + 0.5) / width * 2 - 1)
    if (across > Math.min(1, 1.12 - (y / height) ** 1.7))
      return null
    return y < height * 0.16 ? INK.k! : flatTone(STUFF.ivory, x, width)
  })
}

/** A ledge that sticks out, and what it sticks out of. */
export function lip(stuff: Stuff): Shape {
  return (span, tall) => {
    const width = span - 1
    const height = Math.round(tall * 0.9)
    const ledge = Math.round(height * 0.6)
    const post = Math.round(width * 0.46)
    const top = Math.round(height * 0.3)
    return carve(width, height, (x, y) => {
      if (x < post)
        return x < 3 ? stuff[0] : stuff[1]
      if (y < top || y > ledge)
        return null
      return y < top + 4 ? stuff[0] : y > ledge - 3 ? stuff[3] : stuff[1]
    })
  }
}

/** A finger from the grabber, lying on its side: a knuckle, a bend and a tip. */
export const finger: Shape = (span, tall) => {
  const width = span - 1
  const height = Math.min(tall - 2, Math.round(width * 0.52))
  const thick = height * 0.56
  const knuckle = thick * 0.62
  const tone: Tone = (x, y) => {
    const along = x / width
    const top = (height - thick) * (1 - Math.sin(along * Math.PI * 0.94)) * 0.9
    const fromKnuckle = Math.hypot(x + 0.5 - knuckle, y + 0.5 - top - thick / 2)
    if (fromKnuckle < knuckle * 0.36)
      return DEEP
    const deep = thick * (1 - along * 0.45)
    const isIn = y >= top && y < top + deep
    if (!isIn && (along > 0.3 || fromKnuckle > knuckle))
      return null
    return y < top + 3 ? STUFF.steel[0] : y > top + deep - 4 ? STUFF.steel[3] : STUFF.steel[1]
  }
  return carve(width, height, tone)
}

/** The ghost’s bottom jaw, from the front, with most of its teeth. */
export const jaw: Shape = (span, tall) => {
  const width = span - 1
  const height = Math.min(tall - 2, Math.round(width * 0.62))
  const gums = Math.round(height * 0.24)
  return carve(width, height, (x, y) => {
    const across = (x + 0.5) / width * 2 - 1
    if (y < gums) {
      const step = Math.floor(x / width * 7)
      return step % 2 === 0 ? flatTone(STUFF.ivory, x - step * width / 7, width / 7) : null
    }
    const down = (y - gums) / (height - gums)
    return Math.hypot(across, down * 0.98) > 1 ? null : roundTone(STUFF.leaf, across * 0.9, down * 0.95 - 0.3)
  })
}
