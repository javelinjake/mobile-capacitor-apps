import type { Brush } from './paint'
import { box, CORAL, courses, CREAM, outlined, picture, PLUM, scatter, shade, TEAL, YELLOW } from './paint'

/** The front garden and the lane: 26 by 19 tiles, with 96 pixels more painted at each side for a wide screen. */
export const GARDEN_PICTURE = { left: 96, top: 0, width: 26 * 16 + 192, height: 19 * 16 }

const { width: WIDE } = GARDEN_PICTURE
/** Painted from the first tile, so x is the same number here as in the map. */
export function paintGarden() {
  return picture(GARDEN_PICTURE.width, GARDEN_PICTURE.height, (brush) => {
    brush.translate(GARDEN_PICTURE.left, 0)
    grass(brush)
    path(brush)
    lane(brush)
    beach(brush)
    for (const [x, y] of [[-70, 50], [-24, 88], [26, 26], [70, 62], [132, 28], [288, 34], [322, 74], [372, 40], [430, 84], [476, 36]] as const)
      tree(brush, x, y)
    house(brush, 160, 8)
    for (let row = 0; row < 4; row++) {
      hedge(brush, 127, 109 + row * 16, row === 3)
      hedge(brush, 287, 109 + row * 16, row === 3)
    }
    fence(brush, 144, 208)
    fence(brush, 224, 288)
    flowers(brush)
  })
}

const TINY = ['#93D67D', '#5FA952', '#68B358']

function grass(brush: Brush) {
  box(brush, '#79C267', -96, 0, WIDE, 200)
  for (let spot = 0; spot < 620; spot++) {
    const x = -96 + Math.floor(scatter(spot, 1) * WIDE)
    const y = Math.floor(scatter(spot, 2) * 190)
    box(brush, TINY[spot % 3]!, x, y, 1 + (spot % 2), 1)
  }
}

/** Little flowers in threes, never on the path. */
function flowers(brush: Brush) {
  for (const [x, y] of [[158, 122], [172, 158], [184, 134], [246, 126], [256, 162], [272, 146], [340, 140], [84, 146], [44, 128], [386, 158]] as const) {
    box(brush, '#FFFFFF', x, y + 2, 2, 2)
    box(brush, '#FFE08A', x + 5, y + 5, 2, 2)
    box(brush, CORAL, x + 9, y, 2, 2)
  }
}

/** From the front door to the lane. */
function path(brush: Brush) {
  courses(brush, { x: 206, y: 112, width: 20, height: 80 }, { width: 10, height: 8 }, '#CDB380', ['#E8D3A6'])
}

function lane(brush: Brush) {
  for (const y of [192, 239]) {
    box(brush, '#D9CFC0', -96, y, WIDE, 17)
    box(brush, '#E9E1D4', -96, y, WIDE, 1)
    for (let x = -96; x < WIDE; x += 16)
      box(brush, '#C2B6A6', x, y + 1, 1, 16)
  }
  courses(brush, { x: -96, y: 207, width: WIDE, height: 32 }, { width: 10, height: 5 }, '#6F697C', ['#837D90', '#837D90', '#8C8698'], 7)
  box(brush, '#6F697C', -96, 207, WIDE, 2)
  box(brush, '#9A92A4', -96, 237, WIDE, 2)
  // Tram rails. The tram has not come for a while.
  for (const y of [220, 231]) {
    box(brush, '#C9CED8', -96, y, WIDE, 1)
    box(brush, '#5F5A6E', -96, y + 1, WIDE, 2)
  }
}

function beach(brush: Brush) {
  box(brush, '#F3DDA6', -96, 256, WIDE, 48)
  for (let spot = 0; spot < 260; spot++) {
    const x = -96 + Math.floor(scatter(spot, 5) * WIDE)
    box(brush, spot % 4 === 0 ? '#E2C684' : '#FFF0C8', x, 268 + Math.floor(scatter(spot, 6) * 16), 2, 1)
  }
  for (let x = -96; x < WIDE - 96; x += 8) {
    box(brush, PLUM, x, 255, 8, 11)
    box(brush, CREAM, x, 256, 8, 4)
    box(brush, '#B9C9D6', x, 259, 8, 1)
    box(brush, '#F3DDA6', x, 261, 8, 3)
    box(brush, CREAM, x, 264, 8, 1)
    box(brush, '#F3DDA6', x, 266, 8, 5)
    box(brush, PLUM, x + 1, 255, 5, 16)
    box(brush, CREAM, x + 2, 255, 3, 15)
    box(brush, '#B9C9D6', x + 4, 256, 1, 14)
  }
}

