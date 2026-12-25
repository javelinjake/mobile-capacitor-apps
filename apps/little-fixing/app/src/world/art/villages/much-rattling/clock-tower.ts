import type { Brush } from '../../paint'
import { steps } from '../../kit/roads'
import { line, oval, roundThing } from '../../kit/shapes'
import { mat } from '../../kit/ways'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter, shade, YELLOW } from '../../paint'

/**
 * Inside the clock tower, with the front taken off: the bell at the top, the works in the middle, boots at the bottom.
 * At both sides of it is the viaduct, which it was built hard up against, so that everybody could see the clock.
 */
export const CLOCK_TOWER_PICTURE = { x: -104, y: -16, width: 432, height: 400 }
const { x: LEFT, y: TOP, width: WIDE, height: TALL } = CLOCK_TOWER_PICTURE

/** Where feet go along the front of each floor, from the bottom. Every floor is two tiles deep. */
export const FLOOR = { hall: 352, works: 240, bell: 128 }
/** Between the walls. */
const INSIDE = { left: 16, right: 208 }
const FLIGHTS = [{ x: 160, from: FLOOR.hall - 32, to: FLOOR.works }, { x: 32, from: FLOOR.works - 32, to: FLOOR.bell }] as const
/** The back of the clock, from behind. */
export const DIAL = { x: 88, y: 147, size: 60 }
/** Where the rope comes down: the middle of it. */
export const ROPE = 87

const STONE = { main: '#CFC4B4', light: '#DDD3C4', dark: '#BDB1A0', gap: '#A89C8C' }
const TIMBER = { light: '#DDA673', main: '#B87B50', dark: '#8A5A3C', deep: '#6E4530' }
const BRICK = { main: '#A9646C', light: '#C48189', dark: '#8F525D', gap: '#7E4353' }

export function paintClockTower() {
  return picture(WIDE, TALL, (brush) => {
    brush.translate(-LEFT, -TOP)
    outside(brush)
    stones(brush)
    for (const x of [0, INSIDE.right])
      cutWall(brush, x)
    beamsUp(brush)
    for (const feet of Object.values(FLOOR))
      storey(brush, feet)
    footings(brush)
    dial(brush)
    rope(brush)
    for (const { x, from, to } of FLIGHTS)
      stairs(brush, x, from, to)
    doorOut(brush)
  })
}

/** The railway, on a level with the bell, and what holds it up. */
function outside(brush: Brush) {
  box(brush, '#BFE4F2', LEFT, TOP, WIDE, 160)
  for (const [x, y, wide] of [[-92, 20, 34], [-60, 48, 26], [232, 34, 38], [290, 12, 30]] as const) {
    oval(brush, '#FFFFFF', x, y, wide, 9)
    oval(brush, '#FFFFFF', x + 7, y - 5, wide - 15, 12)
  }
  for (const [from, to] of [[LEFT, 0], [224, LEFT + WIDE]] as const) {
    const wide = to - from
    box(brush, BRICK.main, from, 104, wide, TALL)
    for (let row = 0; row * 8 < TALL; row++) {
      box(brush, BRICK.gap, from, 104 + row * 8, wide, 1)
      for (let across = row % 2 * 8; across < wide; across += 16) {
        box(brush, BRICK.gap, from + across, 104 + row * 8, 1, 8)
        const roll = scatter(across + from, row, 441)
        if (roll > 0.72)
          box(brush, roll > 0.86 ? BRICK.light : BRICK.dark, from + across + 1, 105 + row * 8, Math.min(15, wide - across - 1), 7)
      }
    }
    outlined(brush, '#E2D8CA', from - 1, 98, wide + 2, 8)
    outlined(brush, '#CFC4B4', from - 1, 120, wide + 2, 6)
    shade(brush, from, 126, wide, 4, 0.24)
    // Rails, and the sleepers’ ends.
    box(brush, '#C9CED8', from, 95, wide, 2)
    box(brush, PLUM, from, 97, wide, 1)
  }
  // Half an arch at each side, and the grass a long way down.
  for (const x of [-140, 252]) {
    roundThing(brush, BRICK.gap, x, 160, 112, 112)
    roundThing(brush, '#BFE4F2', x + 7, 167, 98, 98)
    outlined(brush, BRICK.gap, x, 214, 112, 200)
    box(brush, '#BFE4F2', x + 7, 213, 98, 80)
    box(brush, '#6DBB5C', x + 7, 292, 98, 120)
    oval(brush, '#6DBB5C', x + 7, 280, 98, 30)
    shade(brush, x + 7, 167, 98, 5, 0.2)
  }
  shade(brush, -8, 104, 8, TALL, 0.24)
  shade(brush, 224, 104, 8, TALL, 0.24)
}

