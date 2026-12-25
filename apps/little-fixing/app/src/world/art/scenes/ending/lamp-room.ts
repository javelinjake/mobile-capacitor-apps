import type { Brush } from '../../paint'
import { lensLit, paintLens } from '../../kit/lens'
import { box, outlined, picture, PLUM, scatter } from '../../paint'
import { paintPerson, paintPlayer } from '../../people'
import { halo } from './bits'

/** The top of the lighthouse: the lens close to, in the dark, and the four of you at the rail with the lamp behind you. */

const LENS = { wide: 72, tall: 92, middle: 33 }
const SKY = ['#151A4A', '#1A1F55', '#1D2560', '#212B6C', '#253278', '#2A3A85', '#304392', '#384D9E'] as const

/** The night, right round you. The sea starts at `horizon`. */
function paintNight(brush: Brush, width: number, height: number, horizon: number) {
  const deep = horizon / SKY.length
  SKY.forEach((colour, band) => box(brush, colour, 0, Math.round(band * deep), width, Math.ceil(deep) + 1))
  for (let cell = 0; cell * 17 < width; cell++) {
    for (let row = 0; row * 19 < horizon - 12; row++) {
      const roll = scatter(cell, row, 501)
      if (roll < 0.34)
        box(brush, roll < 0.06 ? '#FFF8EA' : '#9FA6DE', cell * 17 + Math.floor(scatter(cell, row, 502) * 16), row * 19 + Math.floor(scatter(cell, row, 503) * 18), 1, 1)
    }
  }
  box(brush, '#1C3F80', 0, horizon, width, height - horizon)
  box(brush, '#4A72B8', 0, horizon, width, 1)
  for (let row = 0; row * 5 < height - horizon; row++) {
    for (let cell = 0; cell * 30 < width; cell++) {
      const roll = scatter(cell, row, 511)
      if (roll < 0.45)
        box(brush, roll < 0.1 ? '#6C79C8' : '#2F5AA0', cell * 30 + Math.floor(scatter(cell, row, 512) * 26), horizon + 4 + row * 5, 3 + Math.floor(scatter(cell, row, 513) * 6), 1)
    }
  }
}

/** The lens in the dark, its middle at `middle`. The lamp comes up in steps, 0 to 4. */
export function paintLensRoom(width: number, height: number, middle: { x: number, y: number }, step: number): HTMLCanvasElement {
  const left = middle.x - LENS.wide / 2
  const top = middle.y - LENS.middle
  return picture(width, height, (brush) => {
    paintNight(brush, width, height, top + 54)
    // The panes all round, and the floor.
    for (let bar = middle.x % 44 - 22; bar < width; bar += 44)
      box(brush, '#171233', bar - 1, 0, 3, height)
    for (const bar of [top - 22, top + 40])
      box(brush, '#171233', 0, bar, width, 2)
    box(brush, '#171233', 0, top + 84, width, height)
    box(brush, '#2A2350', 0, top + 84, width, 1)
    const lens = picture(LENS.wide, LENS.tall, (glass) => {
      glass.drawImage(paintLens(), 0, 0)
      glass.globalCompositeOperation = 'source-atop'
      box(glass, `rgba(16, 13, 56, ${[0.86, 0.78, 0.6, 0.36, 0.1][step]})`, 0, 0, LENS.wide, LENS.tall)
    })
    if (step > 1)
      halo(brush, middle.x, middle.y, [0, 0, 44, 66, 96][step]!, [0, 0, 0.07, 0.1, 0.13][step], '255, 228, 160')
    brush.drawImage(lens, left, top)
    lampUp(brush, left, top, step)
  })
}

/** A spark, a coal, a flame, and then the whole of the glass. */
function lampUp(brush: Brush, left: number, top: number, step: number) {
  const { x, y } = { x: left + LENS.wide / 2, y: top + LENS.middle }
  if (step === 1) {
    halo(brush, x, y, 7, 0.16, '255, 160, 80')
    box(brush, '#F2A04A', x - 1, y - 1, 2, 3)
  }
  if (step === 2) {
    halo(brush, x, y, 15, 0.2, '255, 190, 100')
    box(brush, '#FFD98A', x - 3, y - 4, 6, 8)
    box(brush, '#FFF6D2', x - 1, y - 2, 2, 4)
  }
  if (step === 3) {
    halo(brush, x, y, 25, 0.26, '255, 226, 150')
    box(brush, '#FFF3C4', x - 6, y - 9, 12, 18)
    box(brush, '#FFFFFF', x - 3, y - 6, 6, 12)
  }
  if (step === 4)
    lensLit(brush, left, top)
}

const ROOM = { half: 47, tall: 104 }
const DECK = { half: 78 }

/** Where the lamp is on the gallery's picture. */
export const galleryLamp = (width: number, feet: number) => ({ x: Math.round(width / 2), y: feet - 60 })
/** The boards the four of you stand on. On a phone on its side the words are beside the button, so there is less in the way. */
export function galleryFeet({ width, height }: { width: number, height: number }, words: number) {
  return width > height ? height - 46 : Math.round(Math.max(132, (height - words) * 0.72))
}

