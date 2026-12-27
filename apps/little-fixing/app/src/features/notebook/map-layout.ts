import type { NearbyId } from '@ld/little-fixing-core'

/**
 * Where everything is on the map, in art pixels: across from the middle of the picture, and down from the top. The
 * picture and the names over it both go by this. Everything keeps within 72 pixels of the middle, so the narrowest phone
 * shows all of it, and a wider page only shows more sea.
 */

export const MAP = { width: 480, height: 312 }
/** Points to one art pixel. */
export const MAP_SCALE = 2

export interface Spot {
  /** The middle of what is drawn there, and the ground it stands on. */
  x: number
  y: number
  /** Where you stand when you are there. */
  you: { x: number, y: number }
  /** The top of its name, and which side of the picture the name keeps to. */
  name: { y: number, side: 'left' | 'middle' | 'right' }
}

export const SPOTS: Record<NearbyId, Spot> = {
  station: { x: -44, y: 41, you: { x: -14, y: 44 }, name: { y: 44, side: 'left' } },
  observatory: { x: 44, y: 38, you: { x: 14, y: 44 }, name: { y: 44, side: 'right' } },
  allotments: { x: -52, y: 98, you: { x: -2, y: 101 }, name: { y: 101, side: 'left' } },
  works: { x: 44, y: 98, you: { x: 12, y: 101 }, name: { y: 101, side: 'right' } },
  street: { x: 0, y: 153, you: { x: -48, y: 158 }, name: { y: 157, side: 'middle' } },
  home: { x: -46, y: 208, you: { x: -18, y: 211 }, name: { y: 211, side: 'left' } },
  harbour: { x: 52, y: 206, you: { x: 14, y: 212 }, name: { y: 211, side: 'right' } },
  pier: { x: -52, y: 278, you: { x: -20, y: 281 }, name: { y: 282, side: 'left' } },
  lighthouse: { x: 52, y: 277, you: { x: 28, y: 281 }, name: { y: 282, side: 'right' } },
}

/** The beach is not one of the nine, and nothing on it wants mending. It is only somewhere to go. Its name fits between the pier’s and the lighthouse’s when it says the sandbank as well. */
export const BEACH: Spot = { x: -6, y: 302, you: { x: -14, y: 306 }, name: { y: 255, side: 'middle' } }