/** After dark, over all of that. */
export function paintOutsideLit(brush: Brush) {
  brush.translate(-LEFT, -TOP)
  for (const [from, to] of [[LEFT, -1], [225, LEFT + WIDE]] as const) {
    box(brush, '#1F2150', from, TOP, to - from, 110)
    for (let star = 0; star < 16; star++)
      box(brush, '#C9CBF0', from + Math.floor(scatter(star, from, 443) * (to - from)), TOP + Math.floor(scatter(star, from, 445) * 100), 1, 1)
  }
  oval(brush, '#FFF3C4', DIAL.x + 3, DIAL.y + 3, DIAL.size - 6, DIAL.size - 6)
  marks(brush, '#8A661A')
  // The works stand in front of the rest of it.
  brush.clearRect(DIAL.x - 4, FLOOR.works - 78, DIAL.size + 8, 60)
}

function stones(brush: Brush) {
  const wide = INSIDE.right - INSIDE.left
  box(brush, STONE.main, INSIDE.left, TOP, wide, TALL)
  for (let row = 0; row * 12 < TALL; row++) {
    const y = TOP + row * 12
    box(brush, STONE.gap, INSIDE.left, y, wide, 1)
    for (let across = row % 2 * 12 - 6; across < wide; across += 24) {
      const from = Math.max(0, across)
      box(brush, STONE.gap, INSIDE.left + from, y, 1, 12)
      const roll = scatter(across, row, 447)
      if (roll > 0.72 || roll < 0.18)
        box(brush, roll > 0.5 ? STONE.light : STONE.dark, INSIDE.left + from + 1, y + 1, Math.min(23, wide - from - 1), 11)
    }
  }
  for (const [deep, strength] of [[16, 0.1], [7, 0.16]] as const) {
    shade(brush, INSIDE.left, TOP, deep, TALL, strength)
    shade(brush, INSIDE.right - deep, TOP, deep, TALL, strength)
  }
}

function cutWall(brush: Brush, x: number) {
  box(brush, '#EFE7DB', x, TOP, 16, TALL)
  for (let row = 0; row * 14 < TALL; row++) {
    box(brush, STONE.gap, x, TOP + row * 14, 16, 1)
    box(brush, STONE.gap, x + (row % 2 === 0 ? 10 : 5), TOP + row * 14, 1, 14)
  }
  box(brush, PLUM, x, TOP, 1, TALL)
  box(brush, PLUM, x + 15, TOP, 1, TALL)
}

/** What the bell hangs from. It could hold up a bus. */
function beamsUp(brush: Brush) {
  shade(brush, INSIDE.left, TOP, INSIDE.right - INSIDE.left, 34, 0.24)
  for (const [x, lean] of [[26, 1], [186, -1]] as const) {
    line(brush, PLUM, x, 30, x + lean * 44, TOP, 11)
    line(brush, TIMBER.main, x, 30, x + lean * 44, TOP, 8)
  }
  outlined(brush, TIMBER.main, INSIDE.left, 0, INSIDE.right - INSIDE.left, 14)
  box(brush, TIMBER.light, INSIDE.left + 1, 1, INSIDE.right - INSIDE.left - 2, 2)
  box(brush, TIMBER.dark, INSIDE.left + 1, 10, INSIDE.right - INSIDE.left - 2, 3)
  for (const bolt of [92, 146])
    outlined(brush, '#6B748A', bolt, 3, 5, 5)
}

