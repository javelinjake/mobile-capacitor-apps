import type { Who } from '@ld/little-fixing-core'
import type { Rgb } from '../../kit/glow'
import type { Brush } from '../../paint'
import { addLight, byPixel, dotAt, paintGlow, rgbOf } from '../../kit/glow'
import { oval, stones } from '../../kit/shapes'
import { box, CREAM, outlined, picture, PLUM, scatter } from '../../paint'
import { paintPerson, paintPlayer } from '../../people'

/** Bonfire Night from the quay: a lot of dark sky, the sea, the lighthouse and the pier either side, and the backs of everybody’s heads. */

const SKY: readonly Rgb[] = ['#080B22', '#0B0F2C', '#0F1438', '#151A46', '#1E2254'].map(rgbOf)
export const PERSON_TALL = 26

export interface Lines {
  /** Where the sky stops and the sea starts. */
  horizon: number
  /** The edge of the quay. */
  quay: number
}

/** Mostly sky. The people take as much room as they need, and the sea has what is between. */
export function linesFor(height: number): Lines {
  const quay = height - PERSON_TALL - 8
  return { horizon: Math.round(Math.min(height * 0.68, quay - 12)), quay }
}

function lighthouse(brush: Brush, x: number, horizon: number, hasLight: boolean) {
  const tall = Math.round(Math.min(54, horizon * 0.4))
  for (let row = 0; row < tall; row++) {
    const half = 4 + Math.floor(row / tall * 3)
    box(brush, Math.floor(row / 9) % 2 === 0 ? '#3A2E58' : '#241C40', x - half, horizon - tall + row, half * 2, 1)
  }
  box(brush, '#0A0C24', x - 6, horizon - tall - 1, 12, 2)
  box(brush, hasLight ? '#FFF0C8' : '#151A46', x - 3, horizon - tall - 7, 6, 6)
  box(brush, '#0A0C24', x - 4, horizon - tall - 9, 8, 2)
  box(brush, '#0A0C24', x, horizon - tall - 7, 1, 6)
  if (hasLight)
    addLight(brush, paintGlow(24, 18, '#FFE0A0', 0.5), x, horizon - tall - 4)
  // The wall it stands on, going off the side.
  box(brush, '#0D1130', x - 22, horizon - 4, 80, 6)
}

/** The pier, a long way off, with its wheel standing still for once. */
function pier(brush: Brush, horizon: number, isLit: boolean) {
  box(brush, '#0D1130', -4, horizon - 7, 46, 3)
  for (let leg = 0; leg < 6; leg++)
    box(brush, '#0D1130', leg * 8, horizon - 5, 2, 7)
  const wheel = { x: 25, y: horizon - 20, reach: 12 }
  for (let step = 0; step < 48; step++) {
    const turn = step / 48 * Math.PI * 2
    box(brush, '#1C2150', Math.round(wheel.x + Math.cos(turn) * wheel.reach), Math.round(wheel.y + Math.sin(turn) * wheel.reach), 1, 1)
  }
  for (let spoke = 0; spoke < 8; spoke++) {
    const turn = spoke / 8 * Math.PI * 2
    for (let out = 1; out < wheel.reach; out += 2)
      box(brush, '#151A46', Math.round(wheel.x + Math.cos(turn) * out), Math.round(wheel.y + Math.sin(turn) * out), 1, 1)
    if (isLit)
      box(brush, ['#FFC458', '#E8946C', '#8FD6CC'][spoke % 3]!, Math.round(wheel.x + Math.cos(turn) * wheel.reach), Math.round(wheel.y + Math.sin(turn) * wheel.reach), 1, 1)
  }
  box(brush, '#0D1130', 6, horizon - 15, 10, 9)
  if (isLit)
    box(brush, '#FFC458', 9, horizon - 12, 2, 3)
}

function boat(brush: Brush, x: number, water: number) {
  box(brush, '#0D1130', x, water - 5, 24, 4)
  box(brush, '#0D1130', x + 2, water - 1, 20, 2)
  box(brush, '#0D1130', x + 7, water - 11, 9, 7)
  box(brush, '#FFC458', x + 9, water - 9, 3, 3)
  box(brush, '#0D1130', x + 17, water - 20, 1, 16)
  box(brush, '#E8946C', x + 17, water - 21, 1, 1)
}

/** What you have mended by now, that has a light on it. */
export interface NightShown { hasLight: boolean, hasPier: boolean }

/** Everything there is over the water before anything goes up. `starry` is once it has all gone quiet, and your eyes have got used to it. */
export function paintSky(width: number, horizon: number, { hasLight, hasPier }: NightShown, isStarry = false): HTMLCanvasElement {
  const sky = byPixel(width, horizon, (x, y) => [...SKY[Math.max(0, Math.min(SKY.length - 1, Math.floor(y / horizon * SKY.length - 0.5 + dotAt(x, y))))]!, 255] as [number, number, number, number])
  return picture(width, horizon, (brush) => {
    brush.drawImage(sky, 0, 0)
    const stars = Math.round(width * horizon / (isStarry ? 130 : 520))
    for (let star = 0; star < stars; star++) {
      const [x, y] = [Math.floor(scatter(star, 1, 921) * width), Math.floor(scatter(star, 2, 921) * horizon * 0.9)]
      box(brush, ['#5A5C96', '#8C8EC4', '#C8C8EC', CREAM][Math.floor(scatter(star, 3, 921) * (isStarry ? 4 : 3))]!, x, y, 1, 1)
    }
    if (isStarry) {
      // The Milky Way, which nobody has looked at all evening.
      for (let dust = 0; dust < width * 3; dust++) {
        const along = scatter(dust, 4, 922)
        const off = (scatter(dust, 5, 922) + scatter(dust, 6, 922) + scatter(dust, 7, 922) - 1.5) * horizon * 0.2
        box(brush, scatter(dust, 8, 922) < 0.2 ? '#5A5C96' : '#272C64', Math.floor(along * width), Math.floor(horizon * (0.72 - along * 0.6) + off), 1, 1)
      }
    }
    pier(brush, horizon, hasPier)
    lighthouse(brush, width - 18, horizon, hasLight)
    boat(brush, Math.round(width * 0.7), horizon)
    // What they go up from: a pontoon, with ten tubes along it.
    const long = Math.min(96, Math.round(width * 0.46))
    box(brush, '#0A0C24', Math.round((width - long) / 2), horizon - 3, long, 3)
    for (let tube = 0; tube < 10; tube++)
      box(brush, '#141838', Math.round((width - long) / 2 + 3 + tube * (long - 8) / 9), horizon - 6, 2, 3)
  })
}

