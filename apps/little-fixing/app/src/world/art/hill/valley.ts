import type { Brush } from '../paint'
import { hillTurf } from '../kit/ground'
import { flowers } from '../kit/nature'
import { oval, pick, sprinkle, within } from '../kit/shapes'
import { box, PLUM, scatter } from '../paint'
import { HILL_PICTURE, LIP } from './layout'

/** What you can see from the hill, all of it very small: the works, the high street, the harbour, and the sea. */

const { x: LEFT, y: TOP, width: WIDE, height: TALL } = HILL_PICTURE
const BOTTOM = TOP + TALL
/** Down the page: the hillside, the fields, the sea. */
const FIELDS = 416
export const SHORE = 446

/** The path goes down through here, and out of the picture. */
const PATH = { x: 64, wide: 32 }
/** How far the grass goes at each side of the path. Further down, there is more hill. */
const reachAt = (y: number) => Math.round(16 + (y - LIP) * 0.3 + scatter(Math.floor(y / 4), 1, 651) * 3)

/** Left, feet, how wide, then the roof and the wall. They are in the order they come along the high street. */
export const HOUSES: (readonly [x: number, feet: number, wide: number, roof: string, wall: string])[] = [
  [132, 433, 11, '#4F6FA8', '#D08A72'],
  [146, 430, 9, '#7A5F8E', '#EFE0C8'],
  [160, 433, 10, '#C4684F', '#F2E8D2'],
  [172, 431, 9, '#4F8F7A', '#D6E8EE'],
  [184, 433, 12, '#C4684F', '#F0C9A8'],
  [198, 432, 9, '#5F6C8E', '#F2E8D2'],
  [209, 433, 9, '#C4684F', '#B9D3DC'],
  [220, 431, 12, '#5F6C8E', '#DCA98A'],
  [234, 433, 10, '#4F6FA8', '#F2E8D2'],
  [168, 425, 8, '#8E6A5A', '#EFE0C8'],
  [212, 424, 8, '#C4684F', '#EFE0C8'],
  [248, 426, 8, '#4F8F7A', '#EFE0C8'],
]

/** The far lighthouse: its middle, and where its lamp is. */
export const FAR_LIGHT = { x: 342, feet: SHORE + 16, lamp: SHORE - 6 }

export function valley(brush: Brush) {
  hillside(brush)
  fields(brush)
  sea(brush)
  HOUSES.forEach(house => cottage(brush, ...house))
  works(brush)
  station(brush)
  harbour(brush)
  pier(brush)
  shoulder(brush)
}

/** Straight down, and further than you would like. */
function hillside(brush: Brush) {
  const tones = ['#5FA952', '#55A055', '#4F9560', '#4B8B66', '#4A846C']
  tones.forEach((colour, band) => box(brush, colour, LEFT, LIP + band * 3, WIDE, 4))
  for (let x = LEFT; x < LEFT + WIDE; x += 3) {
    const roll = scatter(x, 5, 641)
    box(brush, '#A5DE8C', x, LIP - 1 + Math.floor(roll * 2), 3, 2)
    box(brush, '#4F8F5A', x + 1, LIP + 3 + Math.floor(roll * 5), 1, 3)
  }
  // Trees, no bigger than a thumbnail.
  sprinkle(LEFT, LIP + 8, WIDE, 9, { every: 11, chance: 0.6, salt: 643 }, (x, y, roll) => {
    const tall = 4 + Math.floor(roll * 4)
    if (y - tall < LIP + 1)
      return
    for (let row = 0; row < tall; row++)
      box(brush, row > tall - 3 ? '#2A6154' : '#34735F', x - Math.floor(row / 2), y - tall + row, 1 + Math.floor(row / 2) * 2, 1)
  })
}

const PATCHES = ['#8CC58C', '#7EBB86', '#9BCB88', '#B4CF8C', '#C9CB8E', '#86BF93']

function fields(brush: Brush) {
  box(brush, PATCHES[0]!, LEFT, FIELDS, WIDE, SHORE - FIELDS)
  for (let field = 0; field * 34 < WIDE; field++) {
    for (const row of [0, 1]) {
      const x = LEFT + field * 34 + Math.floor(scatter(field, row, 645) * 14)
      const y = FIELDS + row * 10
      box(brush, pick(PATCHES, field, row, 647), x, y, 34, 10)
      box(brush, '#5B9A78', x, y, 1, 10)
      box(brush, '#5B9A78', x, y + 9, 34, 1)
    }
  }
  // The coast road, and the sand.
  box(brush, '#D8CDB4', LEFT, SHORE - 12, WIDE, 2)
  box(brush, '#EBDDAF', LEFT, SHORE - 3, WIDE, 3)
}

function sea(brush: Brush) {
  box(brush, '#6DB7D2', LEFT, SHORE, WIDE, 4)
  box(brush, '#4FA3C6', LEFT, SHORE + 4, WIDE, 8)
  box(brush, '#3E93BB', LEFT, SHORE + 12, WIDE, BOTTOM - SHORE - 12)
  sprinkle(LEFT, SHORE + 2, WIDE, BOTTOM - SHORE - 3, { every: 12, chance: 0.6, salt: 649 }, (x, y, roll) => {
    if (y > SHORE)
      box(brush, roll < 0.6 ? '#7CC3DC' : '#BFE4EE', x, y, 2 + Math.floor(roll * 5), 1)
  })
  box(brush, '#E8F6F6', LEFT, SHORE, WIDE, 1)
}

