import type { Brush } from './paint'
import { onTheGlass } from './kit/glass'
import { box, CORAL, courses, CREAM, outlined, picture, PLUM, scatter, shade, stamp, TEAL, YELLOW } from './paint'
import { doormat } from './room'

/** Under your bedroom and as wide: 196 by 176, with the stairs in the back wall and the front door across from them. */
export const KITCHEN_PICTURE = { left: 10, top: 52, width: 196, height: 176 }

const WALL = '#5B3426'

export function paintKitchen() {
  return picture(KITCHEN_PICTURE.width, KITCHEN_PICTURE.height, (brush) => {
    box(brush, WALL, 0, 0, KITCHEN_PICTURE.width, KITCHEN_PICTURE.height)
    backWall(brush)
    // Square flags, worn in the middle.
    courses(brush, { x: 10, y: 52, width: 176, height: 112 }, { width: 22, height: 16 }, '#B9A98F', ['#D8C9AC', '#D2C2A4', '#DDCFB4'], 11)
    for (let crumb = 0; crumb < 60; crumb++)
      box(brush, '#C4B496', 12 + Math.floor(scatter(crumb, 4) * 170), 56 + Math.floor(scatter(crumb, 5) * 104), 2, 1)
    shade(brush, 10, 52, 176, 5, 0.2)
    stairsUp(brush, 84, 6)
    windowOverSink(brush, 24, 8)
    counter(brush, 10, 34)
    dresser(brush, 138, 10)
    frontDoor(brush)
  })
}

function backWall(brush: Brush) {
  box(brush, '#DCE7DA', 10, 4, 176, 42)
  for (let x = 14; x < 186; x += 8)
    box(brush, '#CBDACB', x, 4, 1, 42)
  // Tiles behind the counter.
  for (let y = 0; y < 2; y++) {
    for (let x = 0; x < 8; x++)
      outlinedTile(brush, 10 + x * 8, 30 + y * 7, (x + y) % 2 === 0)
  }
  box(brush, '#3C8C82', 10, 46, 176, 1)
  box(brush, '#1E7470', 10, 47, 176, 5)
}

function outlinedTile(brush: Brush, x: number, y: number, isTeal: boolean) {
  box(brush, '#FFFDF4', x, y, 8, 7)
  box(brush, isTeal ? '#8FD6CC' : '#F6EBCF', x, y, 7, 6)
}

/** Going up and away from you, to your bedroom. */
function stairsUp(brush: Brush, x: number, y: number) {
  box(brush, PLUM, x - 1, y - 1, 30, 48)
  box(brush, '#3E2A3A', x, y, 28, 46)
  const treads = ['#5E3E33', '#7A5238', '#94663F', '#AE7C4A', '#C99257', '#E0A968']
  treads.forEach((tread, step) => {
    const top = y + 6 + step * 7 - Math.floor(step / 3)
    const inset = Math.max(0, 5 - step)
    box(brush, tread, x + inset, top, 28 - inset * 2, 4)
    box(brush, 'rgba(32, 18, 58, 0.35)', x + inset, top + 4, 28 - inset * 2, 4)
    // A runner down the middle.
    box(brush, step > 3 ? CORAL : '#B23F3A', x + 9, top, 10, 4)
    box(brush, '#8C2F33', x + 9, top + 4, 10, 4)
  })
  // The frame, and a post at each side.
  box(brush, '#FFF3DC', x - 3, y - 3, 34, 3)
  for (const side of [x - 4, x + 28]) {
    box(brush, PLUM, side - 1, y - 3, 1, 50)
    box(brush, '#FFF3DC', side, y - 3, 3, 49)
    box(brush, '#D8C9AC', side + 3, y - 3, 1, 49)
  }
}

function windowOverSink(brush: Brush, x: number, y: number) {
  outlined(brush, '#FFF3DC', x, y, 34, 24)
  box(brush, '#BFE6F7', x + 3, y + 3, 28, 13)
  // The top of the garden, and the sea past it.
  box(brush, '#3FA3C4', x + 3, y + 11, 28, 2)
  box(brush, '#79C267', x + 3, y + 13, 28, 5)
  box(brush, '#48B06E', x + 5, y + 12, 6, 5)
  box(brush, '#48B06E', x + 24, y + 11, 5, 6)
  onTheGlass(brush, { x: x + 3, y: y + 3, width: 28, height: 15 })
  box(brush, '#FFF3DC', x + 16, y + 3, 2, 15)
  box(brush, '#D8C9AC', x + 1, y + 20, 32, 3)
  // Half a gingham curtain. The other half is a tea towel now.
  for (let across = 0; across < 14; across++)
    box(brush, across % 2 === 0 ? CORAL : '#FFE1B0', x + 1 + across, y + 1, 1, 6 + (across % 3))
}

function counter(brush: Brush, x: number, y: number) {
  shade(brush, x, y + 33, 66, 4)
  outlined(brush, '#2B9C8F', x - 1, y + 8, 67, 26)
  box(brush, '#1E7470', x, y + 28, 65, 5)
  for (const door of [2, 18, 34, 50]) {
    box(brush, '#48BDAA', x + door, y + 13, 13, 13)
    box(brush, '#2B9C8F', x + door + 1, y + 14, 11, 11)
    box(brush, CREAM, x + door + 10, y + 18, 2, 2)
  }
  outlined(brush, '#D6995E', x - 1, y, 67, 10)
  box(brush, '#E9B479', x, y + 1, 65, 2)
  box(brush, '#A2683A', x, y + 7, 65, 2)
  kettle(brush, x + 19, y - 11)
  // The sink, and one plate that has been drying since Tuesday.
  outlined(brush, '#C9CED8', x + 40, y + 1, 18, 6)
  box(brush, '#8C95A8', x + 42, y + 2, 14, 3)
  outlined(brush, '#C9CED8', x + 47, y - 5, 3, 7)
  outlined(brush, '#FFFFFF', x + 3, y - 6, 10, 9)
  box(brush, '#8FA3E8', x + 5, y - 4, 6, 1)
}