/** The sky and sea behind the lamp room. */
export function paintGallerySky(width: number, height: number, feet: number): HTMLCanvasElement {
  return picture(width, height, (brush) => {
    paintNight(brush, width, height, feet - 14)
    // The other boats, still answering.
    for (let light = 0; light * 19 < width; light++) {
      const x = light * 19 + Math.floor(scatter(light, 1, 521) * 14)
      box(brush, 'rgba(255, 217, 138, 0.28)', x - 1, feet - 17, 4, 4)
      box(brush, '#FFF3C4', x, feet - 16, 2, 2)
      box(brush, 'rgba(255, 217, 138, 0.45)', x - 1, feet - 10, 3, 1)
    }
  })
}

/** The lamp room and the four of you at its rail, on nothing. `isBlinking` is whoever shuts their eyes just now. */
export function paintGallery(width: number, height: number, feet: number, isBlinking = -1): HTMLCanvasElement {
  const middle = Math.round(width / 2)
  return picture(width, height, (brush) => {
    lampRoom(brush, middle, feet)
    tower(brush, middle, feet, height)
    const four = [paintPerson('Len'), paintPerson('Bex'), paintPlayer(), paintPerson('Ida')]
    four.forEach((person, index) => {
      const x = middle - 52 + index * 30
      box(brush, 'rgba(32, 18, 58, 0.3)', x, feet - 2, 14, 2)
      brush.drawImage(person.down[index === isBlinking ? 'blink' : 'stand'], x, feet - 27)
    })
    rail(brush, middle, feet)
  })
}

function lampRoom(brush: Brush, middle: number, feet: number) {
  const top = feet - ROOM.tall
  const { half } = ROOM
  // Its hat.
  for (let row = 0; row < 24; row++) {
    const out = Math.round(8 + row * 1.9)
    box(brush, PLUM, middle - out - 1, top - 24 + row, out * 2 + 2, 1)
    if (row > 0)
      box(brush, row % 6 === 5 ? '#6E2A3E' : row < 12 ? '#A8433F' : '#8E3640', middle - out, top - 24 + row, out * 2, 1)
  }
  box(brush, PLUM, middle - 4, top - 33, 8, 10)
  box(brush, '#A8433F', middle - 3, top - 32, 6, 8)
  outlined(brush, '#8E3640', middle - half - 5, top, half * 2 + 10, 6)
  // Glass, full of light.
  box(brush, '#F6CE7E', middle - half, top + 6, half * 2, ROOM.tall - 6)
  box(brush, '#FBE3A0', middle - half + 10, top + 12, half * 2 - 20, ROOM.tall - 18)
  brush.drawImage(paintLens(), middle - LENS.wide / 2, feet - 60 - LENS.middle)
  lensLit(brush, middle - LENS.wide / 2, feet - 60 - LENS.middle)
  for (const bar of [-half, -half + 23, half - 24, half - 1])
    box(brush, '#5B3A4E', middle + bar - 1, top + 6, 3, ROOM.tall - 6)
  box(brush, '#5B3A4E', middle - half, top + 40, half * 2, 2)
}

/** Painted red below the walkway, and white below that. */
function tower(brush: Brush, middle: number, feet: number, height: number) {
  outlined(brush, '#4A4360', middle - DECK.half, feet - 1, DECK.half * 2, 8)
  box(brush, '#7A7294', middle - DECK.half + 1, feet, DECK.half * 2 - 2, 2)
  for (let row = 0; row < 12; row++)
    box(brush, row === 11 ? PLUM : '#332D4C', middle - 66 + row, feet + 7 + row, 132 - row * 2, 1)
  for (let y = feet + 19; y < height; y++) {
    const half = 55 + Math.floor((y - feet) / 14)
    const isRed = Math.floor((y - feet - 19) / 58) % 2 === 0
    box(brush, PLUM, middle - half - 1, y, half * 2 + 2, 1)
    box(brush, isRed ? '#7E2F44' : '#A9A0C4', middle - half, y, half * 2, 1)
    box(brush, isRed ? '#9A3C48' : '#C6BEDA', middle - half, y, Math.round(half * 0.5), 1)
    box(brush, isRed ? '#5E2440' : '#7F779E', middle + Math.round(half * 0.4), y, half - Math.round(half * 0.4), 1)
  }
}

/** In front of everybody, so you can see they are leaning on it. */
function rail(brush: Brush, middle: number, feet: number) {
  for (let bar = -DECK.half + 2; bar <= DECK.half - 3; bar += 10)
    box(brush, PLUM, middle + bar, feet - 13, 2, 14)
  box(brush, PLUM, middle - DECK.half, feet - 15, DECK.half * 2, 3)
  box(brush, '#C9A0A8', middle - DECK.half, feet - 15, DECK.half * 2, 1)
  box(brush, PLUM, middle - DECK.half, feet - 7, DECK.half * 2, 1)
}
