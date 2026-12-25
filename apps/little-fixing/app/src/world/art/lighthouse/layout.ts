/** The lighthouse from the side, 20 by 40 tiles, with a bit of night at each side of it. */
export const TOWER_PICTURE = { x: -56, y: 0, width: 432, height: 656 }

/** The wall is cut through at both sides. Between the cuts is where you walk. */
export const TOWER = { left: 0, right: 320, cut: 30 }

/** The five floors, from the bottom: where feet go. Each has a strip of boards 16 deep, and then nothing until the next. */
export const FLOORS_AT = [608, 496, 384, 272, 160] as const
export const [STORES, BOAT, BUNKS, KITCHEN, OILS] = FLOORS_AT

/** Four flights and the last one, up to the light: the left edge of each, two tiles wide, and where it goes from and to. */
export const FLIGHTS = [
  { x: 224, from: STORES, to: BOAT },
  { x: 64, from: BOAT, to: BUNKS },
  { x: 224, from: BUNKS, to: KITCHEN },
  { x: 64, from: KITCHEN, to: OILS },
  { x: 224, from: OILS, to: 32 },
] as const

/** Windows in the back wall, high enough that nobody’s head is in front of the glass. Left and top of the panes. */
export const PANES = { wide: 24, tall: 32 }
export const WINDOWS = [
  { x: 46, y: STORES - 88 },
  { x: 180, y: BOAT - 90 },
  { x: 114, y: BUNKS - 90 },
  { x: 180, y: KITCHEN - 90 },
  { x: 112, y: OILS - 112 },
] as const

/** One lantern for each piece of the gear, in the order you pass them: the middle of its hook, and which ceiling. */
export const LANTERNS = [
  { x: 104, y: STORES - 94 },
  { x: 204, y: STORES - 94 },
  { x: 132, y: BOAT - 94 },
  { x: 97, y: BUNKS - 94 },
  { x: 128, y: KITCHEN - 94 },
  { x: 236, y: KITCHEN - 94 },
  { x: 164, y: OILS - 118 },
  { x: 202, y: 24 },
] as const