/** Boards going back to the wall, two tiles of them, and the end of them with the joists showing. */
function storey(brush: Brush, feet: number) {
  const { left, right } = INSIDE
  const wide = right - left
  box(brush, TIMBER.main, left, feet - 32, wide, 32)
  for (let board = 0; board < 5; board++) {
    box(brush, TIMBER.dark, left, feet - 32 + board * 7, wide, 1)
    for (let nail = 0; nail < 3; nail++)
      box(brush, TIMBER.dark, left + Math.floor(scatter(board * 5 + nail, feet, 449) * wide), feet - 32 + board * 7, 1, 7)
  }
  shade(brush, left, feet - 32, wide, 5, 0.26)
  box(brush, TIMBER.light, left, feet - 1, wide, 2)
  outlined(brush, TIMBER.main, left - 1, feet + 1, wide + 2, 11)
  box(brush, TIMBER.dark, left, feet + 7, wide, 4)
  for (let joist = 12; joist < wide; joist += 36)
    outlined(brush, TIMBER.deep, left + joist, feet + 3, 9, 7)
  shade(brush, left, feet + 12, wide, 7, 0.24)
}

function footings(brush: Brush) {
  const y = FLOOR.hall + 12
  box(brush, '#8E8598', LEFT, y, WIDE, TALL)
  box(brush, PLUM, LEFT, y, WIDE, 1)
  for (let row = 0; row < 3; row++) {
    for (let x = LEFT - row % 2 * 14; x < LEFT + WIDE; x += 28)
      outlined(brush, scatter(x, row, 451) > 0.6 ? '#9C94A6' : '#8E8598', x, y + 1 + row * 11, 29, 12)
  }
}

/** Glass, with the numbers on the other side of it, so that from here everything is a bit later or a bit earlier. */
function dial(brush: Brush) {
  const { x, y, size } = DIAL
  roundThing(brush, '#33456E', x - 2, y - 2, size + 4, size + 4)
  roundThing(brush, '#E9B13F', x, y, size, size)
  oval(brush, '#FFF8EA', x + 3, y + 3, size - 6, size - 6)
  marks(brush, '#B9A98F')
}

function marks(brush: Brush, colour: string) {
  const { x, y, size } = DIAL
  for (let hour = 0; hour < 12; hour++) {
    const angle = hour * Math.PI / 6
    const big = hour % 3 === 0 ? 5 : 3
    box(brush, colour, Math.round(x + size / 2 + Math.sin(angle) * 22 - big / 2), Math.round(y + size / 2 - Math.cos(angle) * 22 - big / 2), big, big)
  }
}

/** Both hands, seen from behind, so they go round the wrong way. 60 by 60. */
export function paintHandsBehind(look: string) {
  const [hour, minute] = look.split('/').map(Number) as [number, number]
  const middle = DIAL.size / 2 - 1
  return picture(DIAL.size, DIAL.size, (brush) => {
    for (const [turned, reach, thick] of [[(hour % 12 + minute / 60) / 12, 13, 3], [minute / 60, 20, 2]] as const) {
      const angle = -turned * Math.PI * 2
      line(brush, 'rgba(47, 40, 72, 0.7)', middle, middle, middle + Math.round(Math.sin(angle) * reach), middle - Math.round(Math.cos(angle) * reach), thick)
    }
  })
}

/** From the bell down to the works. What it does below that is a sprite. */
function rope(brush: Brush) {
  for (const [from, to] of [[14, 96], [FLOOR.bell + 13, FLOOR.works - 32]] as const) {
    box(brush, PLUM, 153, from, 3, to - from)
    for (let y = from; y < to; y += 3)
      box(brush, y % 2 === 0 ? '#D9B47C' : '#F0D9A8', 154, y, 1, 3)
  }
  outlined(brush, '#6E4530', 149, 92, 11, 6)
}

/** The stone ones, worn in the middle by the same pair of boots. */
function stairs(brush: Brush, x: number, from: number, to: number) {
  shade(brush, x + 32, to + 6, 5, from - to - 6, 0.24)
  steps(brush, x, to - 1, 32, from - to + 2)
  for (const side of [x - 3, x + 31]) {
    outlined(brush, '#33456E', side, to - 14, 4, from - to + 10)
    box(brush, '#6F8FCB', side + 1, to - 13, 1, from - to + 8)
    outlined(brush, '#E9B13F', side - 1, to - 18, 6, 6)
    outlined(brush, '#E9B13F', side - 1, from - 8, 6, 6)
  }
}

