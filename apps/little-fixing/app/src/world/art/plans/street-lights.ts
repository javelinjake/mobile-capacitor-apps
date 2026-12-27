import type { Brush } from '../paint'
import { PLASTICS } from '../kit/colours'
import { hangs, oval } from '../kit/shapes'
import { box, outlined, picture, PLUM, shade } from '../paint'
import { pile } from './pegs'

/** The little lights that go from lamp to lamp along the high street, over everybody’s heads. */
const COLOURS = ['#FFE08A', '#F78E7C', '#9BE6D4', '#FFFBEF']
const SAG = 9
const APART = 13
export const LIGHTS_TALL = SAG + 9

function eachBulb(width: number, put: (x: number, y: number, index: number) => void) {
  const count = Math.floor((width - 8) / APART)
  const from = Math.floor((width - (count - 1) * APART) / 2)
  for (let index = 0; index < count; index++) {
    const x = from + index * APART
    put(x, hangs(x / width, SAG), index)
  }
}

function cable(brush: Brush, width: number, colour: string) {
  for (let x = 0; x < width; x++)
    box(brush, colour, x, hangs(x / width, SAG), 1, 1)
}

/** One length, lamp to lamp. String to begin with, then half the bulbs, then all of them. */
export function paintStreetLights(width: number, look: 'pegs' | 'half' | 'done') {
  return picture(width, LIGHTS_TALL, (brush) => {
    cable(brush, width, look === 'pegs' ? '#FFF3DC' : PLUM)
    if (look === 'pegs')
      return
    eachBulb(width, (x, y, index) => {
      if (look === 'half' && index % 2 === 1)
        return
      box(brush, PLUM, x - 1, y, 3, 3)
      outlined(brush, COLOURS[index % 4]!, x - 2, y + 2, 5, 6)
    })
  })
}

/** The same length alight. */
export function paintStreetLightsLit(width: number) {
  return picture(width, LIGHTS_TALL, brush => eachBulb(width, (x, y, index) => {
    box(brush, 'rgba(255, 233, 168, 0.35)', x - 3, y + 1, 7, 8)
    oval(brush, ['#FFE9A8', '#FFB199', '#C4FFEE', '#FFFFFF'][index % 4]!, x - 2, y + 2, 5, 6)
    box(brush, '#FFFFFF', x - 1, y + 3, 2, 2)
  }))
}

/** The box they are plugged into, on the wall, 18 by 20. A coil of cable hangs off it until they are up. */
export function paintSwitchBox(look: 'pegs' | 'half' | 'done') {
  return picture(20, 22, (brush) => {
    shade(brush, 1, 18, 18, 4)
    outlined(brush, '#33456E', 7, 9, 4, 12)
    outlined(brush, PLASTICS.PETG[1], 3, 0, 12, 12)
    box(brush, PLASTICS.PETG[0], 4, 1, 10, 1)
    box(brush, PLUM, 7, 4, 4, 4)
    box(brush, look === 'done' ? '#7FD48E' : '#F78E7C', 8, look === 'done' ? 4 : 6, 2, 2)
    if (look === 'half')
      pile(brush, 1, 12, PLASTICS.PETG)
  })
}
