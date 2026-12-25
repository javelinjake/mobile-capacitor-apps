import { roomPicture } from '../kit/rooms'

/** Where everything in Unit 4 is, in art pixels from its first tile: the picture and the sprites both go by these. */

export const SHAPE = { across: 48, down: 24, tall: 78, front: 12 }
export const WORKS_PICTURE = roomPicture(SHAPE)
/** Violet iron, where the walls are cut through, and the light along its edge. */
export const FRAME = '#463A66'
export const FRAME_LIGHT = '#6A5E90'
/** How high the back wall goes up from the floor. */
export const TOP = -SHAPE.tall

/** The pattern room and the wall in front of it, with the doorway in the middle. */
export const PATTERN = { wide: 160, tall: 112 }
export const INNER = { y: 112, tall: 48, wide: 176, gap: { x: 96, wide: 32 } }
export const HILL_DOOR = { x: 125, y: -32 }

/** Under the skylight. */
export const PASSAGE = { x: 176, wide: 48 }
export const SKYLIGHT = { x: 178, y: TOP + 2, wide: 44, tall: 26 }

/** The three printer bays, from the left edge of each to the rail after it, and the middle of the chain across. */
export const BAYS = [
  { x: 240, wide: 192, tables: [{ x: 240, y: -3 }, { x: 240, y: 52 }, { x: 240, y: 116 }], across: 4, windows: [250, 316, 382] },
  { x: 464, wide: 144, tables: [{ x: 464, y: -3 }, { x: 464, y: 52 }], across: 3, windows: [480, 554] },
  { x: 624, wide: 144, tables: [{ x: 640, y: -3 }, { x: 640, y: 52 }], across: 3, windows: [636, 712] },
] as const
/** How far apart printers stand, which is room for a large one, and how far down a table their feet are. */
export const PITCH = 44
export const FEET_ON_TABLE = 12
/** A row of four is eleven tiles, and a row of three is eight and a bit. */
export const tableWide = (across: number) => across === 4 ? 176 : 128
export const pitchOf = (across: number) => across === 4 ? PITCH : 42.5

/** The iron columns at the ends of the rails between them. The second is further back, to leave room for the shelf. */
export const COLUMNS = [{ x: 224, feet: 176 }, { x: 440, feet: 161 }, { x: 608, feet: 176 }, { x: 760, feet: 176 }] as const
export const CHAIN = { feet: 175 }
export const SHELF = { x: 432, feet: 175 }

/** The window at the end of the pattern room, and all of them. */
export const DRAWING_WINDOW = 72
export const WINDOW = { wide: 34, tall: 46, y: TOP + 4 }
export const WINDOWS = [DRAWING_WINDOW, ...BAYS.flatMap(({ windows }) => windows)]

export const AISLE = { y: 176, tall: 48 }
export const GEAR = { x: 112, feet: 288 }

export const CANTEEN = { x: 256, wide: 224, wall: 224, floor: 272, tables: [288, 384] }
/** The wall at the end of it, with a way through to the packing floor. */
export const CANTEEN_END = { x: 483, gap: { y: 320, tall: 32 } }

export const BELT = { x: 544, wide: 224, feet: 271 }
/** The little truck, at the end of its rails. */
export const TRUCK = { x: 701, feet: 210 }
/** The chalk gear on the floor of the second bay. */
export const CHALK = { x: 474, y: 83 }
