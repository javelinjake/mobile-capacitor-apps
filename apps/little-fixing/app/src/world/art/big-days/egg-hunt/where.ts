import { EGG } from './eggs'

/**
 * Where an egg goes in the picture for each of the thirty places, in the street’s own pixels or the garden’s: its middle, and
 * where it stops showing. `peeps` is for one that is behind something or in it, and is how many rows of it there are to see.
 */

export interface Spot {
  x: number
  feet: number
  peeps?: number
  /** Where somebody looks at it from. Left out, it is the pavement below it, or the front above. */
  from?: { x: number, feet: number }
}

export const SPOTS: Record<string, Spot> = {
  // Along the street
  'letterbox': { x: 72, feet: 149, peeps: 5 },
  'post-box': { x: 89, feet: 137 },
  'lamp': { x: 120, feet: 163 },
  'tomatoes': { x: 137, feet: 162, peeps: 6 },
  'egg-box': { x: 155, feet: 170, peeps: 6 },
  'tea-board': { x: 212, feet: 171 },
  'awning': { x: 238, feet: 125, peeps: 6 },
  'cakes': { x: 235, feet: 155 },
  'cup-sign': { x: 246, feet: 97 },
  'tulips': { x: 322, feet: 157, peeps: 6 },
  'stones': { x: 381, feet: 157, peeps: 5 },
  'big-sign': { x: 396, feet: 89 },
  'drainpipe': { x: 422, feet: 160 },
  'basket': { x: 446, feet: 153, peeps: 6 },
  'arthur': { x: 552, feet: 167 },
  'bus-stop': { x: 600, feet: 169 },
  // Back along the front
  'telescope': { x: 573, feet: 299 },
  'fitz-hat': { x: 520, feet: 267 },
  'lifebelt': { x: 464, feet: 321 },
  'bin': { x: 364, feet: 304 },
  'bench': { x: 288, feet: 301, peeps: 7 },
  'sandwiches': { x: 230, feet: 302, peeps: 6 },
  'tub': { x: 206, feet: 307, peeps: 6 },
  'sandcastle': { x: 138, feet: 362, peeps: 7 },
  'deckchairs': { x: 112, feet: 313 },
  'hut-roof': { x: 55, feet: 327 },
  // Home
  'cat': { x: 160, feet: 256, peeps: 6, from: { x: 186, feet: 256 } },
  'doorstep': { x: 216, feet: 113, from: { x: 216, feet: 134 } },
  'water-butt': { x: 152, feet: 95, peeps: 5, from: { x: 170, feet: 128 } },
  'beans': { x: 256, feet: 137, peeps: 6, from: { x: 256, feet: 156 } },
}

/** Where whoever is looking walks on the street: along the pavement, and back along the front. The road is between the two. */
export const LANES = { up: 191, front: 293 }
const ROAD = 240

/** Beside it and not in front of it, so that you can see what they cannot. */
const BESIDE = 13

/** Where somebody stands who has come to that place. */
export function standsAt(place: string): { x: number, feet: number } {
  const { x, feet, from } = SPOTS[place]!
  return from ?? { x: x + BESIDE, feet: feet < ROAD ? LANES.up : LANES.front }
}

/** Its top left corner. */
export const cornerOf = ({ x, feet, peeps = EGG.height }: Spot) => ({ x: x - Math.floor(EGG.width / 2), y: feet - peeps })
