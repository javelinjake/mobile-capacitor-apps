/** Where things are at Great Wobbling, in art pixels, with each map's first tile at 0, 0. For the pictures and for whatever stands or moves on them. */

/** The platform: 42 by 24 tiles, 6 more painted at each side, 2 below, and 19 above for the mountain that the cable goes up. */
export const PLATFORM_PICTURE = { left: 96, top: 304, width: 864, height: 720 }

/** The three decks, from the railcar's to the cable car's. All of them go from the same back edge to the same front one. */
export const DECK = { back: 96, front: 256 }
export const DECKS = [{ left: 16, right: 208 }, { left: 256, right: 448 }, { left: 496, right: 656 }] as const
/** The planks between them. */
export const BRIDGE = { top: 160, bottom: 192 }

/** The café, on the middle deck: the door is a tile wide, at the twenty-second. */
export const CAFE = { x: 264, width: 160, height: 50, door: 70 }
/** The spirit level along the front of it, and the glass in the middle of that. */
export const LEVEL = { x: 300, y: 26, width: 118, height: 15, glass: 40 }

/** The beam that the workbench rolls along, in front of all three decks, and the left of the bench for each way it leans. */
export const TROLLEY = { feet: 272, left: 80, level: 340, right: 548 }

/** The cable car at each end: where the middle of its floor is, and its feet. */
export const CAR = { width: 46, height: 52, floor: 8 }
export const DOCK = { x: 592, feet: 96 }
export const TOP_DOCK = { x: 64, feet: 96 }
/** How far the cable goes up the mountain before it goes behind something, from the dock. */
export const CLIMB = { x: 74, y: -330 }

/** The top station: 26 by 16, with 6 more at each side, 9 above and 3 below. */
export const TOP_PICTURE = { left: 96, top: 144, width: 608, height: 448 }
/** The lip of the rock at the top: behind it is all sky and hills, and in front of it there is nothing at all. */
export const ROCK = { back: 84, front: 228 }
/** The lighthouse, a very long way off. */
export const FAR_LIGHT = { x: 314, y: 6 }

/** The few colours of it that the map in the notebook and the last scene want too. */
export const HIGH = { rock: '#A79FB4', rockLight: '#C6BFCF', rockShade: '#857C98', rockDark: '#655C7C', haze: '#B9D6DC', far: '#8FB9C6', valley: '#9CC49A', deck: '#C99A5B', car: '#E8604E', snow: '#FFFFFF', snowShade: '#D3E8F2' } as const
