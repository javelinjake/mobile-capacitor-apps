import type { Brush } from '../paint'
import { boothInside } from '../kit/counters'
import { checked } from '../kit/floors'
import { wallLamp } from '../kit/lamps'
import { writeMiddle } from '../kit/letters'
import { FEET, PAPERS } from '../kit/papers'
import { canopy, canopyPost, roof } from '../kit/roofs'
import { backWall } from '../kit/rooms'
import { oval } from '../kit/shapes'
import { shelf } from '../kit/shelves'
import { chimney, fascia } from '../kit/signs'
import { chalkboard, clock } from '../kit/wall-things'
import { wall } from '../kit/walls'
import { box, outlined, PLUM, shade } from '../paint'

/** The ticket hall and the buffet, with the front taken off so you can see in: the back wall, the floor, and what never moves. */

const TOP = -14
/** Where the floor meets the back wall, and where it meets the platform. */
const BACK = 64
const FRONT = 112
const HALL = { left: 112, right: 304 }
const BUFFET = { left: 304, right: 432 }
/** The posts along the back of the hall, and the lamps on the middle two. */
const POSTS = [123, 181, 235, 293]
export const HALL_LAMPS = [175, 229]
export const CLOCK = { x: 188, y: 0, size: 41 }
export const CHIMNEY = { x: 398, y: -72 }

export function building(brush: Brush) {
  hall(brush)
  buffet(brush)
  for (const x of [HALL.left - 4, HALL.right - 3, BUFFET.right - 4])
    cutWall(brush, x, x === HALL.right - 3 ? 100 : FRONT + 2)
  chimney(brush, CHIMNEY.x, CHIMNEY.y)
  roof(brush, 103, -64, 339, { kind: 'glass', deep: 36, lean: 10 })
  canopy(brush, 103, -31, 339)
}

function hall(brush: Brush) {
  const { left, right } = HALL
  wall(brush, left - 4, TOP, right - left + 8, BACK - TOP, 'sandstone')
  // Under the wall between them as well, which stops short.
  floor(brush, left, right + 4, '#EADBC0', '#D9BE97')
  for (const post of POSTS)
    canopyPost(brush, post - 11, TOP, BACK - TOP)
  poster(brush, 131, 3)
  boothInside(brush, 132, 36)
  clock(brush, CLOCK.x, CLOCK.y, { hours: 0, minutes: 0, size: CLOCK.size, hasHourHand: false })
  // Only the face: its hands go round, so they are put on after.
  oval(brush, '#FFFDF4', CLOCK.x + 8, CLOCK.y + 7, CLOCK.size - 17, CLOCK.size - 16)
  for (const lamp of HALL_LAMPS)
    wallLamp(brush, lamp, 10)
}

function buffet(brush: Brush) {
  const { left, right } = BUFFET
  backWall(brush, left + 4, TOP, right - left - 8, BACK - TOP, { wall: PAPERS.mint, foot: FEET.tealPanels })
  floor(brush, left + 4, right, '#F3E6CB', '#DFA893')
  fascia(brush, 344, 0, 50, 'Buffet', { board: '#A03A50', ink: '#FFF3DC' })
  chalkboard(brush, 313, 15, 'Tea', { wide: 32, tall: 28 })
  shelf(brush, 350, 16, 72, 'cups', { salt: 5 })
  shelf(brush, 372, 32, 50, 'jars', { salt: 8 })
}

/** A tiled floor with the shade of the wall on it, and a stone sill where the front would be. */
function floor(brush: Brush, left: number, right: number, light: string, dark: string) {
  checked(light, dark, { size: 8 })(brush, left, BACK, right - left, FRONT - BACK)
  shade(brush, left, BACK, right - left, 4, 0.18)
  box(brush, '#EFE7DB', left, FRONT - 1, right - left, 2)
  box(brush, '#A89C8C', left, FRONT + 1, right - left, 1)
}

/** A wall going away from you, 8 wide, cut where the front was. The brick shows at the end of it. */
function cutWall(brush: Brush, x: number, foot: number) {
  box(brush, PLUM, x, TOP, 8, foot - TOP)
  box(brush, '#B98257', x + 1, TOP, 6, foot - TOP - 13)
  box(brush, '#E9C39A', x + 1, TOP, 2, foot - TOP - 13)
  box(brush, '#D9AA7C', x + 1, foot - 13, 6, 12)
  for (const course of [4, 8])
    box(brush, '#C48F62', x + 1, foot - 13 + course, 6, 1)
  shade(brush, x + 8, BACK, 2, foot - BACK, 0.16)
}

/** COME AND SEE THE LIGHT, 42 by 30: a night, a lighthouse and a great deal of yellow. */
function poster(brush: Brush, x: number, y: number) {
  outlined(brush, '#263557', x, y, 42, 31)
  for (let row = 0; row < 11; row++) {
    const reach = 4 + Math.round(row * 0.5)
    box(brush, '#F2C14E', x + 2, y + 9 - Math.floor(reach / 2) + Math.floor(row / 3), 17 - row, 1)
  }
  for (let along = 0; along < 18; along++) {
    const half = 1 + Math.floor(along / 4)
    box(brush, '#FFE08A', x + 24 + along - 1, y + 7 - half, 1, half * 2)
    box(brush, '#FFE08A', x + 18 - along, y + 7 - half, 1, half * 2)
  }
  for (let band = 0; band < 4; band++)
    box(brush, band % 2 === 0 ? '#FFF8EA' : '#E8604E', x + 18, y + 9 + band * 3, 6, 3)
  box(brush, PLUM, x + 18, y + 4, 6, 1)
  box(brush, '#FFF3C4', x + 19, y + 5, 4, 4)
  box(brush, '#3FA3C4', x + 1, y + 20, 40, 2)
  box(brush, '#FFF3DC', x + 1, y + 22, 40, 8)
  writeMiddle(brush, 'The light', x, y + 23, 42, '#B23F3A')
  // One corner has come away.
  box(brush, '#D9AA7C', x + 38, y, 4, 2)
  box(brush, '#D9AA7C', x + 40, y + 2, 2, 2)
  box(brush, '#C9B78E', x + 37, y + 1, 2, 3)
}
