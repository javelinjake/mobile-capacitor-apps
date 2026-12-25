import type { Brush } from '../paint'
import { oval, pick, sprinkle } from '../kit/shapes'
import { box, picture, scatter } from '../paint'
import { browAt, DOME, HILL_PICTURE, PINES, TREES } from './layout'

/** The sky behind the dome. There is more of it up here than anywhere else in the village, and at night it is full. */

/** As tall as it ever is before the hill comes up in front of it. */
export const SKY = { width: HILL_PICTURE.width, height: 140 }

type Time = 'day' | 'gold' | 'dusk' | 'night'

/** From the top down. The place's light goes over these, so night is painted much brighter than it looks. */
const BANDS: Record<Time, readonly string[]> = {
  day: ['#8CCBEF', '#99D3F2', '#A7DBF4', '#B7E3F6', '#C8EBF7', '#DAF2F7'],
  gold: ['#A9B8F2', '#C3BAEC', '#DDC0DE', '#F2CACB', '#FFDDBE', '#FFEFC4'],
  dusk: ['#8C8FE0', '#B29CE0', '#E0AFD8', '#FFC9C0', '#FFE0A8', '#FFF2A2'],
  night: ['#4A50AA', '#4E55B2', '#535ABA', '#5A62C2', '#636BCB', '#6E77D4'],
}

const deepest = (x: number) => browAt(x) - HILL_PICTURE.y

/** Everything above the top of the hill, and nothing below it. */
function aboveTheHill(brush: Brush, paint: () => void) {
  brush.save()
  brush.beginPath()
  for (let x = 0; x < SKY.width; x += 2)
    brush.rect(x, 0, 2, deepest(x + HILL_PICTURE.x) + 1)
  brush.clip()
  paint()
  brush.restore()
}

export function paintSky(time: Time) {
  return picture(SKY.width, SKY.height, brush => aboveTheHill(brush, () => {
    const bands = BANDS[time]
    const deep = SKY.height / bands.length
    bands.forEach((colour, band) => {
      const top = Math.round(band * deep)
      box(brush, colour, 0, top, SKY.width, Math.ceil(deep) + 1)
      // Each band has a ragged edge, four pixels at a time.
      for (let x = 0; x < SKY.width; x += 4) {
        if (band > 0 && scatter(x, band, 601) < 0.5)
          box(brush, colour, x, top - 2, 4, 2)
      }
    })
    if (time === 'night')
      milkyWay(brush)
    else
      clouds(brush, time)
  }))
}

/** Flat, long and a long way off. */
function clouds(brush: Brush, time: Time) {
  const [top, under] = time === 'day' ? ['#FFFFFF', '#DCEFF8'] : ['#FFF2DC', '#F0B4B4']
  for (const [x, y, wide] of [[38, 34, 58], [66, 26, 30], [190, 62, 44], [452, 30, 66], [474, 22, 34], [590, 58, 52], [610, 51, 26]] as const) {
    oval(brush, under!, x, y, wide, 11)
    oval(brush, top!, x + 1, y - 1, wide - 4, 9)
  }
}

/** Long blocks of light in a band from the bottom left to the top right, the way the owner of this hill has it. */
function milkyWay(brush: Brush) {
  for (let piece = 0; piece < 120; piece++) {
    const along = scatter(piece, 1, 611)
    const off = (scatter(piece, 2, 611) + scatter(piece, 3, 611) - 1) * 26
    const x = 250 + along * 460
    const y = 112 - along * 118 + off
    const near = 1 - Math.abs(off) / 26
    box(brush, near > 0.62 ? '#8F97E6' : near > 0.3 ? '#7C84DC' : '#6B73CF', Math.round(x), Math.round(y / 3) * 3, 8 + Math.floor(scatter(piece, 4, 611) * 26), 3)
  }
}

/** Whether a star here would shine through something that is in front of the sky. */
function isHidden(x: number, y: number): boolean {
  if (y > browAt(x) - 3)
    return true
  const across = (x - DOME.middle) / 66
  const isBehindDome = Math.abs(across) < 1 && y > DOME.feet - 44 - 52 * Math.sqrt(1 - across ** 2)
  const isBehindTelescope = x > 214 && x < 290 && y > 18 && y < 100
  const isBehindTree = [TREES.left, TREES.right].some(left => x > left - 2 && x < left + 37 && y > TREES.feet - 48)
  return isBehindDome || isBehindTelescope || isBehindTree || PINES.some(pine => x > pine.x - 1 && x < pine.x + 33 && y > pine.feet - 58)
}

/** The stars, for a sprite that shines. A few of them are never quite the same twice: `frame` is 0 or 1. */
export function paintStars(frame: number) {
  return picture(SKY.width, SKY.height, (brush) => {
    sprinkle(0, 0, SKY.width, SKY.height, { every: 9, chance: 0.5, salt: 621 }, (x, y, roll) => {
      const [left, top] = [x + HILL_PICTURE.x, y + HILL_PICTURE.y]
      if (isHidden(left, top))
        return
      const isTwinkling = scatter(x, y, 625) < 0.22 && frame === 1
      if (roll < 0.05 && !isHidden(left - 2, top - 2) && !isHidden(left + 3, top + 3))
        bigStar(brush, x, y, isTwinkling)
      else if (!isTwinkling)
        box(brush, pick(roll < 0.5 ? ['#FFFFFF', '#F4F1FF', '#FFE9B8'] : ['#A9AEEE', '#9298E2', '#C9A9D8'], x, y, 627), x, y, roll < 0.16 ? 2 : 1, roll < 0.16 ? 2 : 1)
    })
  })
}

function bigStar(brush: Brush, x: number, y: number, isSmall: boolean) {
  box(brush, '#FFFFFF', x, y, 2, 2)
  if (isSmall)
    return
  for (const [across, down] of [[-1, 0], [2, 1], [0, 2], [1, -1]] as const)
    box(brush, '#B9BEF6', x + across, y + down, 1, 1)
}

/** One falls, every so often. 34 by 18, four frames, for a sprite that shines. */
export function paintFallingStar(frame: number) {
  return picture(34, 18, (brush) => {
    const head = 6 + frame * 8
    for (let tail = 0; tail < 9; tail++) {
      const x = head - tail * 2
      if (x >= 0)
        box(brush, `rgba(255, 253, 236, ${Math.round((1 - tail / 9) * 10) / 10})`, x, Math.round(x / 2), 2, 1)
    }
    box(brush, '#FFFFFF', head, Math.round(head / 2) - 1, 2, 2)
  })
}
