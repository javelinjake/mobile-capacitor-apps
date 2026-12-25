import type { Brush } from '../../paint'
import type { Front } from './bits'
import { box, outlined, PLUM, scatter } from '../../paint'
import { front, pane, panes, post, postLit } from './bits'

/** The left half of the shore: your house, the high street, the allotments and the hill. */

const GRASS = { main: '#5FA05E', rim: '#8CCB7A', dark: '#4A8550' }

/** The hill, from behind your house to behind the harbour. */
const HILL = { left: 120, right: 640 }
const hillTop = (x: number) => 324 - Math.round(130 * Math.sin((x - HILL.left) / (HILL.right - HILL.left) * Math.PI) ** 1.7)
/** The ground the street and your house stand on, running out to a point past the pier. */
const POINT = 466
const groundTop = (x: number) => 318 + Math.round(4 * Math.sin(x / 41)) + (x > 380 ? Math.round((x - 380) * 0.45) : 0)
const groundFoot = (x: number) => 412 + Math.round(3 * Math.sin(x / 23)) - (x > 320 ? Math.round(((x - 320) / 146) ** 1.8 * 52) : 0)

export function paintHill(brush: Brush) {
  for (let x = HILL.left; x < HILL.right; x++) {
    const top = hillTop(x)
    box(brush, '#4E8A63', x, top, 1, 336 - top)
    box(brush, '#74B57C', x, top, 1, 2)
    box(brush, '#C9B58A', x, 334, 1, 2)
  }
  for (let tree = 0; tree < 34; tree++) {
    const x = 176 + Math.floor(scatter(tree, 1, 431) * 400)
    if (Math.abs(x - 376) > 22)
      bush(brush, x, hillTop(x) + 6 + Math.floor(scatter(tree, 2, 431) * 26), 4 + Math.floor(scatter(tree, 3, 431) * 4), '#3F7656')
  }
  observatory(brush, 376, hillTop(376) + 3)
  for (let x = 0; x < POINT; x++) {
    const [top, foot] = [groundTop(x), groundFoot(x)]
    box(brush, GRASS.main, x, top, 1, foot - top)
    box(brush, GRASS.rim, x, top, 1, 2)
    // A strip of sand, and the wet edge of it.
    box(brush, '#D8C293', x, foot - 6, 1, 6)
    box(brush, '#B79C74', x, foot - 1, 1, 1)
  }
}

function bush(brush: Brush, x: number, y: number, size: number, colour: string) {
  for (let down = -size; down < size * 0.7; down++) {
    const half = Math.round(Math.sqrt(size * size - down * down))
    box(brush, colour, x - half, y + down, half * 2, 1)
  }
}

function observatory(brush: Brush, x: number, feet: number) {
  outlined(brush, '#E9DEC6', x - 13, feet - 14, 26, 15)
  for (let up = 0; up < 13; up++) {
    const half = Math.round(Math.sqrt(169 - up * up) * 0.98)
    box(brush, PLUM, x - half - 1, feet - 15 - up, half * 2 + 2, 1)
    box(brush, up < 8 ? '#9FB6C8' : '#C3D5E0', x - half, feet - 15 - up, half * 2, 1)
  }
  box(brush, PLUM, x + 1, feet - 29, 5, 15)
  box(brush, '#6A4B36', x - 3, feet - 8, 6, 8)
}

/** Beds in rows on the slope, a greenhouse, a shed, and somebody made of straw. */
export function paintAllotments(brush: Brush) {
  for (let bed = 0; bed < 9; bed++) {
    const x = 300 + (bed % 5) * 27 + (bed > 4 ? 13 : 0)
    const y = 281 + (bed > 4 ? 17 : 0)
    box(brush, '#7B5236', x, y, 22, 10)
    box(brush, '#5F3E2A', x, y + 9, 22, 2)
    for (let plant = 0; plant < 5; plant++) {
      box(brush, ['#86C96A', '#5FA05E', '#A8D86E'][bed % 3]!, x + 2 + plant * 4, y + 1, 3, 3)
      box(brush, ['#E8604E', '#F2B53A', '#86C96A'][(bed + 1) % 3]!, x + 2 + plant * 4, y + 6, 2, 2)
    }
  }
  outlined(brush, '#CDE6EA', 436, 268, 30, 17)
  for (let bar = 0; bar < 5; bar++)
    box(brush, '#F7FBFA', 438 + bar * 6, 262, 1, 22)
  box(brush, PLUM, 440, 261, 22, 1)
  front(brush, { x: 278, feet: 281, width: 17, tall: 12, wall: '#A97B4C', roof: ['#5D7C64', '#4A6651'] }, 8)
  // The scarecrow.
  box(brush, '#8A5A3A', 366, 258, 2, 22)
  box(brush, '#8A5A3A', 358, 264, 18, 2)
  outlined(brush, '#C4574A', 361, 263, 12, 10)
  box(brush, '#EBCB8B', 364, 256, 6, 6)
  box(brush, PLUM, 362, 255, 10, 2)
  box(brush, PLUM, 364, 252, 6, 3)
}

