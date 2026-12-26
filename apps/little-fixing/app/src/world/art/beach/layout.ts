/** Where things are on the beach, for everything that paints a bit of it. In art pixels, with the map's first tile at 0, 0. */

/** From the promenade at the top, down the sand and out to sea. */
export const TIDELINE_PICTURE = { left: 48, top: 48, width: 768, height: 336 }

/** The top of the sea wall, and the sand at the foot of it. */
export const WALL = { top: 12, foot: 60 }
/** Where the wall stops, and the grass comes down to the sand instead. */
export const WALL_ENDS = 452
/** The way up to the harbour, through the grass. */
export const PATH_UP = { x: 576, width: 32 }
/** The rocks at the harbour end. */
export const ROCKS_FROM = 636

/** Where the sand stops, when the sea is as far down as it goes. */
export const shoreAt = (x: number) => Math.round(200 + 3 * Math.sin(x / 74) + 2 * Math.sin(x / 31 + 1))
/** Where it starts to be wet: as far up as the sea has been since it was last dry. */
export const wetAt = (x: number) => Math.round(158 + 5 * Math.sin(x / 58 + 2) + 3 * Math.sin(x / 23))

/** Out past everything: sand in the middle, and sea all the way round. */
export const SANDBANK_PICTURE = { left: 48, top: 32, width: 512, height: 336 }
/** Where the village stops and the water starts, a long way off. */
export const HORIZON = 4
/** Its middle, and how far it goes each way. */
const BANK = { x: 206, y: 124, across: 164, down: 74 }

/** How far out from the middle of the sandbank somewhere is: under 1 is sand, and over it is sea. It is not quite round. */
export function outAt(x: number, y: number): number {
  const [across, down] = [(x - BANK.x) / BANK.across, (y - BANK.y) / BANK.down]
  const turn = Math.atan2(down, across)
  return Math.hypot(across, down) / (1 + 0.04 * Math.sin(turn * 2 + 1) + 0.022 * Math.sin(turn * 5 + 2) + 0.012 * Math.sin(turn * 11))
}