function cottage(brush: Brush, x: number, feet: number, wide: number, roof: string, wall: string) {
  box(brush, 'rgba(32, 18, 58, 0.2)', x + 1, feet, wide, 1)
  box(brush, wall, x, feet - 5, wide, 5)
  box(brush, roof, x - 1, feet - 9, wide + 2, 4)
  box(brush, 'rgba(255, 255, 255, 0.3)', x - 1, feet - 9, wide + 2, 1)
  box(brush, 'rgba(32, 18, 58, 0.28)', x - 1, feet - 5, wide + 2, 1)
  for (let pane = 2; pane < wide - 1; pane += 3)
    box(brush, '#5F7FA0', x + pane, feet - 3, 1, 2)
}

/** Its left wall and its foot. */
export const WORKS = { x: -14, feet: 433 }

/** Long, brick, and nearest of all. You have just come from there. */
function works(brush: Brush) {
  const { x, feet } = WORKS
  box(brush, 'rgba(32, 18, 58, 0.2)', x, feet, 30, 1)
  box(brush, '#7E5560', x, feet - 11, 28, 11)
  box(brush, '#633F50', x, feet - 2, 28, 2)
  for (let ridge = 0; ridge < 4; ridge++) {
    box(brush, '#98A1B8', x + ridge * 7, feet - 15, 6, 4)
    box(brush, '#C4CCDA', x + ridge * 7, feet - 15, 2, 4)
  }
  box(brush, '#F2B53A', x + 3, feet - 6, 5, 6)
  box(brush, '#7E5560', x + 23, feet - 27, 3, 14)
  box(brush, '#B07A76', x + 23, feet - 27, 1, 14)
}

/** The green arch of the station, and a line going off along the coast. */
function station(brush: Brush) {
  box(brush, '#8E8598', 268, SHORE - 22, 160, 1)
  box(brush, '#5F5870', 268, SHORE - 20, 160, 1)
  box(brush, '#DCB690', 272, SHORE - 32, 24, 9)
  box(brush, '#3F9A86', 270, SHORE - 35, 28, 4)
  box(brush, '#FFF8EA', 283, SHORE - 31, 3, 3)
}

function harbour(brush: Brush) {
  // Two arms of stone, a crane, and the boats between them.
  box(brush, '#C9C3D3', 262, SHORE - 4, 100, 7)
  box(brush, '#C9C3D3', 262, SHORE, 5, 13)
  box(brush, '#C9C3D3', 340, SHORE, 5, 17)
  box(brush, '#A9A3B8', 262, SHORE + 3, 78, 1)
  box(brush, '#E9B65A', 276, SHORE - 15, 2, 12)
  box(brush, '#E9B65A', 270, SHORE - 15, 14, 2)
  for (const [x, y, hull] of [[284, 454, '#D9584C'], [300, 458, '#2F9684'], [318, 453, '#4F74C8'], [226, 465, '#E9B65A'], [402, 470, '#D9584C']] as const) {
    box(brush, hull, x, y, 9, 3)
    box(brush, '#FFF8EA', x + 2, y - 3, 4, 3)
    box(brush, PLUM, x + 6, y - 6, 1, 6)
    box(brush, '#BFE4EE', x - 1, y + 3, 11, 1)
  }
  lighthouse(brush)
}

/** On the end of the wall. You can see it from everywhere, on or off. */
function lighthouse(brush: Brush) {
  const { x, feet } = FAR_LIGHT
  for (let row = 0; row < 18; row++)
    box(brush, Math.floor(row / 4) % 2 === 0 ? '#E4685A' : '#F7F0E6', x - 3, feet - 18 + row, 7, 1)
  box(brush, 'rgba(32, 18, 58, 0.2)', x + 1, feet - 18, 3, 18)
  box(brush, '#33456E', x - 4, feet - 19, 9, 1)
  box(brush, '#5A6A92', x - 2, feet - 23, 5, 4)
  box(brush, '#33456E', x - 3, feet - 25, 7, 2)
}

function pier(brush: Brush) {
  box(brush, '#B98560', 366, SHORE - 1, 70, 4)
  for (let leg = 0; leg < 7; leg++)
    box(brush, '#6E4F48', 370 + leg * 10, SHORE + 3, 1, 5)
  oval(brush, '#E4685A', 404, SHORE - 25, 24, 24)
  oval(brush, '#4FA3C6', 406, SHORE - 23, 20, 20)
  within(brush, 406, SHORE - 23, 20, 10, () => oval(brush, '#9BCB88', 406, SHORE - 23, 20, 20))
  for (const [x, y, wide, tall] of [[415, SHORE - 23, 2, 22], [406, SHORE - 14, 20, 2]] as const)
    box(brush, '#F7F0E6', x, y, wide, tall)
  box(brush, '#8E5AA0', 376, SHORE - 9, 14, 8)
  box(brush, '#F2B53A', 376, SHORE - 9, 14, 2)
}

/** A shoulder of the hill for the path to go down, so that nobody walks off the edge of anything. */
function shoulder(brush: Brush) {
  const { x, wide } = PATH
  const from = LIP - 6
  brush.save()
  brush.beginPath()
  for (let y = from; y < BOTTOM; y++)
    brush.rect(x - reachAt(y) - 14, y, wide + reachAt(y) * 2 + 14, 1)
  brush.clip()
  hillTurf(brush, x - 90, from, wide + 180, BOTTOM - from)
  flowers(brush, x - 40, LIP, 36, BOTTOM - LIP - 6)
  brush.restore()
  for (let y = LIP + 2; y < BOTTOM; y++) {
    box(brush, '#4F8F5A', x + wide + reachAt(y), y, 2, 1)
    box(brush, '#3D7A54', x - reachAt(y) - 15, y, 1, 1)
    box(brush, '#A5DE8C', x + wide + reachAt(y) - 1, y, 1, 1)
  }
}