/** The sea, two frames of it, laid over the bottom of the picture. */
export const SEA = { y: 282, height: 22 }
export function paintSea(frame: number) {
  return picture(GARDEN_PICTURE.width, SEA.height, (brush) => {
    box(brush, '#3FA3C4', 0, 3, WIDE, SEA.height)
    for (let x = 0; x < WIDE; x += 4) {
      const lap = Math.round(1.5 + 1.5 * Math.sin((x + frame * 10) / 22))
      box(brush, '#F3DDA6', x, 0, 4, lap)
      box(brush, '#FFFFFF', x, lap, 4, 2)
      box(brush, '#3FA3C4', x, lap + 2, 4, 3)
    }
    for (let spot = 0; spot < 70; spot++) {
      const x = (Math.floor(scatter(spot, 8) * WIDE) + frame * 3) % WIDE
      box(brush, spot % 3 === 0 ? '#8CC6E2' : '#D8F3F8', x, 7 + Math.floor(scatter(spot, 9) * 13), 5, 1)
    }
  })
}

/** How far along the house the windows over the door are. */
const UPSTAIRS = [20, 76]

function house(brush: Brush, x: number, y: number) {
  shade(brush, x - 3, y + 102, 116, 7, 0.3)
  // Two floors of brick, 104 wide, under a roof that is wider at the bottom.
  box(brush, PLUM, x + 3, y + 26, 106, 79)
  courses(brush, { x: x + 4, y: y + 26, width: 104, height: 78 }, { width: 10, height: 4 }, '#A9543D', ['#C46A50'])
  for (const [brickX, brickY] of [[8, 38], [46, 36], [58, 44], [98, 46], [36, 70], [72, 62], [40, 88], [8, 92], [88, 96]] as const)
    box(brush, '#DB8468', x + brickX, y + brickY, 5, 2)
  roof(brush, x, y)
  // Upstairs is your room, with the curtains it has inside.
  for (const across of UPSTAIRS)
    upstairsWindow(brush, x + across, y + 34)
  box(brush, '#8C4433', x + 4, y + 54, 104, 1)
  box(brush, '#DB8468', x + 4, y + 55, 104, 2)
  windowBox(brush, x + 12, y + 65)
  windowBox(brush, x + 82, y + 65)
  frontDoor(brush, x + 46, y + 75)
}

function upstairsWindow(brush: Brush, x: number, y: number) {
  box(brush, '#FFF3DC', x, y, 16, 15)
  box(brush, '#6FA9C9', x + 2, y + 2, 12, 11)
  box(brush, '#A9D6E8', x + 2, y + 2, 7, 4)
  box(brush, '#FFF3DC', x + 7, y + 2, 2, 11)
  for (const curtain of [x + 2, x + 12])
    box(brush, CORAL, curtain, y + 2, 2, 9)
  box(brush, '#D8C9AC', x - 1, y + 15, 18, 2)
}

/** How tall the roof is. */
const ROOF = 28

function roof(brush: Brush, x: number, y: number) {
  for (let row = 0; row < ROOF; row++) {
    const inset = Math.max(0, 7 - Math.floor(row / 3))
    box(brush, PLUM, x + inset - 1, y + row, 114 - inset * 2, 1)
    const tile = row % 6
    box(brush, row > ROOF - 4 ? '#41538A' : tile === 0 ? '#7F95CC' : tile === 5 ? '#41538A' : '#5A6FA8', x + inset, y + row, 112 - inset * 2, 1)
    if (tile > 0 && tile < 5 && row < ROOF - 3) {
      for (let seam = 8 - (Math.floor(row / 6) % 2) * 4; seam < 112 - inset; seam += 8) {
        if (seam > inset)
          box(brush, '#41538A', x + seam, y + row, 1, 1)
      }
    }
  }
  box(brush, PLUM, x + 6, y - 1, 100, 1)
  box(brush, PLUM, x, y + ROOF, 112, 1)
  // A chimney, and somebody's nest.
  outlined(brush, '#C46A50', x + 84, y - 6, 13, 13)
  box(brush, '#A9543D', x + 85, y - 1, 11, 1)
  outlined(brush, '#D9CFC0', x + 82, y - 8, 17, 4)
}

function windowBox(brush: Brush, x: number, y: number) {
  box(brush, '#FFF3DC', x, y, 18, 15)
  for (const pane of [x + 2, x + 10]) {
    box(brush, '#6FA9C9', pane, y + 2, 6, 12)
    box(brush, '#A9D6E8', pane, y + 2, 3, 4)
  }
  box(brush, '#48B06E', x, y + 14, 18, 3)
  ;[CORAL, '#FFE08A', '#FFFFFF', CORAL, '#FFE08A', '#FFFFFF'].forEach((petal, index) => box(brush, petal, x + 1 + index * 3, y + 13, 2, 2))
  box(brush, '#8A5A3C', x - 1, y + 17, 20, 4)
  box(brush, '#6E4530', x - 1, y + 20, 20, 1)
}

