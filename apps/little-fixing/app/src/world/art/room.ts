import type { Brush } from './paint'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter, shade, TEAL, YELLOW } from './paint'

/** Your bedroom: 196 by 232, with 10 pixels of wall at the left and the back wall 52 pixels tall. */
export const ROOM_PICTURE = { left: 10, top: 52, width: 196, height: 232 }

const WALL = '#5B3426'

export function paintRoom() {
  return picture(ROOM_PICTURE.width, ROOM_PICTURE.height, (brush) => {
    box(brush, WALL, 0, 0, ROOM_PICTURE.width, ROOM_PICTURE.height)
    backWall(brush)
    floor(brush)
    rug(brush)
    windowAndCurtains(brush, 44, 10)
    poster(brush, 18, 12)
    shelf(brush, 86, 28)
    pegboard(brush, 114, 6)
    desk(brush, 106, 37)
    bed(brush, 10, 62)
    stairsDown(brush)
    floorLamp(brush, 77, 24)
  })
}

function backWall(brush: Brush) {
  for (let x = 0; x < 176; x += 8)
    box(brush, (x / 8) % 2 === 0 ? '#F0D9B4' : '#E7C99C', 10 + x, 4, 8, 42)
  for (let x = 0; x < 176; x += 16) {
    for (let y = 0; y < 4; y++)
      box(brush, '#EDB092', 10 + x + (y % 2 === 0 ? 3 : 11), 9 + y * 10, 2, 2)
  }
  box(brush, '#B87A52', 10, 46, 176, 1)
  box(brush, '#8A5A3C', 10, 47, 176, 5)
}

function floor(brush: Brush) {
  brush.save()
  brush.beginPath()
  brush.rect(10, 52, 176, 160)
  brush.clip()
  for (let row = 0; row < 20; row++) {
    const y = 52 + row * 8
    box(brush, row % 2 === 0 ? '#D39660' : '#C98B56', 10, y, 176, 7)
    box(brush, '#B27843', 10, y + 7, 176, 1)
    for (let x = 10 + Math.floor(scatter(row, 3) * 34); x < 186; x += 22 + Math.floor(scatter(x, row) * 26))
      box(brush, '#B27843', x, y, 1, 7)
  }
  brush.restore()
  // The back wall's own shadow.
  shade(brush, 10, 52, 176, 5, 0.2)
}

/** Down through the bottom wall to the kitchen, a post at each side. The tile you walk into is the top step. */
function stairsDown(brush: Brush) {
  box(brush, PLUM, 87, 211, 22, 21)
  const treads = ['#E0A968', '#C08A52', '#99683F', '#6F482F', '#4A2F28']
  treads.forEach((tread, step) => {
    box(brush, tread, 88, 212 + step * 4, 20, 3)
    // The same runner as at the bottom.
    box(brush, step < 2 ? CORAL : step < 4 ? '#B23F3A' : '#7E2B30', 94, 212 + step * 4, 8, 3)
  })
  for (const post of [83, 108]) {
    outlined(brush, '#A2683A', post, 197, 5, 17)
    outlined(brush, '#D6995E', post - 1, 194, 7, 5)
  }
}

export function doormat(brush: Brush, x: number, y: number) {
  outlined(brush, TEAL, x, y, 24, 11)
  box(brush, '#5FD0C2', x + 2, y + 2, 20, 1)
  box(brush, '#137A78', x + 2, y + 8, 20, 1)
  for (let bristle = x + 3; bristle < x + 21; bristle += 4)
    box(brush, '#5FD0C2', bristle, y + 5, 2, 1)
}

/** The sun through the window, on its own so it can go in when the lamps come on. */
export function paintSunbeam() {
  return picture(52, 56, (brush) => {
    for (let step = 0; step < 56; step++)
      box(brush, 'rgba(255, 240, 190, 0.22)', Math.floor(step / 3.6), step, 28 + Math.floor(step / 7), 1)
  })
}

function rug(brush: Brush) {
  box(brush, '#D8574A', 58, 118, 80, 56)
  box(brush, '#F0826E', 61, 121, 74, 50)
  box(brush, '#FFE1B0', 67, 127, 62, 38)
  box(brush, '#F0826E', 70, 130, 56, 32)
  box(brush, '#FFE1B0', 90, 141, 16, 10)
  for (let y = 119; y < 174; y += 3) {
    box(brush, '#FFE1B0', 56, y, 2, 1)
    box(brush, '#FFE1B0', 138, y, 2, 1)
  }
}

function windowAndCurtains(brush: Brush, x: number, y: number) {
  outlined(brush, '#FFF3DC', x, y, 36, 30)
  box(brush, '#BFE6F7', x + 4, y + 4, 28, 11)
  box(brush, '#8CC6E2', x + 4, y + 15, 28, 4)
  box(brush, '#3FA3C4', x + 4, y + 19, 28, 4)
  box(brush, '#FFF3DC', x + 17, y + 4, 2, 19)
  box(brush, '#D8C9AC', x + 1, y + 25, 34, 4)
  for (const curtain of [x + 1, x + 30]) {
    box(brush, CORAL, curtain, y + 1, 5, 20)
    box(brush, '#B23F3A', curtain === x + 1 ? curtain + 4 : curtain, y + 1, 1, 20)
  }
}

function poster(brush: Brush, x: number, y: number) {
  outlined(brush, '#FFF3DC', x, y, 18, 22)
  box(brush, '#4F8FCB', x + 3, y + 3, 12, 9)
  box(brush, '#33669B', x + 3, y + 12, 12, 2)
  // A lighthouse with its flag out.
  box(brush, CREAM, x + 8, y + 5, 2, 7)
  box(brush, CORAL, x + 10, y + 6, 4, 3)
  box(brush, '#C9B78E', x + 4, y + 16, 10, 1)
  box(brush, '#C9B78E', x + 5, y + 18, 8, 1)
}

