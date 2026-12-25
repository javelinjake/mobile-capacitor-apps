import type { Front } from '../kit/buildings'
import type { Brush } from '../paint'
import { building, buildingLit, buildingShade, buildingSize, paintBuilding } from '../kit/buildings'
import { cafe, cottage, flats, postOffice, rollerDoor, shop, works } from '../kit/fronts'
import { write } from '../kit/letters'
import { oval, pick, within } from '../kit/shapes'
import { PAINTS } from '../kit/signs'
import { paintNoticeboard, paintPostBox } from '../kit/street-things'
import { doorstep } from '../kit/walls'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter, shade, TEAL, YELLOW } from '../paint'
import { lensGarden } from './ground'
import { STRIPS } from './layout'

/** The row along the top of the high street, from the post office to Unit 4. */

const { pavement: FEET } = STRIPS

/** Where the name was, over the door of Unit 4. */
export const OLD_NAME = { x: 644, feet: 114 }

/** The first letter of it, once the paint wears thin. It is all anybody gets until they have been to the works itself. */
export function paintWornName() {
  return picture(62, 22, (brush) => {
    box(brush, '#7F6257', 10, 3, 9, 8)
    box(brush, '#A08274', 9, 5, 1, 5)
    box(brush, '#A08274', 19, 4, 1, 4)
    write(brush, 'M', 12, 5, '#E3CFA2')
  })
}

/** The shop between the flats and the works: to let, and then yours. It is the only front that changes, so it is a sprite. */
export const SHOP = { x: 532, feet: FEET }

/** The left half of the doors is the one that opens. The right half has the letterbox, or has not. */
function doubleDoors(brush: Brush, x: number, y: number) {
  box(brush, '#FFF3DC', x, y, 36, 29)
  box(brush, 'rgba(32, 18, 58, 0.2)', x + 35, y + 1, 1, 28)
  for (const [index, leaf] of [x + 2, x + 18].entries()) {
    box(brush, PAINTS.blue, leaf, y + 2, 16, 27)
    box(brush, 'rgba(255, 255, 255, 0.22)', leaf, y + 2, 16, 2)
    box(brush, 'rgba(255, 255, 255, 0.22)', leaf, y + 2, 1, 26)
    for (const pane of [leaf + 3, leaf + 9]) {
      box(brush, '#6FA9C9', pane, y + 6, 4, 7)
      box(brush, '#A9D6E8', pane, y + 6, 2, 3)
    }
    box(brush, 'rgba(32, 18, 58, 0.3)', leaf, y + 27, 16, 2)
    if (index === 0) {
      box(brush, 'rgba(32, 18, 58, 0.22)', leaf + 3, y + 17, 10, 8)
      box(brush, '#FFE08A', leaf + 13, y + 15, 2, 3)
    }
  }
  box(brush, PLUM, x + 17, y + 2, 1, 27)
}

/** Pat's: its doors are 46 along, 36 wide. */
const pats: Front = {
  ...postOffice(),
  doors: [],
  hanging: [],
  more: (brush, x, y) => {
    doubleDoors(brush, x + 46, y + 30)
    doorstep(brush, x + 44, y + 57, 40)
  },
}

/** Six flats and one front door. The noticeboard is where the last window downstairs was. */
function sixFlats(): Front {
  const front = flats()
  return {
    ...front,
    windows: front.windows!.slice(0, -1),
    more: (brush, x, y) => {
      front.more!(brush, x, y)
      // Dev works nights. The blind is down, and there is a towel over the gap.
      box(brush, '#5A6FA8', x + 80, y + 11, 20, 13)
      for (let slat = 13; slat < 24; slat += 3)
        box(brush, '#4A5C90', x + 80, y + slat, 20, 1)
      box(brush, CREAM, x + 85, y + 20, 10, 5)
      box(brush, CORAL, x + 85, y + 23, 10, 1)
    },
  }
}
const whoIsIn = [true, true, false, true, true, false, true]