/** Out through the wall to the lane. */
function doorOut(brush: Brush) {
  const top = FLOOR.hall - 60
  outlined(brush, '#C6BAAD', -1, top - 5, 18, 8)
  box(brush, '#A9D6E8', 0, top + 3, 16, 30)
  box(brush, '#B7A996', 0, top + 26, 16, 12)
  box(brush, TIMBER.main, 0, FLOOR.hall - 32, 16, 18)
  box(brush, TIMBER.light, 0, FLOOR.hall - 15, 16, 2)
  shade(brush, 0, top + 3, 16, 5, 0.4)
  shade(brush, 11, top + 3, 5, 30, 0.26)
  box(brush, PLUM, 0, top + 3, 1, 45)
  outlined(brush, '#33456E', 16, top - 4, 7, 33)
  box(brush, '#6F8FCB', 17, top - 3, 1, 31)
  box(brush, '#FFE08A', 20, top + 13, 2, 3)
  mat(brush, 26, FLOOR.hall - 27, { tone: 'navy', wide: 22 })
}

/** The bell, 60 by 78, on a yoke. Its clapper leans on one side, or hangs in the middle on a collar and hums. */
export function paintBell(isMended: boolean) {
  return picture(60, 80, (brush) => {
    outlined(brush, TIMBER.deep, 14, 0, 32, 11)
    box(brush, TIMBER.main, 15, 1, 30, 3)
    for (const strap of [20, 36])
      outlined(brush, '#6B748A', strap, 0, 4, 16)
    // The clapper comes down out of it, so it goes in first.
    const [end, foot] = isMended ? [30, 72] : [45, 68]
    line(brush, PLUM, 30, 30, end, foot, 5)
    line(brush, '#98A1B3', 30, 30, end, foot, 2)
    roundThing(brush, '#6B748A', end - 6, foot - 5, 13, 13)
    box(brush, '#C9CED8', end - 3, foot - 3, 3, 3)
    for (let row = 0; row < 48; row++) {
      const flare = row < 6 ? 9 + row * 1.6 : row < 32 ? 18 + (row - 6) * 0.14 : 21.6 + (row - 32) ** 1.5 / 9
      const half = Math.round(flare)
      box(brush, PLUM, 30 - half - 1, 13 + row, half * 2 + 2, 1)
      box(brush, '#D79A3E', 30 - half, 13 + row, half * 2, 1)
      box(brush, '#F2C870', 30 - Math.round(half * 0.72), 13 + row, Math.round(half * 0.36), 1)
      box(brush, '#A8702A', 30 + Math.round(half * 0.4), 13 + row, Math.round(half * 0.6), 1)
    }
    for (const [y, half] of [[24, 20], [27, 20], [50, 27]] as const)
      box(brush, 'rgba(94, 58, 20, 0.6)', 30 - half, y, half * 2, 1)
    outlined(brush, '#F2C870', 0, 59, 60, 4)
    if (isMended) {
      outlined(brush, '#4B6BE0', 23, 60, 15, 6)
      box(brush, '#8FA3F6', 24, 61, 13, 1)
    }
    else {
      // Where it has been leaning.
      box(brush, '#8A5A3C', 47, 57, 6, 2)
    }
  })
}

/** Two pigeons on a beam, 36 by 26. They take turns to agree. */
export function paintPigeons(nod: string) {
  return picture(38, 26, (brush) => {
    outlined(brush, TIMBER.main, 0, 18, 38, 7)
    box(brush, TIMBER.light, 1, 19, 36, 1)
    for (const [bird, x] of [4, 21].entries()) {
      const down = nod === String(bird) ? 2 : 0
      roundThing(brush, '#8E99C0', x, 8, 14, 11)
      box(brush, '#A9B4D6', x + 3, 10, 6, 2)
      box(brush, '#5A5F8C', x + 7, 13, 5, 2)
      roundThing(brush, '#6E76A8', x + (bird === 0 ? 7 : -1), 2 + down, 8, 8)
      box(brush, '#48BDAA', x + (bird === 0 ? 8 : 1), 8 + down, 5, 1)
      box(brush, PLUM, x + (bird === 0 ? 11 : 2), 5 + down, 1, 1)
      box(brush, YELLOW, x + (bird === 0 ? 15 : -2), 6 + down, 2, 1)
      for (const leg of [x + 5, x + 9])
        box(brush, CORAL, leg, 18, 1, 1)
    }
  })
}