function shelf(brush: Brush, x: number, y: number) {
  outlined(brush, '#A2683A', x - 1, y + 9, 31, 5)
  const spools: [string, string][] = [[CORAL, '#B23F3A'], ['#48BDAA', '#1E7470'], [YELLOW, '#C98622'], ['#8FA3E8', '#4B6BC1']]
  spools.forEach(([light, dark], index) => {
    outlined(brush, dark, x + index * 7, y, 8, 10)
    box(brush, light, x + 2 + index * 7, y + 1, 4, 8)
    box(brush, PLUM, x + 3 + index * 7, y + 4, 2, 3)
  })
}

function pegboard(brush: Brush, x: number, y: number) {
  outlined(brush, '#D5995D', x, y, 66, 28)
  box(brush, '#EDBB80', x + 1, y + 1, 64, 2)
  for (let across = 0; across < 15; across++) {
    for (let down = 0; down < 6; down++)
      box(brush, '#A8713C', x + 4 + across * 4, y + 5 + down * 4, 1, 1)
  }
}

function desk(brush: Brush, x: number, y: number) {
  shade(brush, x + 1, y + 29, 66, 4)
  for (const leg of [x + 2, x + 59])
    outlined(brush, '#7A4A2B', leg, y + 18, 7, 14)
  outlined(brush, '#5E361F', x + 24, y + 18, 19, 12)
  box(brush, '#7A4A2B', x + 25, y + 19, 17, 1)
  box(brush, '#E9B479', x + 32, y + 22, 3, 1)
  outlined(brush, '#D6995E', x, y, 68, 21)
  box(brush, '#E9B479', x + 1, y + 1, 66, 3)
  box(brush, '#A2683A', x + 1, y + 16, 66, 4)
  box(brush, '#B27843', x + 5, y + 8, 9, 1)
  box(brush, '#B27843', x + 46, y + 11, 8, 1)
  // A box of screws, open.
  outlined(brush, '#E2B07A', x + 49, y - 5, 14, 13)
  box(brush, '#B9834D', x + 50, y + 1, 12, 6)
  box(brush, '#FBE9C7', x + 54, y - 4, 4, 8)
}

function floorLamp(brush: Brush, x: number, y: number) {
  outlined(brush, '#3A3458', x + 2, y + 37, 10, 5)
  box(brush, PLUM, x + 5, y + 12, 4, 26)
  box(brush, '#5A5280', x + 6, y + 12, 2, 26)
  outlined(brush, '#E9D9B4', x, y, 13, 14)
  box(brush, '#F6EBCF', x + 3, y + 2, 5, 7)
  box(brush, '#C9B78E', x + 1, y + 11, 11, 2)
}

function bed(brush: Brush, x: number, y: number) {
  shade(brush, x, y + 50, 34, 3)
  outlined(brush, '#7A4A33', x - 1, y, 35, 52)
  box(brush, '#B87A52', x, y + 2, 32, 2)
  box(brush, '#9C6242', x, y + 4, 32, 6)
  box(brush, '#FFF3DC', x, y + 10, 33, 14)
  box(brush, CREAM, x + 3, y + 12, 26, 8)
  box(brush, '#E7DCEB', x + 3, y + 20, 26, 1)
  box(brush, '#2B9C8F', x, y + 24, 33, 20)
  box(brush, '#48BDAA', x, y + 24, 33, 3)
  for (const stripe of [30, 35, 40])
    box(brush, '#8FDFCC', x, y + stripe, 33, 1)
  box(brush, '#1E7470', x, y + 44, 33, 3)
}

export function paintParcel() {
  return picture(20, 20, (brush) => {
    shade(brush, 1, 17, 18, 3)
    outlined(brush, '#E2B07A', 0, 0, 20, 18)
    box(brush, '#F0C998', 1, 1, 18, 1)
    box(brush, '#B9834D', 1, 8, 18, 7)
    box(brush, '#9A6A3A', 1, 15, 18, 2)
    box(brush, '#FBE9C7', 8, 1, 4, 7)
    box(brush, '#E8D3A6', 8, 8, 4, 3)
  })
}

export function paintPlant() {
  return picture(16, 26, (brush) => {
    shade(brush, 1, 23, 14, 3)
    outlined(brush, CORAL, 3, 15, 10, 10)
    box(brush, '#FF9A86', 4, 16, 8, 1)
    box(brush, '#B23F3A', 4, 21, 8, 3)
    // Three big leaves, one of them trying its best.
    outlined(brush, '#48B06E', 0, 5, 7, 8)
    outlined(brush, '#48B06E', 9, 3, 7, 9)
    outlined(brush, '#2F8A57', 4, 0, 8, 16)
    box(brush, '#48B06E', 5, 1, 4, 10)
    box(brush, '#7FD48E', 6, 2, 2, 3)
    box(brush, '#7FD48E', 1, 6, 3, 2)
    box(brush, '#7FD48E', 11, 4, 3, 2)
    box(brush, '#1F6B45', 7, 11, 2, 5)
  })
}

/** The lamp's shade with the bulb on. */
export function paintRoomLit() {
  return picture(ROOM_PICTURE.width, 40, (brush) => {
    box(brush, '#FFE9A8', 78, 25, 11, 10)
    box(brush, '#FFFBE8', 80, 26, 5, 7)
  })
}
