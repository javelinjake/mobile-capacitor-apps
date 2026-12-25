/** Where things are on the high street, for everything that paints a bit of it. In art pixels, with the map's first tile at 0, 0. */

/** From behind the houses to the sea: 44 by 24 tiles, with more painted at both sides and below for a wide screen. */
export const STREET_PICTURE = { left: 128, width: 960, height: 432 }

/** Where each strip starts, from the houses' feet down. */
export const STRIPS = { pavement: 160, road: 208, promenade: 272, railings: 335 }

/** The top of the first tram rail. */
export const RAILS = 244

/** Where you can walk down on to the beach. */
export const BEACH_STEPS = { x: 144, width: 32 }

/** Where the sand stops, however far along you are. The beach runs out towards the harbour. */
export function shoreAt(x: number): number {
  const along = Math.min(1, Math.max(0, (x - 200) / 400))
  return Math.round(371 - 26 * (along * along * (3 - 2 * along)))
}
