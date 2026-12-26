import type { Brush } from '../../paint'
import { onTheGlass } from '../../kit/glass'
import { areStarsOut, outThere } from '../../kit/months'
import { steps } from '../../kit/roads'
import { line, oval, roundThing } from '../../kit/shapes'
import { snowAlong } from '../../kit/snow'
import { mat } from '../../kit/ways'
import { box, outlined, picture, PLUM, scatter, shade } from '../../paint'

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

export const STONE = { main: '#CFC4B4', light: '#DDD3C4', dark: '#BDB1A0', gap: '#A89C8C' }
export const TIMBER = { light: '#DDA673', main: '#B87B50', dark: '#8A5A3C', deep: '#6E4530' }
const BRICK = { main: '#A9646C', light: '#C48189', dark: '#8F525D', gap: '#7E4353' }

/** May’s own, so that every other month can change them. */
const SKY = '#B7E3F6'
const GRASS = '#6DB85C'
const NIGHT = '#1F2150'
const ARCHES = [-140, 252]

export function paintClockTower() {
  return picture(WIDE, TALL, (brush) => {
    brush.translate(-LEFT, -TOP)
    outThere(() => outside(brush))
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

/** The railway, on a level with the bell, and what holds it up. It is out of doors, so it has the day’s weather on it. */
function outside(brush: Brush) {
  box(brush, SKY, LEFT, TOP, WIDE, 160)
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
    snowAlong(brush, from, 98, wide, 2)
    snowAlong(brush, from, 120, wide, 2)
  }
  // Half an arch at each side, and the grass a long way down.
  for (const x of ARCHES) {
    roundThing(brush, BRICK.gap, x, 160, 112, 112)
    roundThing(brush, SKY, x + 7, 167, 98, 98)
    outlined(brush, BRICK.gap, x, 214, 112, 200)
    box(brush, SKY, x + 7, 213, 98, 80)
    box(brush, GRASS, x + 7, 292, 98, 120)
    oval(brush, GRASS, x + 7, 280, 98, 30)
    shade(brush, x + 7, 167, 98, 5, 0.2)
  }
  shade(brush, -8, 104, 8, TALL, 0.24)
  shade(brush, 224, 104, 8, TALL, 0.24)
  onTheGlass(brush, { x: LEFT, y: TOP, width: WIDE, height: TALL }, false)
}

/** After dark, over all of that. */
export function paintOutsideLit(brush: Brush) {
  brush.translate(-LEFT, -TOP)
  for (const [from, to] of [[LEFT, -1], [225, LEFT + WIDE]] as const) {
    box(brush, NIGHT, from, TOP, to - from, 110)
    for (let star = 0; areStarsOut() && star < 16; star++)
      box(brush, '#C9CBF0', from + Math.floor(scatter(star, from, 443) * (to - from)), TOP + Math.floor(scatter(star, from, 445) * 100), 1, 1)
  }
  // As dark through the arches as it is over them, down to the hill, which is cut out of it again.
  for (const x of ARCHES) {
    oval(brush, NIGHT, x + 8, 168, 96, 96)
    box(brush, NIGHT, x + 7, 214, 98, 79)
    brush.globalCompositeOperation = 'destination-out'
    oval(brush, NIGHT, x + 7, 280, 98, 30)
    brush.globalCompositeOperation = 'source-over'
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
