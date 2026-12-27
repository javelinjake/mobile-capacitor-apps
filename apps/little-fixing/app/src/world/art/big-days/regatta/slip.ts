import type { regattaGame, Save } from '@ld/little-fixing-core'
import type { Brush } from '../../paint'
import { dressOf } from '../../../dress'
import { wearing } from '../../kit/months'
import { oval, roundThing } from '../../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter, TEAL, YELLOW } from '../../paint'
import { paintPerson, paintPlayer } from '../../people'
import { floatBoat } from './big-boat'
import { lifted, paintSea } from './sea'
import { floatToy, paintToy } from './toy-boats'

/** Getting ready: your boat on this morning’s water, off the steps, with Mags at your elbow and her bucket at hers. */

export interface SlipPlan {
  width: number
  height: number
  sea: number
  quay: number
}

export function planSlip(width: number, height: number): SlipPlan {
  return { width, height, sea: Math.max(17, Math.round(height * 0.2)), quay: height - 13 }
}

export interface SlipShown {
  boat: regattaGame.Boat
  /** Seconds, for the water. */
  clock: number
  /** How far the boat has bobbed since you last did something to it, in pixels. */
  dip: number
  /** Yours, off your own printer, and not out of the bucket. */
  isYours: boolean
}

/** Everybody else has been ready since breakfast. They only fit in when there is some height to the water. */
const READY = ['Noor', 'Fitz', 'Wren', 'Len', 'Dov'] as const
const ROOM_FOR_THEM = 118

/** What the nut does to it. */
const NOSE: Record<regattaGame.WeightAt, number> = { front: -4, middle: 0, back: 4 }

export function createSlipPainter({ width, height, sea, quay }: SlipPlan, save: Save, { water, name }: regattaGame.Regatta) {
  const behind = wearing(dressOf('harbour', save), () => picture(width, sea + 1, (brush) => {
    box(brush, '#A9DCF3', 0, 0, width, sea)
    for (let x = 0; x < width; x += 15) {
      const tall = 4 + Math.floor(scatter(x, 1, 191) * 7)
      const tone = ['#C9D8EE', '#E3CDE4', '#D9E6DC', '#EBDCC8'][Math.floor(scatter(x, 2, 192) * 4)]!
      box(brush, '#9FC0DA', x - 1, sea - 5 - tall, 17, tall)
      box(brush, tone, x, sea - 4 - tall, 15, tall)
      box(brush, '#B9A0B8', x, sea - 6 - tall, 15, 3)
    }
    // The wall, and the lighthouse at the end of it.
    box(brush, '#9A92A8', 0, sea - 4, width, 4)
    box(brush, '#C6BCCB', 0, sea - 5, width, 1)
    const light = Math.round(width * 0.14)
    outlined(brush, CREAM, light, sea - 17, 7, 14)
    box(brush, CORAL, light + 1, sea - 12, 5, 3)
    outlined(brush, YELLOW, light + 1, sea - 20, 5, 4)
  }))
  const front = wearing(dressOf('harbour', save), () => picture(width, height, (brush) => {
    box(brush, PLUM, 0, quay - 1, width, 1)
    box(brush, '#DDD5DD', 0, quay, width, 1)
    box(brush, '#C6BCCB', 0, quay + 1, width, height)
    for (let joint = 9; joint < width; joint += 24)
      box(brush, '#A299A8', joint, quay + 1, 1, height)
    box(brush, '#A299A8', 0, quay + 8, width, 1)
    // The ring everybody is tied to.
    roundThing(brush, '#8B83B0', Math.round(width * 0.45), quay - 3, 7, 7)
    oval(brush, '#C6BCCB', Math.round(width * 0.45) + 2, quay - 1, 3, 3)
  }))
  const bucket = picture(36, 34, (brush) => {
    // Hulls, all colours, sticking out of it.
    for (const [x, y, colour] of [[4, 2, '#4F8FCB'], [20, 0, YELLOW], [12, 5, TEAL]] as const) {
      outlined(brush, colour, x, y, 9, 19)
      box(brush, PLUM, x + 3, y - 1, 3, 1)
      box(brush, 'rgba(255, 255, 255, 0.4)', x + 2, y + 2, 1, 12)
    }
    for (let row = 0; row < 17; row++) {
      const inset = 2 + Math.floor(row / 5)
      box(brush, PLUM, inset, 16 + row, 32 - inset * 2 + 2, 1)
      box(brush, row < 2 ? '#EEF2F6' : row === 16 ? PLUM : '#B9C1D0', inset + 1, 16 + row, 32 - inset * 2, 1)
      box(brush, '#98A1B3', 26 - inset, 16 + row, 4, row === 16 ? 0 : 1)
    }
  })

  return (brush: Brush, { boat, clock, dip, isYours }: SlipShown) => {
    brush.drawImage(behind, 0, 0)
    paintSea(brush, water, 0, sea, width, quay - sea, clock)
    if (quay - sea > ROOM_FOR_THEM) {
      for (const [index, who] of READY.entries()) {
        const [atX, atY] = [Math.round(width * (index + 0.6) / READY.length), sea + 38 + (index % 2) * 9]
        const { up, nose, lean } = lifted(water, atX, index, clock)
        floatToy(brush, paintToy(who, 'in'), atX, atY - Math.round(up), lean, nose)
        box(brush, 'rgba(255, 255, 255, 0.6)', atX - 10, atY + 1 - Math.round(up), 20, 1)
      }
    }
    const [x, y] = [Math.round(width * 0.5) + 6, Math.min(quay - 9, Math.round(sea + (quay - sea) * 0.86))]
    const wave = lifted(water, x, 0, clock)
    // The nut goes on, and the boat thinks about it.
    floatBoat(brush, boat, name, x, y - wave.up * 1.3 + dip, NOSE[boat.weight] + wave.nose + wave.lean * 0.4)
    for (let foam = 0; foam < 5; foam++)
      box(brush, 'rgba(255, 255, 255, 0.8)', x - 34 + foam * 15 + Math.round(Math.sin(clock * 2 + foam) * 2), y + 2 + (foam % 2), 8, 1)
    brush.drawImage(front, 0, 0)
    brush.drawImage(paintPlayer().right.stand, 18, height - 30)
    brush.drawImage(paintPerson('Mags').right.stand, 3, height - 27)
    if (!isYours)
      brush.drawImage(bucket, width - 37, height - 35)
  }
}
