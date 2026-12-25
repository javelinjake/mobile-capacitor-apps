import type { Brush } from '../paint'
import type { Time } from './outside'
import { line, oval, roundThing } from '../kit/shapes'
import { box, CORAL, outlined, picture, PLUM, scatter, shade } from '../paint'
import { FLIGHTS, FLOORS_AT, PANES, STORES, TOWER, TOWER_PICTURE, WINDOWS } from './layout'

/** The tower itself, cut in half so that you can see in: brick outside, stone inside, five floors and the stairs. */

const BRICK = { main: '#A8545C', light: '#BE6A6C', dark: '#843F4E', edge: '#D98C84' }
const STONE = { main: '#BFB6CC', light: '#CEC6DA', dark: '#A79DB8', gap: '#9A90AE' }
const TIMBER = { light: '#DDA673', main: '#B87B50', dark: '#8A5A3C', deep: '#6E4530' }
const BLUE = { light: '#8FC4F2', main: '#4F82D0' }

const { left: LEFT, right: RIGHT, cut: CUT } = TOWER
const { height: TALL } = TOWER_PICTURE
const inside = { x: LEFT + CUT, wide: RIGHT - LEFT - CUT * 2 }

export function paintTower() {
  return picture(TOWER_PICTURE.width, TALL, (brush) => {
    brush.translate(-TOWER_PICTURE.x, 0)
    // What is outside is a sprite, over this.
    box(brush, '#4B4E86', TOWER_PICTURE.x, 0, TOWER_PICTURE.width, TALL)
    backWall(brush)
    cutWall(brush, LEFT)
    cutWall(brush, RIGHT - CUT)
    roofOf(brush)
    FLOORS_AT.forEach(feet => storey(brush, feet))
    foundations(brush)
    for (const flight of FLIGHTS)
      stairs(brush, flight.x, flight.from, flight.to)
    for (const { x, y } of WINDOWS)
      windowFrame(brush, x, y)
    harbourDoor(brush)
  })
}

/** Courses of stone. The wall curves away from you, so it is darker towards the cuts. */
function backWall(brush: Brush) {
  const { x, wide } = inside
  box(brush, STONE.main, x, 0, wide, TALL)
  for (let row = 0; row * 14 < TALL; row++) {
    const y = row * 14
    box(brush, STONE.gap, x, y, wide, 1)
    for (let across = row % 2 * 13 - 6; across < wide; across += 26) {
      const from = Math.max(0, across)
      box(brush, STONE.gap, x + from, y, 1, 14)
      const roll = scatter(across, row, 711)
      if (roll > 0.74)
        box(brush, STONE.light, x + from + 1, y + 1, Math.min(25, wide - from - 1), 13)
      else if (roll < 0.16)
        box(brush, STONE.dark, x + from + 1, y + 1, Math.min(25, wide - from - 1), 13)
    }
  }
  for (const [deep, strength] of [[26, 0.1], [14, 0.14], [6, 0.18]] as const) {
    shade(brush, x, 0, deep, TALL, strength)
    shade(brush, x + wide - deep, 0, deep, TALL, strength)
  }
}

function cutWall(brush: Brush, x: number) {
  box(brush, BRICK.main, x, 0, CUT, TALL)
  for (let row = 0; row * 8 < TALL; row++) {
    const y = row * 8
    box(brush, BRICK.dark, x, y, CUT, 1)
    const seam = row % 2 * 7
    for (let across = seam; across < CUT; across += 14) {
      box(brush, BRICK.dark, x + across, y, 1, 8)
      if (scatter(across + x, row, 713) > 0.72)
        box(brush, BRICK.light, x + across + 1, y + 1, Math.min(13, CUT - across - 1), 7)
    }
  }
  box(brush, PLUM, x, 0, 1, TALL)
  box(brush, PLUM, x + CUT - 1, 0, 1, TALL)
  // The side that is towards the room catches the light.
  box(brush, BRICK.edge, x === LEFT ? x + CUT - 2 : x + 1, 0, 1, TALL)
}

