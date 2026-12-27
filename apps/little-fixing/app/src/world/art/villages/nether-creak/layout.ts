/** Where things are round the mill pond, in art pixels, with the map's first tile at 0, 0. For the picture and for whatever stands or moves on it. */

/** 42 by 26 tiles, with 6 more painted at each side, 9 above for the roof of the mill, and 3 below. */
export const POND_PICTURE = { left: 96, top: 144, width: 864, height: 608 }

/** Where both buildings stand, one on each bank. */
export const FRONTS = 96
export const PLATFORM = { left: 16, right: 144, top: 96, bottom: 128 }
/** Low and wide, under a boat. The door is a tile wide, at the twelfth. */
export const FERRY_HOUSE = { x: 146, width: 78, height: 44, door: 28 }
/** Three floors, on the other side of the water. */
export const MILL = { x: 500, width: 146, height: 104, door: 58 }
/** The middle of the wheel, and how far out its paddles go. */
export const WHEEL = { x: 480, y: 57, out: 35 }

/** The two landing stages: straight across from each other, with the ferry in between. */
export const STAGES = { top: 176, bottom: 208, home: { left: 192, right: 240 }, mill: { left: 432, right: 480 } }
/** The ferry, and how far its left side goes from one stage to the other. */
export const FERRY = { width: 42, height: 34, feet: 208, home: 239, goes: 152, short: 24 }

/** The water a row at a time: how far down, and where the bank is on each side. In between, it wanders from one to the next. */
export const SHORE = [
  [50, 312, 372],
  [56, 268, 420],
  [66, 240, 440],
  [92, 225, 446],
  [126, 225, 447],
  [132, 224, 462],
  [204, 224, 464],
  [214, 211, 464],
  [252, 209, 463],
  [260, 225, 449],
  [284, 228, 445],
  [292, 260, 412],
  [300, 274, 398],
  [306, 318, 354],
] as const satisfies readonly (readonly [y: number, left: number, right: number])[]

/** Where it goes out again, and the planks over it that nobody mentions. */
export const STREAM = { left: 321, right: 351, top: 302 }
export const PATH = { top: 320, bottom: 352, bridge: { left: 302, right: 370 } }

/** The few colours of it that the map in the notebook wants too. */
export const POND = { deep: '#3E8C8E', light: '#CDEDE0', pane: '#6FA9C9', tiles: '#C4603C' } as const
