import type { Brush } from '../../paint'
import { box, courses, outlined, PLUM, scatter } from '../../paint'
import { boat, front, halo, pane, panes, post, postLit, string } from './bits'

/** The right half of the shore: the pier, the harbour, and the rock with the lighthouse on it. */

const QUAY = { x: 520, y: 322, wide: 180 }
const LAMPS = [536, 604, 672]
export const GREEN_BOAT = { x: 566, water: 352 }

export function paintHarbour(brush: Brush) {
  const { x, y, wide } = QUAY
  courses(brush, { x, y, width: wide, height: 18 }, { width: 12, height: 6 }, '#5A5470', ['#8A8298', '#7C748E', '#968EA4'], 451)
  box(brush, '#B8AFBF', x, y - 3, wide, 4)
  box(brush, PLUM, x, y + 18, wide, 1)
  front(brush, { x: 548, feet: y - 2, width: 38, tall: 22, wall: '#4C8FA4', roof: ['#5E4A6E', '#4A3A5A'] })
  pane(brush, 553, y - 16, 12, 8)
  box(brush, '#4A2E2A', 572, y - 14, 8, 12)
  // The crane, its arm out over the water.
  box(brush, PLUM, 641, y - 50, 8, 48)
  box(brush, '#C9973C', 642, y - 49, 6, 46)
  for (let rung = 0; rung < 8; rung++)
    box(brush, '#A87A2C', 642, y - 45 + rung * 6, 6, 1)
  outlined(brush, '#C9973C', 618, y - 53, 46, 6)
  box(brush, PLUM, 622, y - 47, 1, 26)
  outlined(brush, '#A9764C', 616, y - 22, 13, 11)
  outlined(brush, '#3E6FA0', 638, y - 40, 12, 10)
  for (const [at, up] of [[688, 0], [677, 0], [683, 9]] as const)
    outlined(brush, '#B5834C', at, y - 12 - up, 11, 10)
  for (const lamp of LAMPS)
    post(brush, lamp, y - 2, 22)
  boat(brush, GREEN_BOAT.x, GREEN_BOAT.water, ['#2E8C7C', '#206A62'])
}

export function paintHarbourLamps(brush: Brush) {
  for (const lamp of LAMPS)
    postLit(brush, lamp, QUAY.y - 2, 22)
  panes(brush, [[553, QUAY.y - 16, 12, 8]])
  for (const [at, long] of [[536, 30], [604, 38], [672, 34]] as const)
    onWater(brush, at, QUAY.y + 21, long, '#FFD98A')
}

/** A light lying on the water below it. */
export function onWater(brush: Brush, x: number, top: number, long: number, colour: string) {
  for (let row = 0; row * 3 < long; row++) {
    const wide = 4 + Math.round(scatter(row, x, 461) * 7)
    brush.globalAlpha = 0.62 - row * 3 / long * 0.42
    box(brush, colour, x - Math.floor(wide / 2) + Math.round((scatter(row, x, 462) - 0.5) * 5), top + row * 3, wide, 1)
  }
  brush.globalAlpha = 1
}

const PIER = { x: 402, y: 362, wide: 152 }
const WHEEL = { x: 478, y: 312, size: 36 }

/** Iron legs, boards, the arcade, and the big wheel. */
export function paintPier(brush: Brush) {
  const { x, y, wide } = PIER
  for (let leg = 0; leg < 7; leg++) {
    box(brush, PLUM, x + 6 + leg * 23, y + 5, 3, 32)
    for (let cross = 0; cross < 20; cross++)
      box(brush, '#5B4A66', x + 8 + leg * 23 + cross, y + 9 + (leg % 2 === 0 ? cross : 19 - cross), 1, 1)
  }
  outlined(brush, '#A9764C', x, y, wide, 7)
  for (let board = 0; board * 5 < wide - 4; board++)
    box(brush, '#8E5F3C', x + 3 + board * 5, y + 1, 1, 4)
  for (let rail = 0; rail * 8 < wide; rail++)
    box(brush, '#F1E6D2', x + 2 + rail * 8, y - 7, 1, 7)
  box(brush, '#F1E6D2', x, y - 8, wide, 1)
  front(brush, { x: 410, feet: y, width: 34, tall: 18, wall: '#E9C9B0', roof: ['#C8483C', '#9E372F'] }, 10)
  box(brush, '#48507E', 415, y - 12, 14, 9)
  outlined(brush, '#D9CDB8', 524, y - 17, 22, 18)
  for (let stripe = 0; stripe < 22; stripe++)
    box(brush, Math.floor(stripe / 4) % 2 === 0 ? '#2E8C7C' : '#FFF8EA', 524 + stripe, y - 22, 1, 6)
  wheel(brush)
}

