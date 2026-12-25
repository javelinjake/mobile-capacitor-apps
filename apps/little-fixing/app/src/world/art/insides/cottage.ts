import type { Brush } from '../paint'
import { tones } from '../kit/colours'
import { mug, paintSideboard } from '../kit/cupboards'
import { FLOORS } from '../kit/floors'
import { floorLampLit } from '../kit/lamps'
import { write, writeMiddle } from '../kit/letters'
import { FEET, PAPERS } from '../kit/papers'
import { roomPicture, roomShell } from '../kit/rooms'
import { line, oval, roundThing } from '../kit/shapes'
import { framed } from '../kit/wall-things'
import { mat, rug, wayOut } from '../kit/ways'
import { windowIn, windowInNight } from '../kit/windows'
import { box, CORAL, courses, CREAM, outlined, picture, PLUM, shade, TEAL, YELLOW } from '../paint'

/** Len's cottage, 11 by 8: one fire, one chair, one radio, and most of a number 12. */
const SHAPE = { across: 11, down: 8, tall: 54, front: 12 }
export const COTTAGE_PICTURE = roomPicture(SHAPE)
const { left, top, width, height } = COTTAGE_PICTURE

const WINDOW = { x: 54, y: -51, wide: 48, tall: 32, view: 'street', curtains: 'yellow' } as const
/** The top left of his lamp. */
export const LENS_LAMP = { x: 32, y: 20 }
/** The top left of the hole the fire is in. */
export const HEARTH = { x: 13, y: -13 }

export function paintCottage() {
  return picture(width, height, (brush) => {
    roomShell(brush, SHAPE, { wall: PAPERS.sprig, foot: FEET.honeyPanels, floor: FLOORS.boards })
    brush.translate(left, top)
    windowIn(brush, WINDOW.x, WINDOW.y, WINDOW)
    sill(brush, 51, -21)
    tramWall(brush)
    chimney(brush)
    rug(brush, 4, 20, 40, 18, { tone: 'wine' })
    rug(brush, 38, 40, 72, 44, { tone: 'teal' })
    mat(brush, 76, 115, { tone: 'green' })
    wayOut(brush, 78, 128, { door: 'green' })
  })
}

/** A good deep one, with thirty years of radio on it. */
function sill(brush: Brush, x: number, y: number) {
  shade(brush, x + 1, y + 8, 52, 2, 0.24)
  outlined(brush, '#D8C9AC', x, y, 54, 8)
  box(brush, '#FFF3DC', x + 1, y + 1, 52, 4)
}

/** What he could carry: the blind, the number, a photograph, the straps, and the place where the bell goes. */
function tramWall(brush: Brush) {
  blind(brush, 109, -53)
  outlined(brush, YELLOW, 155, -53, 19, 17)
  box(brush, '#FFE08A', 156, -52, 17, 1)
  brush.save()
  brush.translate(159, -50)
  brush.scale(2, 2)
  write(brush, '12', 0, 0, PLUM)
  brush.restore()
  framed(brush, 107, -37, 'tram', { wide: 26, tall: 20, frame: 'chestnut' })
  // The clean patch behind the bell.
  box(brush, '#FFFAEB', 137, -37, 13, 14)
  straps(brush, 153, -35)
}

/** The roller out of the front of it, which has stuck between two places. */
function blind(brush: Brush, x: number, y: number) {
  outlined(brush, '#1E7470', x, y, 42, 14)
  box(brush, '#2A2433', x + 2, y + 2, 38, 10)
  writeMiddle(brush, 'Harbour', x + 2, y + 5, 38, '#FFE08A')
  for (const side of [x - 1, x + 40])
    outlined(brush, '#E9B13F', side, y + 4, 4, 6)
}

/** Three leather straps on a brass rail, for holding on to. */
function straps(brush: Brush, x: number, y: number) {
  outlined(brush, '#E9B13F', x, y, 21, 4)
  for (const strap of [2, 8, 14]) {
    box(brush, '#7A4A33', x + strap + 1, y + 3, 2, 6)
    outlined(brush, '#C9CED8', x + strap, y + 8, 5, 6)
    box(brush, '#F2E3C6', x + strap + 2, y + 10, 1, 2)
  }
}

