import type { Brush } from '../paint'
import { areStarsOut } from '../kit/months'
import { oval, roundThing } from '../kit/shapes'
import { box, picture, PLUM, scatter } from '../paint'
import { PANES, TOWER, TOWER_PICTURE, WINDOWS } from './layout'
import { theMonthOutside } from './months'

/** Everything the lighthouse can see: a lot of sky, and a lot of sea. It shows at both sides of the tower, and through its windows. */

export type Time = 'day' | 'gold' | 'dusk' | 'night'

const { x: LEFT, width: WIDE, height: TALL } = TOWER_PICTURE
const HORIZON = 478

const SKIES: Record<Time, readonly string[]> = {
  day: ['#79BFE8', '#86C8EC', '#94D0EF', '#A3D8F2', '#B4E0F4', '#C6E9F6', '#D9F1F8'],
  gold: ['#9E9FC4', '#B7A5BC', '#D0ABB0', '#E6B4A2', '#F5C197', '#FFD193', '#FFE1A0'],
  dusk: ['#5F5AA4', '#7565AC', '#8F70B0', '#AC7DB0', '#CC8CAB', '#E9A0A2', '#FBBB9C'],
  night: ['#1F2370', '#232878', '#282E82', '#2D348C', '#333B97', '#3A44A2', '#434EAE'],
}
const SEAS: Record<Time, readonly [top: string, main: string, deep: string, glint: string]> = {
  day: ['#6DB7D2', '#4FA3C6', '#3E93BB', '#BFE4EE'],
  gold: ['#C99A94', '#94849C', '#6F7598', '#FFE1A0'],
  dusk: ['#8C6C9E', '#66589A', '#4F4A8E', '#F0B0A8'],
  night: ['#2C3690', '#222B7C', '#1B2268', '#5D69C4'],
}

/** The whole of the outside, with a hole in it the shape of the tower, and the windows let back in. A sprite that shines: it is never in the tower’s own dark. */
export function paintOutside(time: Time) {
  return picture(WIDE, TALL, (brush) => {
    brush.translate(-LEFT, 0)
    brush.save()
    brush.beginPath()
    brush.rect(LEFT, 0, TOWER.left - LEFT, TALL)
    brush.rect(TOWER.right, 0, LEFT + WIDE - TOWER.right, TALL)
    for (const { x, y } of WINDOWS)
      brush.rect(x, y, PANES.wide, PANES.tall)
    brush.clip()
    sky(brush, time)
    sea(brush, time)
    if (time !== 'night')
      gulls(brush)
    shore(brush, time)
    theMonthOutside(brush, time)
    brush.restore()
    for (const { x, y } of WINDOWS)
      bars(brush, x, y)
  })
}

function sky(brush: Brush, time: Time) {
  const bands = SKIES[time]
  const deep = HORIZON / bands.length
  bands.forEach((colour, band) => {
    const top = Math.round(band * deep)
    box(brush, colour, LEFT, top, WIDE, Math.ceil(deep) + 1)
    for (let x = LEFT; x < LEFT + WIDE; x += 4) {
      if (band > 0 && scatter(x, band, 701) < 0.5)
        box(brush, colour, x, top - 3, 4, 3)
    }
  })
  if (time === 'night' && areStarsOut()) {
    stars(brush)
    moon(brush, 336, 76)
    return
  }
  const cloud = { day: '#F4FBFE', gold: '#FFE9CC', dusk: '#F4B9B4', night: '#3B4498' }[time]
  for (const [x, y, wide] of [[-44, 96, 34], [326, 150, 36], [176, 212, 34], [-30, 300, 26], [338, 330, 40], [108, 306, 30], [-52, 410, 40], [322, 430, 30]] as const) {
    oval(brush, cloud, x, y, wide, 8)
    oval(brush, cloud, x + 6, y - 4, wide * 0.5, 9)
  }
}

function stars(brush: Brush) {
  for (let star = 0; star < 330; star++) {
    const x = LEFT + Math.floor(scatter(star, 1, 703) * WIDE)
    const y = Math.floor(scatter(star, 2, 703) * (HORIZON - 30))
    const roll = scatter(star, 3, 703)
    box(brush, roll < 0.5 ? '#FFFFFF' : roll < 0.7 ? '#FFE9B8' : '#9BA3E4', x, y, roll < 0.14 ? 2 : 1, roll < 0.14 ? 2 : 1)
  }
}

function moon(brush: Brush, x: number, y: number) {
  oval(brush, '#3A439E', x - 6, y - 6, 32, 32)
  oval(brush, '#FFF6D2', x, y, 20, 20)
  for (const [across, down, size] of [[4, 5, 4], [11, 10, 5], [7, 14, 3]] as const)
    oval(brush, '#E8DDB4', x + across, y + down, size, size)
}