/** On the counter, and again over the top of itself once its lid has something to say. 16 by 12. */
export function kettle(brush: Brush, x: number, y: number) {
  stamp(brush, [
    '....KKKKKK......',
    '...K......K.....',
    '...K......K.....',
    '....KKKKKK......',
    '...KhhhhhhK..KK.',
    '..KhhYYYYYYKKyyK',
    '..KhYYYYYYYYyyK.',
    '.KhYYYYYYYYYyK..',
    '.KhYYYYYYYYyyK..',
    '.KYYYYYYYYYyyK..',
    '.KyyyyyyyyyyyK..',
    '..KKKKKKKKKKK...',
  ], { K: PLUM, Y: YELLOW, y: '#C1902E', h: '#FFE08A' }, x, y)
}

function dresser(brush: Brush, x: number, y: number) {
  shade(brush, x, y + 57, 48, 4)
  outlined(brush, '#A2683A', x - 1, y, 48, 58)
  box(brush, '#B87A52', x, y + 1, 46, 2)
  box(brush, '#6E4530', x + 2, y + 5, 42, 24)
  for (const shelf of [15, 27])
    box(brush, '#B87A52', x + 2, y + shelf, 42, 2)
  for (const [plate, colour] of [[4, '#8FD6CC'], [14, '#FFE1B0'], [24, '#8FA3E8'], [34, '#FF9A86']] as const) {
    outlined(brush, CREAM, x + plate, y + 6, 9, 9)
    box(brush, colour, x + plate + 3, y + 9, 3, 3)
  }
  for (const [mug, colour] of [[5, CORAL], [13, TEAL], [21, CREAM]] as const)
    outlined(brush, colour, x + mug, y + 20, 6, 7)
  box(brush, '#D6995E', x, y + 30, 46, 4)
  // A lamp, standing in front of the mug nobody uses.
  outlined(brush, YELLOW, x + 36, y + 27, 6, 6)
  outlined(brush, '#E9D9B4', x + 33, y + 18, 12, 10)
  box(brush, '#F6EBCF', x + 36, y + 20, 4, 5)
  for (const drawer of [2, 24]) {
    box(brush, '#8A5A3C', x + drawer, y + 37, 20, 8)
    box(brush, '#B87A52', x + drawer + 1, y + 38, 18, 6)
    box(brush, YELLOW, x + drawer + 8, y + 40, 4, 1)
    box(brush, '#8A5A3C', x + drawer, y + 47, 20, 8)
    box(brush, '#B87A52', x + drawer + 1, y + 48, 18, 6)
  }
}

/** Through the bottom wall, standing open, with the mat inside it. */
function frontDoor(brush: Brush) {
  box(brush, '#E8D3A6', 89, 164, 18, 12)
  box(brush, '#CDB380', 89, 171, 18, 1)
  box(brush, PLUM, 88, 164, 1, 12)
  box(brush, PLUM, 107, 164, 1, 12)
  outlined(brush, YELLOW, 107, 163, 4, 13)
  doormat(brush, 86, 151)
}

/** The table, with a chair at each end and five mugs. */
export function paintTable() {
  return picture(48, 32, (brush) => {
    shade(brush, 3, 27, 42, 4)
    for (const chair of [0, 40]) {
      outlined(brush, '#8A5A3C', chair, 4, 8, 13)
      box(brush, '#B87A52', chair + 2, 6, 4, 9)
      outlined(brush, '#8A5A3C', chair + 1, 16, 6, 12)
    }
    for (const leg of [9, 34])
      outlined(brush, '#7A4A2B', leg, 18, 5, 12)
    outlined(brush, '#D6995E', 5, 6, 38, 16)
    box(brush, '#E9B479', 6, 7, 36, 2)
    box(brush, '#A2683A', 6, 18, 36, 3)
    ;([[8, 2, CREAM], [15, 6, CORAL], [22, 1, '#8FA3E8'], [28, 6, TEAL], [35, 3, YELLOW]] as const).forEach(([x, y, colour]) => {
      outlined(brush, colour, x, y, 6, 7)
      box(brush, '#6E4530', x + 1, y + 1, 4, 1)
    })
  })
}

export function paintWellies() {
  return picture(16, 18, (brush) => {
    shade(brush, 1, 15, 14, 3)
    // One of them has gone to seed.
    box(brush, '#48B06E', 3, 0, 1, 4)
    box(brush, '#7FD48E', 1, 0, 2, 2)
    box(brush, '#7FD48E', 4, 1, 2, 2)
    for (const boot of [1, 8]) {
      outlined(brush, '#48B06E', boot, 4, 6, 12)
      outlined(brush, '#48B06E', boot, 11, 8, 6)
      box(brush, '#48B06E', boot + 1, 10, 4, 3)
      box(brush, '#7FD48E', boot + 1, 5, 2, 6)
      box(brush, '#2F8A57', boot + 1, 15, 6, 1)
    }
  })
}

/** The lamp on the dresser, with the bulb on. */
export function paintKitchenLit() {
  return picture(KITCHEN_PICTURE.width, 40, (brush) => {
    box(brush, '#FFE9A8', 172, 29, 10, 8)
    box(brush, '#FFFBE8', 174, 30, 5, 5)
  })
}