/** A strip of boards going back to the wall, and the end of them, with a joist here and there. */
function storey(brush: Brush, feet: number) {
  const { x, wide } = inside
  box(brush, TIMBER.main, x, feet - 16, wide, 18)
  for (const [down, colour] of [[0, TIMBER.dark], [5, TIMBER.dark], [11, TIMBER.dark]] as const)
    box(brush, colour, x, feet - 16 + down, wide, 1)
  for (let plank = 0; plank < 24; plank++)
    box(brush, TIMBER.dark, x + Math.floor(scatter(plank, feet, 715) * wide), feet - 16 + [0, 5, 11][plank % 3]!, 1, 6)
  box(brush, TIMBER.light, x, feet, wide, 2)
  shade(brush, x, feet - 16, wide, 4, 0.24)
  outlined(brush, TIMBER.main, x - 1, feet + 2, wide + 2, 11)
  box(brush, TIMBER.dark, x, feet + 8, wide, 4)
  for (let joist = 10; joist < wide; joist += 40)
    outlined(brush, TIMBER.deep, x + joist, feet + 4, 9, 7)
  shade(brush, x, feet + 13, wide, 7, 0.22)
}

/** The underneath of the room with the lens in it. */
function roofOf(brush: Brush) {
  const { x, wide } = inside
  outlined(brush, TIMBER.dark, x - 1, -1, wide + 2, 18)
  box(brush, TIMBER.main, x, 0, wide, 10)
  for (let joist = 10; joist < wide; joist += 26)
    outlined(brush, TIMBER.deep, x + joist, 5, 9, 10)
  shade(brush, x, 17, wide, 9, 0.24)
}

/** What it stands on, which has not moved since 1850. */
function foundations(brush: Brush) {
  const y = STORES + 13
  box(brush, '#6A6288', LEFT, y, RIGHT - LEFT, TALL - y)
  for (let row = 0; row < 4; row++) {
    for (let across = row % 2 * -12; across < RIGHT; across += 24) {
      const from = Math.max(LEFT, across)
      const to = Math.min(RIGHT, across + 24)
      outlined(brush, scatter(across, row, 717) > 0.6 ? '#7C749A' : '#6A6288', from, y + row * 11, to - from + 1, 12)
    }
  }
  box(brush, PLUM, LEFT, y, RIGHT - LEFT, 1)
}

/** One flight, two people wide, going up away from you. Blue rails, for holding on to in the dark. */
function stairs(brush: Brush, x: number, from: number, to: number) {
  const top = to
  const long = from - to - 8
  box(brush, PLUM, x - 1, top, 34, long)
  shade(brush, x + 33, top + 10, 5, long - 10, 0.24)
  for (let step = 0; step * 8 < long; step++) {
    const y = top + step * 8
    box(brush, TIMBER.light, x, y, 32, 4)
    box(brush, TIMBER.main, x, y + 3, 32, 2)
    box(brush, TIMBER.deep, x, y + 5, 32, 3)
    // Worn in two places, one for each of whoever you carry things with.
    for (const foot of [6, 20])
      box(brush, '#F0C091', x + foot, y + 1, 6, 1)
  }
  for (const side of [x - 4, x + 32]) {
    outlined(brush, TIMBER.dark, side, top - 14, 4, long + 14)
    box(brush, BLUE.main, side + 1, top - 13, 2, long + 12)
    box(brush, BLUE.light, side + 1, top - 13, 1, long + 12)
    for (let post = 0; post < long; post += 24)
      box(brush, PLUM, side, top + post, 4, 1)
    outlined(brush, '#E9B13F', side - 1, top - 17, 6, 6)
    outlined(brush, '#E9B13F', side - 1, from - 13, 6, 6)
  }
}

/** Deep, with a stone sill that has had a lot of elbows on it. The glass is a sprite. */
function windowFrame(brush: Brush, x: number, y: number) {
  const { wide, tall } = PANES
  roundThing(brush, STONE.light, x - 6, y - 9, wide + 12, 22)
  outlined(brush, STONE.light, x - 6, y + 2, wide + 12, tall + 3)
  box(brush, STONE.light, x - 5, y - 1, wide + 10, 8)
  outlined(brush, '#4B3A52', x - 2, y - 2, wide + 4, tall + 4)
  outlined(brush, '#E2DCEA', x - 8, y + tall + 3, wide + 16, 6)
  shade(brush, x - 6, y + tall + 9, wide + 12, 2, 0.24)
}