/** Once there was a name over the door. */
const unitFour: Front = {
  ...works(192, 'broken'),
  bands: [],
  pipes: [62, 186],
  more: (brush, x, y) => {
    paintedOut(brush, x + 6, y + 24)
    rollerDoor(brush, x + 14, y + 51, false)
    // Dust, thickest at the bottom, where nobody has opened it.
    for (let row = 0; row < 38; row++)
      box(brush, `rgba(90, 74, 92, ${0.16 + row / 160})`, x + 16, y + 53 + row, 36, 1)
    for (let weed = 0; weed < 7; weed++)
      box(brush, pick(['#5FA952', '#48B06E'], weed, 3), x + 15 + weed * 6, y + 88 - (weed * 7) % 4, 1, 4 + (weed * 7) % 4)
    outlined(brush, CREAM, x + 55, y + 60, 13, 9)
    write(brush, '4', x + 60, y + 62, PLUM)
    for (let arch = 70; arch + 20 < 192; arch += 30) {
      box(brush, '#6E3A38', x + arch - 1, y + 34, 22, 1)
      box(brush, '#A5635A', x + arch - 1, y + 35, 22, 3)
      for (let brick = 0; brick < 22; brick += 4)
        box(brush, '#6E3A38', x + arch - 1 + brick, y + 35, 1, 3)
    }
  },
}

/** Two coats of brown, right up to the brass edge and never over it. Under it there were letters, and that is all you can tell. */
function paintedOut(brush: Brush, x: number, y: number) {
  outlined(brush, '#C98622', x, y, 62, 22)
  box(brush, '#8E6F62', x + 2, y + 2, 58, 18)
  within(brush, x + 2, y + 2, 58, 18, () => {
    for (let stroke = 0; stroke < 26; stroke++) {
      const left = x + 2 + Math.floor(scatter(stroke, 1, 401) * 50)
      const top = y + 2 + Math.floor(scatter(stroke, 2, 401) * 17)
      box(brush, pick(['#9A7B6D', '#866759', '#93746A'], stroke, 3, 401), left, top, 8 + Math.floor(scatter(stroke, 4, 401) * 14), 2)
    }
  })
  for (let letter = 0; letter < 13; letter++) {
    const along = x + 8 + (letter < 6 ? 5 + letter * 6 : (letter - 6) * 6)
    const down = letter < 6 ? y + 4 : y + 12
    box(brush, 'rgba(42, 31, 61, 0.09)', along, down + letter % 2, 2 + letter % 3, 4 - letter % 2)
    box(brush, 'rgba(255, 240, 220, 0.12)', along + 1, down - 1, 3, 1)
  }
  for (const [boltX, boltY] of [[3, 3], [57, 3], [3, 17], [57, 17]] as const)
    box(brush, '#FFE08A', x + boltX, y + boltY, 2, 2)
}

const ROW: { x: number, feet: number, front: () => Front, isIn: (window: number) => boolean }[] = [
  { x: 0, feet: FEET, front: () => pats, isIn: () => true },
  { x: 160, feet: FEET, front: cafe, isIn: window => window === 0 },
  { x: 272, feet: FEET - 16, front: cottage, isIn: () => true },
  { x: 416, feet: FEET, front: sixFlats, isIn: window => whoIsIn[window]! },
  { x: 638, feet: FEET, front: () => unitFour, isIn: () => false },
]

export function paintRow(brush: Brush) {
  worksChimney(brush, 752, 48)
  for (const { x, feet, front } of ROW.toReversed())
    building(brush, x, feet, front())
  buildingShade(brush, SHOP.x + 4, FEET, 96)
  lensGarden(brush)
  const put = (canvas: HTMLCanvasElement, x: number, feet: number) => brush.drawImage(canvas, x, feet - canvas.height)
  put(paintPostBox(), 82, 165)
  put(paintNoticeboard(), 494, 165)
}

export function rowLit(brush: Brush) {
  for (const { x, feet, front, isIn } of ROW)
    buildingLit(brush, x, feet, front(), isIn)
  // The post office's own panes.
  for (const pane of [51, 57, 67, 73]) {
    box(brush, '#FFD98A', pane, 136, 4, 7)
    box(brush, '#FFF3C4', pane, 136, 2, 3)
  }
  // Light from the windows, lying in the wet.
  for (const [x, width, from, long] of [[12, 22, 172, 14], [204, 50, 178, 18], [426, 22, 172, 14], [178, 10, 170, 12]] as const)
    lyingLight(brush, x, from, width, long)
}

/** Lit glass on wet flags: broken lines, fainter as they come towards you. */
export function lyingLight(brush: Brush, x: number, y: number, width: number, long: number) {
  for (let row = 0; row < long; row += 2) {
    const wide = Math.round(width * (0.6 + scatter(row, x, 403) * 0.4) * (1 - row / long * 0.4))
    box(brush, `rgba(255, 226, 150, ${0.4 * (1 - row / long)})`, x + Math.floor((width - wide) / 2) + (row % 4) - 1, y + row, wide, 1)
  }
}

