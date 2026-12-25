/** Where everything is round the inside of the tram, in art pixels, with the map's first tile at 0, 0. */

/** The floor of it: 12 tiles by 4. */
export const FLOOR = { width: 192, height: 64 }

/** The whole picture, with the street at both ends for a phone held sideways. */
export const TRAM_PICTURE = { x: -232, y: -104, width: 656, height: 224 }

/** Where the houses stand, a little under the windows, and the road and its rails further down. */
export const STREET = { feet: -12, kerb: 18, road: 22, rails: 91 }

/** The village goes round again after this long, and the hills behind it after this long. */
export const LAP = { village: 960, hills: 480 }

/** The windows: where the row starts, how far from one to the next, and the glass in each. */
export const WINDOWS = { x: 54, every: 34, count: 4, y: -46, wide: 28, tall: 32 }
/** Len's own. */
export const DRIVERS_WINDOW = { x: 4, wide: 30 }

/** What a phone held upright can see: the tram, and hardly anything over it or under it. */
export const BOUNDS = { x: -20, y: -72, width: 232, height: 172 }
