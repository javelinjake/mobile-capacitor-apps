/** Where everything on the pier is, in art pixels from the map's first tile. The pictures and the places both read it here. */

/** The whole picture: the shore at the left, and a lot of sea at the right. */
export const PIER_PICTURE = { left: 48, top: 64, width: 1056, height: 432 }

/** Where the pavement stops and the planks start. */
export const SHORE = 112
/** The planks: their far edge, their near edge, and where they get narrow. */
export const DECK = { top: 90, bottom: 250, right: 784 }
/** The last bit of the pier, with the bench on it. */
export const END = { top: 122, bottom: 218, right: 886 }

export const ROAD = { top: 254, bottom: 322, rails: 286 }

/** The big wheel stands in the sea. Its bottom goes by behind the edge of the planks. */
export const WHEEL = { x: 200, y: 54, reach: 78 }

/** And one by the wheel, looped along the front of the railing. */
export const LOOPS = [{ from: 226, to: 284 }]

/** The arcade's wall, and the ground in front of it. */
export const ARCADE = { x: 288, feet: 128 }

/** Every street lamp: its left edge and its feet. */
export const LAMPS = [
  { name: 'lamp-shore', x: 1, feet: 112 },
  { name: 'lamp-stall', x: 257, feet: 207 },
  { name: 'lamp-organ', x: 385, feet: 127 },
  { name: 'lamp-dodgems', x: 609, feet: 223 },
  { name: 'lamp-end', x: 801, feet: 143 },
]

/** Strings of bulbs behind the railings, from post to post. */
export const STRINGS = [
  { from: 566, to: 616, y: 50, sag: 8 },
  { from: 616, to: 699, y: 46, sag: 8 },
  { from: 699, to: 782, y: 46, sag: 8 },
]