/** Slats, 32 by 72, and the railway through them. `passing` is what is going by just now. */
export function paintLouvres(passing: string) {
  return picture(32, 74, (brush) => {
    roundThing(brush, '#8C8070', 0, 0, 32, 28)
    outlined(brush, '#8C8070', 0, 13, 32, 61)
    oval(brush, PLUM, 3, 3, 26, 24)
    box(brush, PLUM, 3, 14, 26, 56)
    const [first, second] = passing === '0' ? ['#C6413B', '#FFE9A8'] : passing === '1' ? ['#FFE9A8', '#C6413B'] : ['#BFE4F2', '#BFE4F2']
    for (let slat = 0; slat < 8; slat++) {
      const y = 8 + slat * 8
      const inset = slat === 0 ? 4 : 0
      box(brush, first, 4 + inset, y, 12 - inset, 4)
      box(brush, second, 16, y, 12 - inset, 4)
      box(brush, '#A9805C', 4 + inset, y + 4, 24 - inset * 2, 3)
      box(brush, '#C99A5B', 4 + inset, y + 4, 24 - inset * 2, 1)
    }
  })
}

/** The window by the stairs, 30 by 48. It buzzes against a folded newspaper, or it does not. */
export function paintTowerWindow(look: string) {
  const isMended = look === 'mended'
  const along = look === 'right' ? 1 : 0
  return picture(30, 48, (brush) => {
    outlined(brush, '#EFE7DB', 1, 0, 28, 42)
    box(brush, '#3A3458', 4, 3, 22, 36)
    outlined(brush, '#48BDAA', 5 + along, 4, 19, 34)
    box(brush, '#A9D6E8', 8 + along, 7, 13, 28)
    box(brush, '#6DBB5C', 8 + along, 26, 13, 9)
    box(brush, '#C9CED8', 8 + along, 28, 13, 1)
    box(brush, '#FFFFFF', 10 + along, 9, 2, 8)
    box(brush, '#48BDAA', 14 + along, 5, 2, 32)
    outlined(brush, '#EFE7DB', 0, 40, 30, 7)
    if (isMended) {
      for (const [x, y] of [[4, 3], [20, 3], [4, 33], [20, 33]] as const) {
        outlined(brush, YELLOW, x, y, 6, 6)
        box(brush, '#FFE09A', x + 1, y + 1, 4, 1)
      }
      return
    }
    // Seven across is still blank.
    outlined(brush, CREAM, 18, 18, 10, 14)
    for (let row = 0; row < 5; row++) {
      for (let square = 0; square < 4; square++)
        box(brush, (row * 3 + square) % 3 === 0 ? PLUM : '#D8C9AC', 19 + square * 2, 20 + row * 2, 1, 1)
    }
  })
}

/** Every wheel polished, in a frame you could stand in, 52 by 52. `turn` is 0 to 3. */
export function paintWorks(turn: number) {
  return picture(56, 52, (brush) => {
    shade(brush, 0, 48, 54, 4)
    for (const post of [2, 47])
      outlined(brush, '#2F8A57', post, 6, 6, 44)
    outlined(brush, '#2F8A57', 0, 42, 55, 7)
    outlined(brush, '#2F8A57', 0, 6, 55, 5)
    box(brush, '#48B06E', 1, 7, 53, 1)
    wheel(brush, 17, 28, 13, 12, turn)
    wheel(brush, 36, 21, 8, 8, -turn)
    wheel(brush, 40, 36, 6, 6, turn)
    // The winding handle, out at the front.
    line(brush, PLUM, 17, 28, 9, 38, 3)
    line(brush, '#C9CED8', 17, 28, 9, 38)
    outlined(brush, CORAL, 5, 36, 6, 6)
    box(brush, '#E9B13F', 25, 0, 5, 7)
    outlined(brush, '#E9B13F', 22, 1, 11, 4)
  })
}