/** Brick to the ceiling, with a shelf across it for the clock, his dad, and one cricket ball. */
function chimney(brush: Brush) {
  shade(brush, 48, -54, 3, 62, 0.18)
  box(brush, PLUM, 47, -54, 1, 66)
  courses(brush, { x: 0, y: -54, width: 47, height: 66 }, { width: 10, height: 5 }, '#A9543D', ['#C46A50', '#C46A50', '#CB7358', '#BC6149'], 4)
  shade(brush, 0, -21, 47, 4, 0.3)
  outlined(brush, '#7A4A33', -1, -27, 50, 7)
  box(brush, '#B87A52', 0, -26, 48, 2)
  framed(brush, 14, -48, 'person', { wide: 18, tall: 19, frame: 'brass' })
  outlined(brush, '#7A4A33', 2, -37, 10, 11)
  roundThing(brush, CREAM, 3, -36, 8, 8)
  box(brush, PLUM, 7, -34, 1, 3)
  box(brush, PLUM, 7, -32, 2, 1)
  roundThing(brush, CORAL, 36, -33, 7, 7)
  box(brush, CREAM, 39, -32, 1, 5)
  outlined(brush, '#3A2A3A', HEARTH.x - 2, HEARTH.y - 2, 25, 27)
  box(brush, '#231A33', HEARTH.x, HEARTH.y, 21, 24)
  outlined(brush, '#A89C98', 3, 10, 41, 8)
  box(brush, '#C7BEC1', 4, 11, 39, 2)
}

export function paintCottageLit() {
  return picture(width, height, (brush) => {
    brush.translate(left, top)
    windowInNight(brush, WINDOW.x, WINDOW.y, WINDOW)
    floorLampLit(brush, LENS_LAMP.x, LENS_LAMP.y)
  })
}

/** The fire, 21 by 22. `lick` is 0 to 2. */
export function paintFire(lick: number) {
  return picture(21, 22, (brush) => {
    for (const [x, tall] of [[[3, 9], [7, 14], [12, 11], [16, 6]], [[3, 6], [7, 11], [11, 15], [16, 9]], [[2, 8], [6, 9], [11, 12], [15, 11]]][lick]!) {
      oval(brush, '#E8604E', x! - 2, 18 - tall!, 7, tall!)
      oval(brush, '#F2B53A', x! - 1, 21 - tall!, 5, tall! - 3)
      box(brush, '#FFE9A8', x!, 17 - Math.floor(tall! / 3), 2, Math.floor(tall! / 3))
    }
    for (const x of [1, 11])
      outlined(brush, '#5B3426', x, 17, 10, 5)
    box(brush, '#F78E7C', 3, 18, 4, 1)
    box(brush, '#F78E7C', 14, 18, 3, 1)
  })
}

/** The bell off the platform, 12 by 14, until he comes back for it. */
export function paintTramBell() {
  return picture(14, 16, (brush) => {
    outlined(brush, '#7A4A33', 4, 0, 6, 4)
    roundThing(brush, '#E9B13F', 1, 2, 12, 11)
    box(brush, '#FFE08A', 3, 5, 3, 3)
    box(brush, '#C1902E', 2, 9, 10, 2)
    box(brush, PLUM, 6, 12, 2, 3)
  })
}

/** What the wall stands on: a sideboard with a model of the 12 on it, and the wrong mug. 46 by 42. */
export function paintTramSideboard() {
  return picture(48, 42, (brush) => {
    brush.drawImage(paintSideboard({ tone: 'chestnut', wide: 48 }), 0, 14)
    modelTram(brush, 4, 2)
    mug(brush, '#8FA3E8', 38, 10)
  })
}

/** He made it out of matches. You can only see the matches from the back. 31 by 15. */
function modelTram(brush: Brush, x: number, y: number) {
  outlined(brush, '#5B3426', x, y + 13, 32, 4)
  outlined(brush, CREAM, x + 2, y, 28, 4)
  outlined(brush, CREAM, x + 1, y + 3, 30, 6)
  for (let pane = 0; pane < 6; pane++)
    box(brush, '#6FA9C9', x + 3 + pane * 5, y + 4, 3, 3)
  outlined(brush, TEAL, x + 1, y + 7, 30, 6)
  box(brush, YELLOW, x + 2, y + 9, 28, 1)
  for (const wheel of [6, 22])
    box(brush, PLUM, x + wheel, y + 12, 5, 3)
}

/** Which of the bumps round the edge stick out: a jigsaw is never quite straight. */
const BUMPS = [3, 9, 15, 22, 27]

/** The jigsaw, on a table of its own, 44 by 38. It is a picture of the tram, and there is one piece missing. */
export function paintJigsaw(isFinished: boolean) {
  return picture(44, 38, (brush) => {
    const wood = tones('honey')
    shade(brush, 1, 34, 42, 4)
    for (const leg of [2, 36])
      outlined(brush, wood.dark, leg, 24, 6, 13)
    outlined(brush, wood.main, 0, 0, 44, 29)
    box(brush, wood.light, 1, 1, 42, 2)
    box(brush, wood.shade, 1, 25, 42, 3)
    jigsawPicture(brush, 7, 4)
    if (isFinished)
      return
    // The gap, with the table showing through, and what is left over. None of it fits.
    box(brush, wood.main, 27, 11, 6, 6)
    box(brush, wood.main, 29, 9, 2, 2)
    box(brush, wood.shade, 27, 11, 6, 1)
    box(brush, wood.main, 25, 13, 2, 2)
    for (const [x, y, colour] of [[2, 5, '#A9D6E8'], [3, 12, '#48B06E'], [38, 7, CREAM], [39, 14, '#A9D6E8'], [37, 20, '#48B06E']] as const) {
      box(brush, colour, x, y, 3, 3)
      box(brush, colour, x + 1, y - 1, 1, 5)
      box(brush, 'rgba(42, 31, 61, 0.3)', x, y + 3, 3, 1)
    }
  })
}