function wheel(brush: Brush) {
  const { x, y, size } = WHEEL
  for (let down = 0; down < PIER.y - y; down++) {
    box(brush, PLUM, x - 1 - Math.round(down * 0.4), y + down, 3, 1)
    box(brush, PLUM, x + Math.round(down * 0.4), y + down, 3, 1)
  }
  for (let turn = 0; turn < 240; turn++) {
    const angle = turn / 240 * Math.PI * 2
    box(brush, PLUM, Math.round(x + Math.cos(angle) * size), Math.round(y + Math.sin(angle) * size), 2, 2)
    box(brush, '#C8483C', Math.round(x + Math.cos(angle) * (size - 5)), Math.round(y + Math.sin(angle) * (size - 5)), 1, 1)
  }
  cars((left, top, car) => {
    for (let step = 0; step < size; step++)
      box(brush, '#7A6A86', Math.round(x + (left - x) * step / size), Math.round(y + (top - y) * step / size), 1, 1)
    outlined(brush, ['#F2B53A', '#1FA39A', '#E8604E', '#8FA8E0'][car % 4]!, left - 4, top, 9, 7)
  })
  outlined(brush, '#F2B53A', x - 3, y - 3, 7, 7)
}

function cars(each: (x: number, y: number, car: number) => void) {
  for (let car = 0; car < 8; car++) {
    const angle = car / 8 * Math.PI * 2 + 0.2
    each(Math.round(WHEEL.x + Math.cos(angle) * WHEEL.size), Math.round(WHEEL.y + Math.sin(angle) * WHEEL.size), car)
  }
}

export function paintPierLamps(brush: Brush) {
  halo(brush, WHEEL.x, WHEEL.y, WHEEL.size + 8, 0.05)
  for (let bulb = 0; bulb < 32; bulb++) {
    const angle = bulb / 32 * Math.PI * 2
    box(brush, bulb % 2 === 0 ? '#FFE9A8' : '#F08A74', Math.round(WHEEL.x + Math.cos(angle) * WHEEL.size), Math.round(WHEEL.y + Math.sin(angle) * WHEEL.size), 2, 2)
  }
  panes(brush, [[415, PIER.y - 12, 14, 9]], '#F6A6B8')
  string(brush, [404, PIER.y - 14], [552, PIER.y - 14], 5, true)
  onWater(brush, 430, PIER.y + 14, 34, '#F6A6B8')
  onWater(brush, 478, PIER.y + 14, 40, '#FFD98A')
  onWater(brush, 528, PIER.y + 14, 30, '#FFD98A')
}

const ROCK = { left: 690, middle: 752, top: 262 }
const TOWER = { feet: 268, top: 166 }

/** The top of the rock, step by step along. */
const rockTop = (x: number) => ROCK.top + 4 + Math.round(52 * Math.max(0, 1 - Math.sin(Math.min(1, Math.max(0, (x - ROCK.left) / 42)) * Math.PI / 2))) + Math.round(scatter(Math.floor(x / 5), 1, 471) * 4) + (x > 800 ? Math.round((x - 800) * 0.6) : 0)

export function paintHeadland(brush: Brush) {
  for (let x = ROCK.left; x < 860; x++) {
    const top = rockTop(x)
    const foot = 330 + Math.round(5 * Math.sin(x / 13))
    box(brush, '#7E7690', x, top, 1, foot - top)
    box(brush, '#8CCB7A', x, top, 1, 3)
    box(brush, '#5A5470', x, foot - 14, 1, 14)
    box(brush, PLUM, x, foot, 1, 1)
    if (scatter(x, 2, 471) < 0.3)
      box(brush, '#9C93AC', x, top + 8 + Math.floor(scatter(x, 3, 471) * 30), 3, 2)
  }
  tower(brush)
}

/** Red and white, wider towards the foot. */
function tower(brush: Brush) {
  const { middle } = ROCK
  for (let y = TOWER.top; y < TOWER.feet; y++) {
    const along = y - TOWER.top
    const half = 11 + Math.floor(along / 11)
    const isRed = Math.floor(along / 21) % 2 === 0
    box(brush, PLUM, middle - half - 1, y, half * 2 + 2, 1)
    box(brush, isRed ? '#D8503F' : '#F4EEE4', middle - half, y, half * 2, 1)
    box(brush, isRed ? '#A93A34' : '#CFC6D4', middle + Math.round(half * 0.35), y, half - Math.round(half * 0.35), 1)
  }
  for (const y of [198, 232])
    outlined(brush, '#48507E', middle - 3, y, 6, 8)
  outlined(brush, '#5B3228', middle - 5, TOWER.feet - 15, 10, 16)
  // The walkway, the lamp room and its hat.
  outlined(brush, '#4A4360', middle - 18, TOWER.top - 4, 36, 5)
  for (let bar = 0; bar < 9; bar++)
    box(brush, PLUM, middle - 17 + bar * 4, TOWER.top - 11, 1, 7)
  box(brush, PLUM, middle - 18, TOWER.top - 12, 36, 1)
  outlined(brush, '#6D86A8', middle - 10, TOWER.top - 23, 20, 20)
  for (let row = 0; row < 9; row++)
    box(brush, row < 7 ? '#4A4360' : PLUM, middle - 5 - row, TOWER.top - 32 + row, 10 + row * 2, 1)
  box(brush, PLUM, middle - 2, TOWER.top - 37, 4, 6)
}