function frontDoor(brush: Brush, x: number, y: number) {
  box(brush, '#FFF3DC', x, y, 20, 27)
  box(brush, YELLOW, x + 2, y + 2, 16, 25)
  box(brush, '#F4C361', x + 2, y + 2, 16, 2)
  box(brush, '#C1902E', x + 5, y + 8, 4, 6)
  box(brush, '#C1902E', x + 11, y + 8, 4, 6)
  box(brush, '#FFE08A', x + 14, y + 16, 2, 2)
  box(brush, '#C9B78E', x - 1, y + 26, 22, 2)
}

function tree(brush: Brush, x: number, y: number) {
  shade(brush, x - 1, y + 38, 34, 6, 0.3)
  outlined(brush, '#7A4A33', x + 13, y + 28, 9, 17)
  box(brush, '#5B3426', x + 18, y + 29, 3, 15)
  // Round, in steps.
  for (const [inX, inY] of [[8, 0], [5, 2], [3, 5], [1, 9], [0, 12]] as const)
    outlined(brush, '#2F8A57', x + inX, y + inY, 34 - inX * 2, 33 - inY * 2 + (inX === 0 ? 2 : 0))
  for (const [inX, inY] of [[9, 1], [6, 3], [4, 6], [2, 10], [1, 13]] as const)
    box(brush, '#2F8A57', x + inX, y + inY, 34 - inX * 2, 33 - inY * 2)
  box(brush, '#48B06E', x + 9, y + 1, 16, 21)
  box(brush, '#48B06E', x + 5, y + 6, 21, 16)
  box(brush, '#1F6B45', x + 8, y + 24, 20, 4)
  box(brush, '#1F6B45', x + 25, y + 14, 5, 9)
  box(brush, '#7FD48E', x + 10, y + 6, 6, 3)
  box(brush, '#7FD48E', x + 19, y + 11, 5, 2)
  box(brush, '#7FD48E', x + 7, y + 14, 4, 2)
}

function hedge(brush: Brush, x: number, y: number, isLast: boolean) {
  outlined(brush, '#2F8A57', x, y, 18, isLast ? 20 : 18)
  box(brush, '#48B06E', x + 2, y + 3, 14, 7)
  box(brush, '#7FD48E', x + 4, y + 3, 3, 2)
  box(brush, '#7FD48E', x + 11, y + 5, 3, 1)
  box(brush, '#1F6B45', x + 3, y + 14, 3, 2)
  if (isLast)
    box(brush, '#1F6B45', x + 1, y + 16, 16, 3)
}

function fence(brush: Brush, from: number, to: number) {
  box(brush, PLUM, from, 181, to - from, 4)
  box(brush, '#C9B78E', from, 182, to - from, 2)
  box(brush, PLUM, from, 187, to - from, 4)
  box(brush, '#C9B78E', from, 188, to - from, 2)
  for (let x = from; x + 5 <= to + 1; x += 5) {
    box(brush, PLUM, x + 1, 176, 3, 1)
    box(brush, PLUM, x, 177, 5, 16)
    box(brush, CREAM, x + 1, 177, 3, 15)
    box(brush, '#C9B78E', x + 4, 178, 1, 14)
  }
}

/** Shut, it fills its tile. The square hole is where the handle should be. */
export function paintGateShut(isMended: boolean) {
  return picture(16, 18, (brush) => {
    outlined(brush, TEAL, 0, 0, 16, 18)
    box(brush, '#5FD0C2', 1, 1, 14, 2)
    for (const plank of [4, 8, 12])
      box(brush, '#137A78', plank, 3, 1, 12)
    box(brush, '#137A78', 1, 15, 14, 2)
    box(brush, isMended ? CORAL : PLUM, 12, 8, 3, 3)
  })
}

/** Swung back against the fence, with the new handle on it. */
export function paintGateOpen() {
  return picture(7, 20, (brush) => {
    outlined(brush, TEAL, 0, 0, 7, 20)
    box(brush, '#137A78', 4, 1, 2, 18)
    box(brush, '#5FD0C2', 1, 1, 5, 1)
    box(brush, CORAL, 1, 9, 4, 2)
  })
}

export function paintStreetLamp() {
  return picture(14, 46, (brush) => {
    shade(brush, 0, 42, 14, 4)
    outlined(brush, '#33456E', 1, 0, 12, 5)
    outlined(brush, '#DCE8EE', 2, 3, 10, 12)
    box(brush, '#FFFFFF', 4, 5, 3, 4)
    box(brush, '#33456E', 3, 13, 8, 2)
    box(brush, PLUM, 5, 15, 5, 27)
    box(brush, '#33456E', 6, 15, 3, 27)
    box(brush, '#4F6FA8', 6, 15, 1, 27)
    outlined(brush, '#33456E', 2, 40, 10, 5)
  })
}

