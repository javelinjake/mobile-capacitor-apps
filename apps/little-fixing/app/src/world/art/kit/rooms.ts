import type { Brush } from '../paint'
import type { Look } from './looks'
import type { Foot } from './papers'
import { box, picture, scatter, shade } from '../paint'
import { FLOORS } from './floors'
import { FEET, PAPERS } from './papers'

/** How big a room is. The first tile is at `left`, `top` in its picture, the same as your bedroom and the kitchen. */
export interface RoomShape {
  /** In tiles. */
  across: number
  down: number
  /** The back wall in art pixels, foot and all: 48 in a house, 58 in a shop, 74 in a works. */
  tall?: number
  /** The wall along the bottom: 12, or 20 to fit stairs going down through it. */
  front?: number
}

export interface RoomLooks {
  wall?: Look
  /** The bottom of the back wall: a skirting board, or panelling. */
  foot?: Foot
  /** The colour of a picture rail, if there is one. */
  rail?: string
  floor?: Look
  /** The cut top of the walls round it, left, right and front. */
  frame?: string
}

const SIDE = 10
const LINTEL = 4
export const FRAME = '#5B3426'

/** Where things go in the picture: `left` and `top` of the first tile, and how big the whole picture is. */
export function roomPicture({ across, down, tall = 48, front = 12 }: RoomShape) {
  const top = LINTEL + tall
  return { left: SIDE, top, width: across * 16 + SIDE * 2, height: top + down * 16 + front }
}

/** The empty room: back wall, floor, and the cut tops of the other three walls. Paint this first. */
export function roomShell(brush: Brush, shape: RoomShape, looks: RoomLooks = {}) {
  const { left, top, width, height } = roomPicture(shape)
  box(brush, looks.frame ?? FRAME, 0, 0, width, height)
  backWall(brush, left, LINTEL, shape.across * 16, top - LINTEL, looks)
  const floor = looks.floor ?? FLOORS.boards
  floor(brush, left, top, shape.across * 16, shape.down * 16)
  // The back wall's own shadow.
  shade(brush, left, top, shape.across * 16, 5, 0.2)
}

/** One stretch of wall you can see the face of, from its top to where it meets the floor. */
export function backWall(brush: Brush, x: number, y: number, width: number, height: number, { wall = PAPERS.sand, foot = FEET.brown, rail }: RoomLooks = {}) {
  const above = rail ? 8 : 0
  wall(brush, x, y + above, width, height - foot.tall - above)
  if (rail)
    pictureRail(brush, x, y, width, rail)
  foot.paint(brush, x, y + height - foot.tall, width, foot.tall)
}

/** Plain plaster above it, and the paper starts underneath. */
function pictureRail(brush: Brush, x: number, y: number, width: number, colour: string) {
  box(brush, '#F6EBCF', x, y, width, 6)
  box(brush, colour, x, y + 6, width, 2)
  box(brush, 'rgba(255, 255, 255, 0.35)', x, y + 6, width, 1)
  shade(brush, x, y + 8, width, 1, 0.16)
}

/**
 * A wall across the middle of a room, facing you: its cut top, 6 deep, then its face. `y` is the top of it and it is
 * `tall` in all, so what stands behind it is hidden. Leave a gap between two of them for a doorway.
 */
export function innerWall(brush: Brush, x: number, y: number, width: number, looks: RoomLooks & { tall?: number } = {}) {
  const { tall = 38, frame = FRAME } = looks
  box(brush, frame, x, y, width, 6)
  backWall(brush, x, y + 6, width, tall - 6, looks)
  shade(brush, x, y + tall, width, 4, 0.2)
}

/** A wall going away from you: only its cut top shows. 6 wide. */
export function innerWallAway(brush: Brush, x: number, y: number, height: number, frame = FRAME) {
  box(brush, frame, x, y, 6, height)
  shade(brush, x + 6, y, 2, height, 0.16)
}

/** How far the back wall of a round room has come forward at `x` across the floor. Tiles behind it cannot be walked on. */
export function bend(width: number, x: number, deep: number) {
  const across = (x + 0.5) * 2 / width - 1
  return Math.round(deep * (1 - Math.sqrt(1 - across ** 2)))
}

/** A round room, for a dome or a lighthouse: the back wall comes forward at the sides and the front corners are cut. */
export function roundShell(brush: Brush, shape: RoomShape, looks: RoomLooks & { deep?: number } = {}) {
  const { deep = 40, frame = FRAME } = looks
  const { left, top, width, height } = roomPicture(shape)
  const inside = shape.across * 16
  const straight = picture(width, height, straightBrush => roomShell(straightBrush, shape, looks))
  box(brush, frame, 0, 0, width, height)
  for (let x = 0; x < inside; x++) {
    const down = bend(inside, x, deep)
    const floor = shape.down * 16 - down
    // The floor first, then the wall a column at a time, slid down over it.
    brush.drawImage(straight, left + x, top + 5, 1, floor - 5, left + x, top + 5, 1, floor - 5)
    brush.drawImage(straight, left + x, LINTEL, 1, top - LINTEL + 5, left + x, LINTEL + down, 1, top - LINTEL + 5)
  }
}

/** Dust and wear on a floor, so a big one is not too clean. `colour` is a little darker than the floor. */
export function wear(brush: Brush, x: number, y: number, width: number, height: number, colour: string, salt = 0) {
  for (let spot = 0; spot < width * height / 330; spot++)
    box(brush, colour, x + 2 + Math.floor(scatter(spot, 4, salt) * (width - 6)), y + 4 + Math.floor(scatter(spot, 5, salt) * (height - 8)), 2, 1)
}