const SHOPS: (Front & { shop?: string })[] = [
  { x: 168, feet: 336, width: 34, tall: 34, wall: '#B9564A', roof: ['#5E4A6E', '#4A3A5A'], shop: '#C8483C' },
  { x: 204, feet: 334, width: 30, tall: 30, wall: '#E6D3AC', roof: ['#A8543C', '#8A422F'], shop: '#2E8C7C' },
  { x: 236, feet: 337, width: 36, tall: 38, wall: '#93AEBF', roof: ['#6B4030', '#553024'], shop: '#F2B53A' },
  { x: 274, feet: 335, width: 28, tall: 28, wall: '#D8B99A', roof: ['#2E7C70', '#206A62'] },
  { x: 304, feet: 338, width: 44, tall: 44, wall: '#C27A62', roof: ['#4C5C96', '#3B4A80'] },
  { x: 350, feet: 336, width: 30, tall: 26, wall: '#EADFC8', roof: ['#AB5236', '#8C4029'], shop: '#8A5A9C' },
]
const LAMPS = [160, 228, 300, 384]

export function paintStreet(brush: Brush) {
  for (const house of SHOPS) {
    front(brush, house)
    const { x, feet, width, tall, shop } = house
    pane(brush, x + 5, feet - tall + 6, 6, 6)
    pane(brush, x + width - 11, feet - tall + 6, 6, 6)
    if (tall > 40)
      pane(brush, x + 5, feet - tall + 19, 6, 6)
    box(brush, '#4A2E2A', x + width - 12, feet - 11, 7, 11)
    if (!shop) {
      pane(brush, x + 5, feet - 11, 7, 7)
      continue
    }
    pane(brush, x + 4, feet - 10, width - 20, 7)
    for (let stripe = 0; stripe < width - 2; stripe++)
      box(brush, Math.floor(stripe / 3) % 2 === 0 ? shop : '#FFF8EA', x + 1 + stripe, feet - 16, 1, 4)
  }
  box(brush, '#A59BB0', 150, 338, 250, 7)
  box(brush, '#7C7290', 150, 344, 250, 2)
  for (const x of LAMPS)
    post(brush, x, 344)
}

/** Upstairs, and only the one on the left is lit. */
const WINDOWS = [[73, 293], [96, 293]] as const

const HOME: Front = { x: 48, feet: 356, width: 66, tall: 66, wall: '#B45F4B', roof: ['#4C5C96', '#3B4A80'] }

/** Your house: brick, two storeys, a fence and the gate you mended first. */
export function paintHome(brush: Brush) {
  front(brush, HOME, 24)
  for (let row = 0; row < 15; row++) {
    for (let brick = 0; brick < 9; brick++) {
      if (scatter(brick, row, 441) < 0.5)
        box(brush, scatter(brick, row, 442) < 0.5 ? '#A2523F' : '#C8715B', 50 + brick * 7 + (row % 2) * 3, 293 + row * 4, 5, 3)
    }
  }
  box(brush, PLUM, 96, 256, 9, 15)
  box(brush, '#9A5040', 97, 257, 7, 13)
  for (const [x, y] of WINDOWS)
    pane(brush, x, y, 11, 11)
  pane(brush, 56, 325, 14, 12)
  outlined(brush, '#2E8C7C', 88, 330, 14, 27)
  box(brush, '#F2B53A', 98, 343, 2, 2)
  box(brush, '#D9CDB8', 88, 356, 14, 34)
  apple(brush, 24, 352)
  for (let x = 2; x < 150; x += 6) {
    if (x > 84 && x < 102)
      continue
    box(brush, PLUM, x - 1, 371, 5, 14)
    box(brush, '#F4EEE4', x, 372, 3, 12)
  }
  for (const [from, to] of [[2, 86], [103, 150]] as const) {
    box(brush, '#F4EEE4', from, 375, to - from, 2)
    box(brush, '#CFC6D4', from, 380, to - from, 1)
  }
  // The gate, open.
  outlined(brush, '#A9713F', 103, 369, 5, 17)
  post(brush, 126, 372, 22)
}

function apple(brush: Brush, x: number, feet: number) {
  box(brush, PLUM, x - 3, feet - 16, 7, 18)
  box(brush, '#7A5238', x - 2, feet - 16, 5, 17)
  bush(brush, x, feet - 28, 17, PLUM)
  bush(brush, x, feet - 28, 16, '#4F9A58')
  bush(brush, x - 4, feet - 33, 9, '#6DB86A')
  for (const [across, up] of [[-9, 24], [5, 34], [9, 24], [-2, 21]] as const)
    box(brush, '#E8604E', x + across, feet - up, 2, 2)
}

export function paintTownLamps(brush: Brush) {
  panes(brush, [[WINDOWS[0][0], WINDOWS[0][1], 11, 11]])
  box(brush, '#B45F4B', WINDOWS[0][0] + 5, WINDOWS[0][1], 1, 11)
  postLit(brush, 126, 372, 22)
  for (const x of LAMPS)
    postLit(brush, x, 344)
  panes(brush, [[173, 308, 6, 6], [225, 310, 6, 6], [241, 305, 6, 6], [337, 300, 6, 6], [309, 313, 6, 6], [279, 324, 7, 7], [355, 316, 6, 6]])
  panes(brush, [[374, 187, 4, 4]])
}