function sea(brush: Brush, time: Time) {
  const [top, main, deep, glint] = SEAS[time]
  box(brush, main, LEFT, HORIZON, WIDE, TALL - HORIZON)
  box(brush, top, LEFT, HORIZON, WIDE, 14)
  box(brush, deep, LEFT, HORIZON + 70, WIDE, TALL - HORIZON - 70)
  for (let wave = 0; wave < 150; wave++) {
    const y = HORIZON + 2 + Math.floor(scatter(wave, 2, 705) * (TALL - HORIZON))
    box(brush, glint, LEFT + Math.floor(scatter(wave, 1, 705) * WIDE), y, 2 + Math.floor((y - HORIZON) / 24), 1)
  }
  if (time !== 'night')
    return
  // The moon has laid a path, as it does.
  for (let step = 0; step < 34; step++)
    box(brush, step % 3 === 0 ? '#FFF6D2' : '#C9C39C', 340 + Math.floor((scatter(step, 1, 707) - 0.5) * (8 + step * 0.6)), HORIZON + 2 + step * 4, 5 + Math.floor(scatter(step, 2, 707) * 8), 1)
}

function gulls(brush: Brush) {
  for (const [x, y] of [[-34, 210], [-22, 222], [346, 268], [334, 60], [-38, 40]] as const) {
    for (const [across, down] of [[0, 0], [1, 1], [2, 2], [3, 1], [4, 0], [-1, 0], [5, 0]] as const)
      box(brush, '#FFFFFF', x + across, y + down, 1, 1)
  }
}

/** The harbour wall comes in at the left, with the village behind it. At the right there is a rock, and then Denmark. */
function shore(brush: Brush, time: Time) {
  const isDark = time === 'night'
  const land = { day: '#7EBB86', gold: '#8C8468', dusk: '#6A5684', night: '#1E2458' }[time]
  for (let x = LEFT; x < 0; x += 2) {
    const tall = Math.round(16 - (x - LEFT) * 0.22 + scatter(x, 1, 709) * 2)
    box(brush, land, x, HORIZON - tall, 2, tall)
  }
  for (let house = 0; house < 7; house++) {
    const x = LEFT + 2 + house * 6
    box(brush, isDark ? '#2C3470' : '#EFE0C8', x, HORIZON - 8, 5, 8)
    box(brush, isDark ? '#3A447F' : '#C4684F', x - 1, HORIZON - 10, 7, 3)
    if (isDark || time === 'dusk')
      box(brush, '#FFE08A', x + 1 + house % 2 * 2, HORIZON - 5, 1, 2)
  }
  const stone = { day: ['#C9C3D3', '#A9A3B8', '#8B849E'], gold: ['#C8AE9E', '#A08E92', '#7F7284'], dusk: ['#8F7FA4', '#74688F', '#5B5178'], night: ['#4A5190', '#363C78', '#282D60'] }[time] as [string, string, string]
  box(brush, stone[1], LEFT, 608, 52, 48)
  box(brush, stone[0], LEFT, 604, 52, 6)
  for (let row = 0; row < 5; row++) {
    box(brush, stone[2], LEFT, 618 + row * 9, 52, 1)
    for (let seam = row % 2 * 9; seam < 50; seam += 18)
      box(brush, stone[2], LEFT + seam, 610 + row * 9, 1, 9)
  }
  rock(brush, stone)
}

function rock(brush: Brush, [light, main, dark]: [string, string, string]) {
  for (const [x, y, wide] of [[318, 612, 34], [330, 626, 34], [312, 634, 48]] as const) {
    oval(brush, PLUM, x, y, wide, 34)
    oval(brush, dark, x + 1, y + 1, wide - 2, 32)
    oval(brush, main, x + 1, y + 1, wide - 8, 22)
    oval(brush, light, x + 5, y + 2, wide * 0.4, 7)
  }
}

function bars(brush: Brush, x: number, y: number) {
  box(brush, '#4B3A52', x + 11, y, 2, PANES.tall)
  box(brush, '#4B3A52', x, y + 15, PANES.wide, 2)
  // Corners, because the wall is thick and somebody rounded it off.
  for (const [across, down] of [[0, 0], [PANES.wide - 2, 0]] as const)
    box(brush, '#4B3A52', x + across, y + down, 2, 2)
}

/** White water round the bottom of the rock, 60 by 12, three frames. */
export function paintFoam(frame: number) {
  return picture(60, 12, (brush) => {
    for (let x = 0; x < 60; x += 2) {
      const swell = Math.round(3 + Math.sin(x / 5 + frame * 2) * 2)
      box(brush, 'rgba(201, 230, 242, 0.75)', x, swell + 1, 2, 3)
      if (scatter(x, frame, 719) < 0.6)
        box(brush, '#FFFFFF', x, swell, 2, 2)
    }
  })
}

/** A ship a long way out, and it blinks: 9 by 6. */
export function paintShip(isBright: boolean) {
  return picture(11, 8, (brush) => {
    box(brush, '#161B4C', 0, 5, 11, 2)
    box(brush, '#161B4C', 3, 3, 4, 2)
    roundThing(brush, isBright ? '#FFE08A' : '#8F7A6A', 4, 0, 3, 3)
  })
}