function wheel(brush: Brush, x: number, y: number, reach: number, teeth: number, turn: number) {
  for (let tooth = 0; tooth < teeth; tooth++) {
    const angle = (tooth + turn / 4) / teeth * Math.PI * 2
    box(brush, PLUM, Math.round(x + Math.cos(angle) * reach) - 1, Math.round(y + Math.sin(angle) * reach) - 1, 4, 4)
    box(brush, '#C1902E', Math.round(x + Math.cos(angle) * reach), Math.round(y + Math.sin(angle) * reach), 2, 2)
  }
  roundThing(brush, '#E9B13F', x - reach + 1, y - reach + 1, reach * 2 - 1, reach * 2 - 1)
  oval(brush, STONE.dark, x - reach + 4, y - reach + 4, reach * 2 - 7, reach * 2 - 7)
  for (let spoke = 0; spoke < 4; spoke++) {
    const angle = (spoke / 4 + turn / 4 / teeth) * Math.PI * 2
    line(brush, '#E9B13F', x, y, Math.round(x + Math.cos(angle) * (reach - 2)), Math.round(y + Math.sin(angle) * (reach - 2)), 2)
  }
  box(brush, PLUM, x - 1, y - 1, 3, 3)
}

/** The little table with the drawer in it, 24 by 32: three bits under a handkerchief, or an ear trumpet. */
export function paintTrumpetTable(isMended: boolean) {
  return picture(24, 38, (brush) => {
    shade(brush, 1, 34, 20, 4)
    for (const leg of [2, 17])
      outlined(brush, '#8A5A3C', leg, 23, 4, 13)
    outlined(brush, '#A2683A', 0, 14, 23, 4)
    outlined(brush, '#A2683A', 1, 17, 21, 8)
    box(brush, '#FFE08A', 10, 20, 3, 2)
    if (isMended) {
      // Standing on its bell, with the small end up where you want it.
      line(brush, PLUM, 5, 2, 12, 7, 5)
      line(brush, CORAL, 5, 2, 12, 7, 2)
      for (let row = 0; row < 8; row++) {
        const half = 2 + Math.round(row * row / 9)
        box(brush, PLUM, 12 - half, 6 + row, half * 2 + 2, 1)
        box(brush, CORAL, 13 - half, 6 + row, half * 2, 1)
        box(brush, '#F78E7C', 13 - half, 6 + row, 2, 1)
      }
      box(brush, PLUM, 5, 14, 16, 1)
      return
    }
    // The drawer is open, and it has been tucked in.
    outlined(brush, '#C99A5B', 0, 19, 23, 9)
    box(brush, '#5B3426', 2, 20, 19, 4)
    for (const [x, colour] of [[3, '#E9B13F'], [8, '#C1902E'], [16, '#E9B13F']] as const)
      outlined(brush, colour, x, 17, 5, 5)
    outlined(brush, CREAM, 5, 16, 13, 6)
    for (const x of [7, 10, 13, 16])
      box(brush, '#8FA3E8', x, 17, 1, 4)
  })
}

/** One tick for every morning, 24 by 32, and all the other years under it. */
export function paintCalendar() {
  return picture(26, 32, (brush) => {
    outlined(brush, '#8A5A3C', 11, 0, 3, 3)
    for (const deep of [4, 2, 0])
      outlined(brush, deep === 0 ? CREAM : '#E2D2B4', deep, 2 + deep, 22, 26)
    box(brush, CORAL, 1, 3, 20, 6)
    for (let day = 0; day < 20; day++) {
      const [x, y] = [3 + day % 5 * 4, 12 + Math.floor(day / 5) * 4]
      box(brush, '#4B6BE0', x, y + 1, 1, 1)
      box(brush, '#4B6BE0', x + 1, y, 1, 1)
    }
  })
}