export function paintSign() {
  return picture(22, 30, (brush) => {
    shade(brush, 5, 27, 14, 3)
    outlined(brush, '#7A4A33', 9, 0, 5, 29)
    box(brush, '#9C6242', 10, 1, 1, 27)
    arrowBoard(brush, 4, 'right')
    arrowBoard(brush, 13, 'left')
  })
}

function arrowBoard(brush: Brush, y: number, way: 'left' | 'right') {
  const start = way === 'right' ? 2 : 3
  outlined(brush, '#FFF3DC', start, y, 17, 8)
  const tip = way === 'right' ? 19 : 0
  box(brush, PLUM, tip, y + 1, 3, 6)
  box(brush, '#FFF3DC', way === 'right' ? 18 : 1, y + 2, 3, 4)
  // Writing, from a long way off.
  for (const [x, width] of [[4, 4], [9, 2], [12, 4]] as const)
    box(brush, '#8A5A3C', start + x - 1, y + 3, width - 1, 2)
}

export function paintButt() {
  return picture(16, 24, (brush) => {
    shade(brush, 0, 20, 16, 4)
    outlined(brush, '#4F6FA8', 1, 3, 14, 20)
    box(brush, '#6F8FCB', 3, 4, 2, 18)
    box(brush, '#33456E', 12, 4, 2, 18)
    for (const hoop of [8, 16])
      box(brush, '#33456E', 2, hoop, 12, 1)
    outlined(brush, '#33456E', 0, 0, 16, 6)
    box(brush, '#8CC6E2', 2, 2, 12, 2)
    // The frog.
    box(brush, '#7FD48E', 9, 1, 4, 2)
    box(brush, PLUM, 9, 1, 1, 1)
    box(brush, PLUM, 12, 1, 1, 1)
  })
}

/** A row of canes, tied along the top, with the beans most of the way up them. */
export function paintBeans() {
  return picture(32, 32, (brush) => {
    shade(brush, 2, 28, 28, 4)
    for (const x of [3, 10, 17, 24]) {
      for (let step = 0; step < 30; step++) {
        box(brush, '#7A4A33', x + Math.floor(step / 8), 30 - step, 1, 1)
        box(brush, '#7A4A33', x + 4 - Math.floor(step / 8), 30 - step, 1, 1)
      }
    }
    box(brush, '#5B3426', 3, 4, 26, 1)
    // One long tangle of leaves, ragged along the top and the bottom.
    const top = (x: number) => 7 + Math.round(scatter(Math.floor(x / 3), 31) * 5)
    const bottom = (x: number) => 23 + Math.round(scatter(Math.floor(x / 3), 32) * 3)
    for (let x = 1; x < 31; x++)
      box(brush, PLUM, x, top(x) - 1, 1, bottom(x) - top(x) + 2)
    for (let x = 2; x < 30; x++)
      box(brush, '#2F8A57', x, top(x), 1, bottom(x) - top(x))
    for (let leaf = 0; leaf < 26; leaf++) {
      const x = 2 + Math.floor(scatter(leaf, 33) * 25)
      const y = top(x) + 1 + Math.floor(scatter(leaf, 34) * 12)
      box(brush, leaf % 4 === 0 ? '#7FD48E' : '#48B06E', x, y, leaf % 4 === 0 ? 2 : 3, leaf % 4 === 0 ? 1 : 2)
    }
    for (const [x, y] of [[5, 14], [13, 18], [21, 13], [26, 19], [9, 21]] as const)
      box(brush, CORAL, x, y, 2, 2)
  })
}

/** What shines after seven, laid over the dark: the house's windows and the lamps' glass. */
export function paintGardenLit() {
  return picture(GARDEN_PICTURE.width, 240, (brush) => {
    brush.translate(GARDEN_PICTURE.left, 0)
    for (const x of [172, 242]) {
      for (const pane of [x + 2, x + 10]) {
        box(brush, '#FFD98A', pane, 75, 6, 11)
        box(brush, '#FFF3C4', pane, 75, 3, 4)
      }
    }
    for (const x of UPSTAIRS) {
      for (const pane of [164, 169]) {
        box(brush, '#FFD98A', x + pane, 44, 3, 11)
        box(brush, '#FFF3C4', x + pane, 44, 2, 4)
      }
    }
    for (const x of [113, 321]) {
      box(brush, '#FFE9A8', x + 3, 214, 8, 9)
      box(brush, '#FFFFFF', x + 4, 215, 3, 4)
    }
  })
}