/** The quay from behind everybody, and all of their backs. `looking` is which way they have turned: up at the sky, or at each other. */
export function paintCrowd(width: number, who: readonly Who[], looking: 'up' | 'sideways'): HTMLCanvasElement {
  const tall = PERSON_TALL + 8
  return picture(width, tall, (brush) => {
    stones(brush, 0, 10, width, tall - 10, { width: 18, height: 8 }, { gap: '#3A3560', faces: ['#6E6890', '#78729A', '#66608A'], light: '#8E88B0' }, 6)
    box(brush, PLUM, 0, 9, width, 1)
    box(brush, '#A09AC0', 0, 10, width, 1)
    const apart = 13
    const middle = Math.round(width / 2)
    const inFront = Math.floor(width / 2 / apart) * 2
    const facing = (index: number) => looking === 'up' ? 'up' : index % 2 === 0 ? 'right' : 'left'
    const [front, back] = [who.slice(0, inFront), who.slice(inFront)]
    back.forEach((one, index) => brush.drawImage(paintPerson(one)[facing(index)].stand, middle - 7 + Math.round((index % 2 === 0 ? -1 : 1) * (Math.floor(index / 2) + 0.5) * apart * 1.5), 0))
    front.forEach((one, index) => brush.drawImage(paintPerson(one)[facing(index)].stand, middle - 7 + (index % 2 === 0 ? -1 : 1) * (Math.floor(index / 2) + 1) * apart, 6 + index % 3))
    brush.drawImage(paintPlayer().up.stand, middle - 7, 7)
  })
}

/** The guy, sitting in his wheelbarrow with whatever is on his head. He is the only one facing you. */
export function paintGuy(hat: 'printed' | 'straw' | null): HTMLCanvasElement {
  return picture(30, 40, (brush) => {
    // The barrow.
    outlined(brush, '#2E8C86', 2, 25, 23, 9)
    box(brush, '#48BDAA', 3, 26, 21, 1)
    box(brush, PLUM, 22, 28, 8, 2)
    box(brush, PLUM, 5, 33, 2, 6)
    outlined(brush, '#4A4270', 17, 32, 7, 7)
    box(brush, '#A9B4C0', 20, 35, 1, 1)
    // Overalls, with a page or two showing.
    outlined(brush, '#4F6FA8', 6, 16, 16, 12)
    box(brush, '#6E8FC8', 7, 17, 5, 1)
    outlined(brush, '#4F6FA8', 2, 18, 6, 8)
    outlined(brush, '#4F6FA8', 20, 18, 6, 8)
    box(brush, '#FFF3DC', 1, 24, 4, 2)
    box(brush, '#E8604E', 2, 25, 1, 1)
    box(brush, '#FFF3DC', 23, 24, 4, 2)
    box(brush, '#F2B53A', 9, 18, 2, 8)
    box(brush, '#F2B53A', 17, 18, 2, 8)
    // A pillowcase, with a face on it that somebody took trouble over.
    outlined(brush, '#F4E6CC', 8, 6, 12, 12)
    box(brush, '#D8C9AC', 9, 16, 10, 1)
    box(brush, PLUM, 11, 10, 1, 2)
    box(brush, PLUM, 16, 10, 1, 2)
    box(brush, PLUM, 11, 14, 1, 1)
    box(brush, PLUM, 12, 15, 4, 1)
    box(brush, PLUM, 16, 14, 1, 1)
    box(brush, '#F6A8C6', 9, 12, 2, 1)
    box(brush, '#F6A8C6', 17, 12, 2, 1)
    if (hat)
      brush.drawImage(paintHat(hat), 5, hat === 'printed' ? -3 : 1)
  })
}

/** Yours, which is a proper top hat, or the one that Fitz has lent. */
export function paintHat(hat: 'printed' | 'straw'): HTMLCanvasElement {
  return picture(18, 12, (brush) => {
    if (hat === 'printed') {
      outlined(brush, '#4A4270', 4, 0, 10, 11)
      box(brush, '#7D74A8', 5, 1, 2, 9)
      box(brush, '#E8604E', 5, 7, 8, 2)
      outlined(brush, '#4A4270', 0, 9, 18, 3)
      box(brush, '#7D74A8', 2, 10, 6, 1)
      return
    }
    oval(brush, PLUM, 3, 1, 12, 9)
    oval(brush, '#EBCB7A', 4, 2, 10, 8)
    outlined(brush, '#D8AE5E', 0, 7, 18, 4)
    box(brush, '#E8604E', 4, 6, 10, 1)
  })
}
