import type { Brush } from '../paint'
import { paintCat } from '../bits'
import { asItIs, dressNow, snowNow, wildFlowersNow } from '../kit/months'
import { snowAlong } from '../kit/snow'
import { box, outlined, picture, PLUM, scatter, shade } from '../paint'
import { paintPlayer } from '../people'
import { cloud, sea, sky, sun, sunOnWater } from './sky'

/** The title page: you, your box and the cat, looking down at the village as the sun goes. */

const DUSK = ['#33306B', '#453A7C', '#5F478A', '#824F8E', '#AC5C8A', '#D66E7C', '#F28B6C', '#FBB071', '#FFD08A']
const WATER = { water: '#3FA3C4', streak: '#6FC3DA', shine: '#D8F3F8' }
const FAR = { grass: '#4F8F5A', rim: '#6FB866' }
const NEAR = { grass: '#79C267', rim: '#A5DE8C', dark: '#68B358', light: '#93D47F' }
const ROCK = { face: '#4C4A78', foot: '#3A3862' }
const TOWER = { red: '#8E4A6A', white: '#C9C2DC', iron: '#2A2550', glass: '#4A447A', lit: '#FFF3C4' }

interface House { x: number, down: number, width: number, wall: string, roof: [string, string], isIn: boolean }
/** Left to right, and how far below the first each one stands. */
const HOUSES: House[] = [
  { x: 0, down: 4, width: 28, wall: '#B45F4B', roof: ['#4C5C96', '#3B4A80'], isIn: true },
  { x: 34, down: -1, width: 24, wall: '#D9C9A8', roof: ['#6B4030', '#553024'], isIn: false },
  { x: 64, down: 6, width: 26, wall: '#9FB5C4', roof: ['#AB5236', '#8C4029'], isIn: true },
  { x: 96, down: 10, width: 24, wall: '#C8B697', roof: ['#2E8C7C', '#206A62'], isIn: false },
]
/** Sideways, how far across the buttons come. */
const BUTTONS = 166
/** The top of the village’s hill, above the field you are standing in. */
const HILL = 26

const between = (least: number, value: number, most: number) => Math.max(least, Math.min(most, Math.round(value)))

/** Sideways the words are on the left, so everybody stands to the right of them. */
export function paintTitle(width: number, height: number, { isLit }: { /** The lighthouse turns again. */ isLit: boolean }): HTMLCanvasElement {
  const isWide = width > height
  const near = between(46, height * 0.21, 88)
  const middle = between(58, height * 0.195, 82)
  const ground = height - near
  const horizon = ground - middle
  const sunAt = Math.round(width * (isWide ? 0.6 : 0.5))
  const you = Math.round(width * (isWide ? 0.6 : 0.48))
  const houses = isWide ? Math.max(BUTTONS, Math.round(width * 0.44)) : Math.max(4, Math.round(width * 0.05))

  return picture(width, height, (brush) => {
    sky(brush, DUSK, width, horizon - Math.round(horizon * 0.035))
    box(brush, '#FFE4AE', 0, horizon - Math.round(horizon * 0.035), width, Math.round(horizon * 0.035) + 1)
    stars(brush, width, horizon * 0.36)
    for (const [x, y, long] of [[0.5, 0.65, 74], [0.05, 0.71, 60], [0.22, 0.82, 50], [0.68, 0.86, 56]] as const)
      cloud(brush, Math.round(width * x), Math.round(horizon * y), long)
    sun(brush, sunAt, horizon, 18, '#FFF3C4')
    sea(brush, width, horizon, middle + 12, WATER)
    sunOnWater(brush, sunAt, horizon, middle, '#FFE4AE')
    headland(brush, width, horizon, isWide ? 96 : 60, isLit ? isWide ? 0.05 : 0.6 : null)
    hill(brush, width, ground - HILL, near, FAR, x => 5 * Math.sin((x - houses - 10) / 34))
    for (const house of HOUSES)
      paintHouse(brush, houses + house.x, ground - HILL + 14 + house.down, { ...house, isIn: house.isIn || isLit })
    hill(brush, width, ground + 4, near, NEAR, x => 7 * Math.cos((x - houses - 20) / 42))
    meadow(brush, width, ground + 14, height, you)
    company(brush, you, ground + Math.round(near * (isWide ? 0.78 : 0.56)))
  })
}

function stars(brush: Brush, width: number, down: number) {
  for (let cell = 0; cell * 13 < width; cell++) {
    for (let row = 0; row * 15 < down; row++) {
      if (scatter(cell, row, 321) < 0.4)
        box(brush, '#FFF8EA', cell * 13 + Math.floor(scatter(cell, row, 322) * 12), row * 15 + Math.floor(scatter(cell, row, 323) * 14), 1, 1)
    }
  }
}

/** A field with a lighter edge along the top, that rises and falls. */
function hill(brush: Brush, width: number, top: number, deep: number, { grass, rim }: { grass: string, rim: string }, swell: (x: number) => number) {
  for (let x = 0; x < width; x += 2) {
    const y = top - Math.round(swell(x))
    box(brush, grass, x, y, 2, deep + 30)
    box(brush, rim, x, y, 2, 3)
  }
}

/** Out at this time of year, or none: they were painted in May. */
function flowersNow(): readonly [string, string, string] | null {
  if (dressNow().month === 'May')
    return ['#FFFFFF', '#FFDD85', '#E8604E']
  return snowNow() > 0 ? null : wildFlowersNow()
}