/** Out through the thickness of the wall to the harbour, with the door standing open. */
function harbourDoor(brush: Brush) {
  const top = STORES - 44
  outlined(brush, '#EFE0C8', LEFT - 1, top - 5, CUT + 1, 9)
  box(brush, '#3C3458', LEFT, top + 3, CUT, 41)
  box(brush, '#57507C', LEFT, top + 3, CUT, 6)
  box(brush, TIMBER.main, LEFT, STORES - 16, CUT, 18)
  box(brush, TIMBER.light, LEFT, STORES, CUT, 2)
  box(brush, TIMBER.dark, LEFT, STORES - 16, CUT, 1)
  // A mat, for the look of the thing.
  outlined(brush, '#2B8C7E', LEFT + 34, STORES - 11, 18, 9)
  for (let bristle = 0; bristle < 8; bristle++)
    box(brush, '#48BDAA', LEFT + 36 + bristle * 2, STORES - 9, 1, 5)
  // The door itself, folded back against the wall.
  outlined(brush, CORAL, LEFT + CUT, top - 4, 8, 33)
  box(brush, '#F78E7C', LEFT + CUT + 1, top - 3, 1, 31)
  box(brush, '#B23F3A', LEFT + CUT + 5, top - 3, 2, 31)
  box(brush, '#FFE08A', LEFT + CUT + 5, top + 14, 2, 3)
}

/** What you can see of the harbour through the thickness of the wall, 30 by 28: some sky, some sea, and a step. */
export function paintDoorway(time: Time) {
  const [sky, sea, stone] = { day: ['#C6E9F6', '#6DB7D2', '#C9C3D3'], gold: ['#FFD193', '#C99A94', '#D8B8A0'], dusk: ['#E9A0A2', '#8C6C9E', '#A98CB0'], night: ['#5A64C8', '#3A46A4', '#6E76C0'] }[time] as [string, string, string]
  return picture(30, 28, (brush) => {
    box(brush, sky, 0, 0, 30, 14)
    box(brush, sea, 0, 14, 30, 6)
    box(brush, stone, 0, 20, 30, 8)
    box(brush, '#FFFFFF', 0, 20, 30, 1)
    // The wall is as thick as two people, and dark on the inside.
    shade(brush, 0, 0, 30, 5, 0.4)
    shade(brush, 20, 0, 10, 28, 0.3)
  })
}

/** The way up into the light, at the top of the last flight. `isLit` once there is one. 48 by 34. */
export function paintHatch(isLit: boolean) {
  return picture(48, 34, (brush) => {
    outlined(brush, '#4F6FA8', 0, 0, 48, 34)
    box(brush, '#8FA9D8', 1, 1, 46, 2)
    box(brush, isLit ? '#FFE9A8' : '#2C2A5C', 6, 5, 36, 29)
    oval(brush, isLit ? '#FFFFFF' : '#3D3C78', 12, 8, 24, 18)
    for (const bolt of [2, 43]) {
      box(brush, '#E9B13F', bolt, 8, 2, 2)
      box(brush, '#E9B13F', bolt, 24, 2, 2)
    }
  })
}

/** From the ceiling on a chain, 18 by 40, with a yellow shade. */
export function paintLantern() {
  return picture(18, 40, (brush) => {
    for (let chain = 0; chain < 18; chain += 3)
      outlined(brush, '#8F86A6', 8, chain, 3, 4)
    for (let row = 0; row < 8; row++) {
      const half = 3 + Math.round(row * 0.75)
      box(brush, PLUM, 8 - half, 17 + row, half * 2 + 3, 1)
      box(brush, row < 2 ? '#FFE08A' : '#F2B53A', 9 - half, 17 + row, half * 2 + 1, 1)
      box(brush, '#C98622', 9 + Math.floor(half / 2), 17 + row, Math.ceil(half / 2) + 1, 1)
    }
    outlined(brush, PLUM, 1, 24, 17, 3)
    box(brush, '#C98622', 2, 25, 15, 1)
    outlined(brush, '#7D8AA6', 4, 26, 11, 10)
    box(brush, '#A9B7CC', 5, 27, 3, 6)
    outlined(brush, '#33456E', 6, 35, 7, 4)
  })
}

/** Its glass alight, the same size, for a sprite that shines. It breathes: `frame` 0 or 1. */
export function paintLanternLit(frame: number) {
  return picture(18, 40, (brush) => {
    box(brush, '#FFD98A', 5, 27, 9, 8)
    box(brush, '#FFF3C4', 6, 28 + frame, 7, 6 - frame)
    box(brush, '#FFFFFF', 8, 30, 3, 3)
    line(brush, '#FFF3C4', 3, 25, 15, 25)
  })
}
