/** Where things are in the lane, in art pixels, with the map's first tile at 0, 0. For the picture and for whatever stands or shines on it. */

/** 40 by 24 tiles, with 6 more painted at each side, 10 above for the trains, and 3 below. */
export const LANE_PICTURE = { left: 96, top: 160, width: 832, height: 600 }

/** Where every building stands, and the arches. */
export const FRONTS = 96
/** The viaduct: the top of its parapet, where a train's wheels are, and the top of the arches. */
export const VIADUCT = { top: -80, rails: -76, crown: -44, springs: 0 }
/** The left of a pier, how wide each is, and how far to the next. The one with the pads is `foot`. */
export const PIERS = { first: -128, wide: 32, apart: 112, count: 9, foot: 544 }

export const TEA_ROOM = { x: 192, width: 128, height: 62 }
export const TOWER = { x: 352, width: 80, height: 158, roof: 52 }
/** The clock on the front of the tower, 34 across. */
export const CLOCK = { x: 375, y: 4, size: 34 }
export const LAMP_POST = { x: 161, feet: 143 }
/** The other one, which has never given anybody any trouble. */
export const GOOD_LAMP = { x: 449, feet: 143 }
/** The branch line, and the boards beside it. */
export const PLATFORM = { left: 16, right: 160, top: 96, bottom: 128 }
/** The wall along the bottom of the lane, and the two flights of steps through it. */
export const WALL = { top: 176, bottom: 208, steps: [128, 480] }
export const BROOK = { top: 288, bottom: 320, planks: 288 }
export const POND = { x: 366, y: 222, width: 100, height: 52 }