/** The old works' chimney, over its roof. Cold. */
function worksChimney(brush: Brush, x: number, feet: number) {
  outlined(brush, '#8C4A44', x, 6, 20, feet)
  for (let row = 10; row < feet; row += 4)
    box(brush, '#7A3E3C', x + 1, row, 18, 1)
  box(brush, '#A5635A', x + 2, 8, 3, feet)
  outlined(brush, '#6E3A38', x - 2, 3, 24, 6)
}

/** Bare boards, one chair and a tin of paint. */
const toLet: Front = {
  ...shop('To let', '#A08C9C', '#FFF3DC'),
  awnings: [],
  shopWindows: [{ x: 6, y: 42, width: 58, state: 'whitewashed' }],
}

/** Some of everything you have printed, on two shelves, and the smallest printer. */
function onShow(brush: Brush, x: number, floor: number, width: number) {
  box(brush, '#A2683A', x, floor - 3, width, 3)
  box(brush, '#D6995E', x, floor - 3, width, 1)
  outlined(brush, CREAM, x + 2, floor - 14, 14, 12)
  box(brush, '#4A4168', x + 4, floor - 12, 10, 6)
  box(brush, CORAL, x + 7, floor - 8, 4, 2)
  box(brush, '#5BE0A0', x + 12, floor - 5, 1, 1)
  for (const [along, colour, wide, tall] of [[19, TEAL, 5, 7], [30, CORAL, 7, 5], [39, YELLOW, 5, 8], [46, '#8FA3E8', 5, 5]] as const)
    outlined(brush, colour, x + along, floor - 2 - tall, wide, tall)
}

const yours: Front = {
  ...shop('Little fixings', YELLOW),
  shopWindows: [{ x: 6, y: 42, width: 58, goods: onShow }],
  hanging: [{ x: 76, y: 5, what: 'cog' }],
  windows: [{ x: 14, y: 8, curtains: CORAL }, { x: 40, y: 8, curtains: CORAL }],
}

export function paintShop(look: 'to-let' | 'yours'): HTMLCanvasElement {
  return paintBuilding(look === 'yours' ? yours : toLet)
}

export function paintShopLit(): HTMLCanvasElement {
  const { width, height } = buildingSize(yours)
  return picture(width, height + 20, (brush) => {
    buildingLit(brush, 4, height, yours, window => window === 1)
    write(brush, 'Little fixings', 4 + 21, height - 76 + 32, '#FFF3C4')
    lyingLight(brush, 12, height + 4, 50, 16)
  })
}

/** The works' door, rolled up, for when somebody has found the crank. */
export function paintWorksDoorOpen(): HTMLCanvasElement {
  return picture(40, 40, (brush) => {
    rollerDoor(brush, 0, 0, true)
    box(brush, '#5A4A72', 2, 30, 36, 8)
    shade(brush, 2, 30, 36, 1)
    // A lamp on a wire, the end of the belt with a box on it, and something big under a sheet.
    box(brush, '#6F5F88', 14, 9, 1, 4)
    outlined(brush, '#E3B878', 11, 12, 7, 4)
    box(brush, '#FFE9A8', 12, 16, 5, 1)
    outlined(brush, '#A9B4C2', 2, 27, 20, 4)
    for (const roller of [5, 10, 15])
      box(brush, '#4A4168', roller, 28, 2, 2)
    outlined(brush, '#C99A5B', 6, 19, 10, 9)
    box(brush, '#FBE9C7', 10, 20, 2, 7)
    oval(brush, PLUM, 23, 14, 15, 14)
    box(brush, PLUM, 23, 21, 15, 13)
    oval(brush, '#B7A9C9', 24, 15, 13, 12)
    box(brush, '#B7A9C9', 24, 21, 13, 11)
    for (const fold of [27, 31, 35])
      box(brush, '#9384AC', fold, 20, 1, 12)
  })
}

/** Somebody has left the lights on in there. */
export function paintWorksDoorLit(): HTMLCanvasElement {
  return picture(40, 56, (brush) => {
    box(brush, 'rgba(255, 217, 138, 0.55)', 3, 10, 34, 28)
    box(brush, 'rgba(255, 243, 196, 0.6)', 12, 10, 16, 5)
    lyingLight(brush, 4, 42, 32, 14)
  })
}