/** The rope where it comes through the ceiling, 24 by 70. Off its guide it saws at the boards, and there is a heap to show for it. */
export function paintBellRope(look: string) {
  const isMended = look.startsWith('mended')
  const up = look.endsWith('1') ? 2 : 0
  return picture(24, 72, (brush) => {
    const x = isMended ? 11 : 15
    outlined(brush, '#3E2A3A', 5, 0, isMended ? 14 : 18, 4)
    if (!isMended) {
      box(brush, '#F0C091', 17, 0, 6, 3)
      for (const [far, tall] of [[5, 5], [3, 3], [1, 2]] as const)
        oval(brush, '#E8C98A', 9 + (5 - far) - 4, 72 - tall - 2, far * 2 + 6, tall + 2)
      for (const [speckX, y] of [[18, 14 + up * 3], [12, 34 + up * 2], [19, 50]] as const)
        box(brush, '#F0D9A8', speckX, y, 1, 1)
    }
    box(brush, PLUM, x - 1, 0, 3, 56)
    for (let y = 0; y < 56; y++)
      box(brush, (y + up) % 4 < 2 ? '#D9B47C' : '#F0D9A8', x, y, 1, 1)
    // The end of it is red and white, for getting hold of.
    outlined(brush, CORAL, x - 2, 44 - up, 5, 14)
    for (const stripe of [47, 51, 55])
      box(brush, CREAM, x - 1, stripe - up, 3, 2)
    if (isMended) {
      outlined(brush, '#FFF3DC', 5, 2, 14, 8)
      box(brush, '#FFFFFF', 6, 3, 12, 2)
      box(brush, '#D8C9AC', 6, 7, 12, 2)
      box(brush, PLUM, x - 1, 0, 3, 3)
    }
  })
}

/** Two stones on two chains, 26 by 84. They start the day at the top. `down` is how far they have come, from 0 to 1. */
export function paintWeights(down: number) {
  return picture(26, 72, (brush) => {
    for (const [x, late] of [[2, 0], [14, 6]] as const) {
      const y = Math.round(4 + down * 40) + late - 6
      for (let link = 0; link < y + 4; link += 4)
        outlined(brush, '#98A1B3', x + 3, link, 4, 5)
      outlined(brush, '#6B748A', x + 2, y + 2, 6, 5)
      roundThing(brush, '#A9A0B0', x - 1, y + 6, 12, 20)
      box(brush, '#CAC1CC', x + 1, y + 9, 3, 10)
    }
  })
}

/** Cyril’s, 20 by 14: one leaning on the other, or both standing up straight. */
export function paintBoots(areBothIn: boolean) {
  return picture(22, 16, (brush) => {
    shade(brush, 0, 13, 21, 3)
    for (const [x, lean] of [[1, 0], [11, areBothIn ? 0 : 2]] as const) {
      outlined(brush, '#6E4530', x + lean, 1, 6, 9)
      outlined(brush, '#6E4530', x, 8, 10, 6)
      box(brush, '#8A5A3C', x + 1 + lean, 2, 1, 8)
      box(brush, CORAL, x + 2 + lean, 4, 3, 1)
      box(brush, PLUM, x, 13, 10, 1)
    }
  })
}

/** His dad, with a hand to his ear, 22 by 26. */
export function paintPhotograph() {
  return picture(22, 26, (brush) => {
    outlined(brush, '#E9B13F', 0, 0, 22, 26)
    box(brush, '#C1902E', 1, 24, 20, 1)
    outlined(brush, '#E8DCC2', 3, 3, 16, 20)
    box(brush, '#C7B797', 4, 15, 14, 7)
    roundThing(brush, '#8A7458', 13, 5, 6, 6)
    outlined(brush, '#6E5A42', 6, 13, 8, 9)
    roundThing(brush, '#D9C7A4', 6, 6, 8, 8)
    box(brush, '#6E5A42', 6, 6, 8, 2)
    box(brush, PLUM, 9, 9, 1, 1)
    box(brush, PLUM, 11, 9, 1, 1)
    outlined(brush, '#D9C7A4', 4, 9, 4, 4)
  })
}