function meadow(brush: Brush, width: number, top: number, bottom: number, you: number) {
  for (let y = top; y < bottom; y += 5) {
    for (let x = 0; x < width; x += 11) {
      const roll = scatter(x, y, 331)
      if (roll < 0.62)
        box(brush, roll < 0.3 ? NEAR.dark : NEAR.light, x + Math.floor(scatter(x, y, 332) * 10), y + Math.floor(scatter(x, y, 333) * 5), roll < 0.2 ? 2 : 1, 1)
    }
  }
  const flowers = flowersNow()
  if (!flowers)
    return
  // Three flowers at a time, and none of them under anybody’s feet.
  for (let clump = 0; clump * 46 < width; clump++) {
    const x = clump * 46 + 10 + Math.floor(scatter(clump, 1, 334) * 22)
    const y = top + 14 + Math.floor(scatter(clump, 2, 334) * Math.max(1, bottom - top - 22))
    if (x > you - 46 && x < you + 40)
      continue
    box(brush, flowers[0], x, y, 2, 2)
    box(brush, flowers[1], x + 5, y + 3, 2, 2)
    box(brush, flowers[2], x + 9, y - 2, 2, 2)
  }
}

function paintHouse(brush: Brush, x: number, feet: number, { width, wall, roof: [tiles, dark], isIn }: House) {
  const top = feet - 17
  outlined(brush, wall, x, top - 1, width, 18)
  for (const along of [3, width - 8])
    box(brush, isIn ? '#FFDD85' : '#5D6A98', x + along, top + 4, 5, 5)
  box(brush, '#5B3228', x + Math.floor(width / 2) - 2, top + 9, 5, 7)
  // Wider towards the gutter, a pixel at a time.
  for (let row = 0; row < 13; row++) {
    const out = Math.floor(row / 2.6) - 2
    box(brush, PLUM, x - out, top - 13 + row, width + out * 2, 1)
    if (row > 0 && row < 12)
      box(brush, row % 4 === 3 ? dark : tiles, x - out + 1, top - 13 + row, width + out * 2 - 2, 1)
  }
  box(brush, dark, x - 1, top - 1, width + 2, 1)
  snowAlong(brush, x + 2, top - 12, width - 4, 6)
}

/** The rock on the right with the lighthouse on it, dark until you have finished. */
function headland(brush: Brush, width: number, horizon: number, wide: number, lean: number | null) {
  const left = width - wide
  const topAt = (x: number) => horizon + 10 - Math.round(28 * Math.sin(Math.min(1, (x - left) / (wide * 0.72)) * Math.PI / 2))
  for (let x = left; x < width; x++) {
    const foot = horizon + 13 + Math.round(9 * Math.min(1, (x - left) / 26))
    box(brush, ROCK.face, x, topAt(x), 1, foot - topAt(x))
    box(brush, ROCK.foot, x, Math.max(topAt(x), foot - 11), 1, foot - Math.max(topAt(x), foot - 11))
    if (scatter(x, 1, 341) < 0.55)
      box(brush, WATER.streak, x, foot, 1, 1)
  }
  const middle = width - Math.round(wide * 0.34)
  lighthouse(brush, middle, topAt(middle) + 3, lean, width)
}

/** `lean` is how steeply its light goes up, or null while it is dark. */
function lighthouse(brush: Brush, middle: number, feet: number, lean: number | null, width: number) {
  const top = feet - 40
  if (lean !== null)
    beams(brush, middle, top - 6, width, lean)
  for (let row = 0; row < 40; row++) {
    const half = 5 + Math.floor(row / 13)
    box(brush, PLUM, middle - half - 1, top + row, half * 2 + 2, 1)
    box(brush, Math.floor(row / 8) % 2 === 0 ? TOWER.red : TOWER.white, middle - half, top + row, half * 2, 1)
  }
  box(brush, PLUM, middle - 8, feet, 16, 1)
  box(brush, TOWER.iron, middle - 8, top - 3, 16, 3)
  box(brush, PLUM, middle - 6, top - 9, 12, 6)
  box(brush, lean === null ? TOWER.glass : TOWER.lit, middle - 5, top - 9, 10, 6)
  box(brush, TOWER.iron, middle - 7, top - 12, 14, 3)
  box(brush, TOWER.iron, middle - 2, top - 15, 4, 3)
}

/** Out to sea on one side, and over the hill on the other. Upright, `lean` takes it up into the sky, clear of the buttons. */
function beams(brush: Brush, middle: number, y: number, width: number, lean: number) {
  for (let away = 6; away < width; away += 2) {
    const half = 1 + Math.floor(away * 0.11)
    const strength = Math.max(0, 0.62 - away / 260)
    for (const [x, up] of [[middle - away, lean], [middle + away - 2, 0.05]] as const)
      box(brush, `rgba(255, 243, 196, ${strength})`, x, y - half - Math.floor(away * up), 2, half * 2)
  }
}

/** The box your printer came in, you from behind, and the cat. */
function company(brush: Brush, you: number, feet: number) {
  shade(brush, you - 31, feet - 1, 20, 3)
  outlined(brush, '#B5834C', you - 31, feet - 15, 18, 16)
  box(brush, '#E0B07C', you - 30, feet - 14, 16, 6)
  box(brush, '#96683A', you - 30, feet - 2, 16, 2)
  box(brush, '#F2D2A4', you - 30, feet - 14, 16, 1)
  box(brush, '#FBE9C8', you - 24, feet - 14, 4, 9)

  const { stand } = asItIs(paintPlayer).up
  shade(brush, you - 7, feet - 2, 14, 3)
  brush.drawImage(stand, you - Math.floor(stand.width / 2), feet - stand.height)

  const [cat] = paintCat()
  shade(brush, you + 20, feet - 2, 13, 3)
  if (cat)
    brush.drawImage(cat, you + 18, feet - cat.height)
}