function jigsawPicture(brush: Brush, x: number, y: number) {
  box(brush, 'rgba(42, 31, 61, 0.35)', x, y + 19, 30, 1)
  box(brush, '#A9D6E8', x, y, 30, 19)
  box(brush, '#7FD48E', x, y + 14, 30, 5)
  for (const bump of BUMPS) {
    box(brush, bump % 2 === 0 ? '#A9D6E8' : '#FFF3DC', x + bump, y + (bump % 2 === 0 ? -1 : 0), 2, 1)
    box(brush, '#7FD48E', x + bump, y + 19, 2, 1)
  }
  box(brush, CREAM, x + 4, y + 4, 22, 5)
  for (let pane = 5; pane < 25; pane += 4)
    box(brush, '#6FA9C9', x + pane, y + 5, 3, 3)
  box(brush, '#2B9C8F', x + 4, y + 9, 22, 5)
  box(brush, YELLOW, x + 4, y + 10, 22, 1)
  // Where the pieces join: not one of them is a straight line.
  for (const join of [6, 12, 18, 24]) {
    for (let row = 0; row < 19; row++)
      box(brush, 'rgba(42, 31, 61, 0.45)', x + join + (row % 6 === 2 || row % 6 === 3 ? 1 : 0), y + row, 1, 1)
  }
  for (const join of [6, 12]) {
    for (let across = 0; across < 30; across++)
      box(brush, 'rgba(42, 31, 61, 0.45)', x + across, y + join + (across % 6 === 2 || across % 6 === 3 ? 1 : 0), 1, 1)
  }
}

/** Every timetable since 1961, tied up in years. 20 by 34. */
export function paintTimetables() {
  return picture(20, 34, (brush) => {
    shade(brush, 1, 31, 18, 3)
    for (const [index, [x, colour]] of ([[0, '#F3E7CC'], [2, '#E9D9B4'], [0, '#F7D9A8'], [1, '#D3E4EE'], [3, '#F3E7CC']] as const).entries()) {
      const y = 26 - index * 6
      outlined(brush, colour, x, y, 16, 7)
      box(brush, 'rgba(42, 31, 61, 0.2)', x + 1, y + 3, 14, 1)
      box(brush, CORAL, x + 5, y + 1, 1, 5)
    }
  })
}

/** His bag, packed, with a flask out of the top. 18 by 18. */
export function paintDriversBag() {
  return picture(18, 21, (brush) => {
    shade(brush, 1, 18, 16, 3)
    outlined(brush, TEAL, 11, 0, 5, 9)
    box(brush, '#C9CED8', 12, 1, 3, 2)
    outlined(brush, '#5B3426', 5, 3, 7, 5)
    outlined(brush, '#8A5A3C', 0, 6, 18, 14)
    box(brush, '#B87A52', 1, 7, 16, 2)
    outlined(brush, '#6E4530', 2, 8, 14, 6)
    box(brush, '#E9B13F', 8, 12, 2, 3)
  })
}

/** A note of whatever is on, 13 by 13. */
export function paintNote(isPair: boolean) {
  return picture(13, 13, (brush) => {
    const strokes = isPair
      ? [[4, 1, 7, 2], [4, 1, 1, 8], [10, 1, 1, 8], [2, 8, 3, 3], [8, 8, 3, 3]]
      : [[6, 1, 1, 9], [7, 2, 2, 1], [8, 3, 1, 2], [4, 8, 3, 3]]
    for (const [x, y, wide, tall] of strokes)
      box(brush, PLUM, x! - 1, y! - 1, wide! + 2, tall! + 2)
    for (const [x, y, wide, tall] of strokes)
      box(brush, '#FFE08A', x!, y!, wide!, tall!)
  })
}

/** The knob was here, and here is the duster. 10 by 5. */
export function paintDuster() {
  return picture(11, 6, (brush) => {
    outlined(brush, YELLOW, 0, 1, 11, 5)
    box(brush, '#FFE08A', 2, 2, 4, 1)
    line(brush, '#C98622', 3, 4, 8, 3)
  })
}
