import type { Brush } from '../paint'
import { TONES } from '../kit/colours'
import { line, oval, roundThing } from '../kit/shapes'
import { box, CORAL, outlined, picture, PLUM, shade, stamp, YELLOW } from '../paint'

/** What goes wrong upstairs: your curtain, the lamp on the landing and the bath, and what you are given up there. */

export type Curtain = 'broken' | 'mended' | 'drawn'
export const CURTAIN = { width: 44, height: 36 } as const
const RAIL = 3

/** Over the window in your room, which has never had a rail you could see until it let you down. */
export function paintCurtain(look: Curtain) {
  return picture(CURTAIN.width, CURTAIN.height, (brush) => {
    // The window again, without the curtain on the left.
    const [x, y] = [4, 5]
    if (look === 'broken') {
      box(brush, '#FFF3DC', x + 1, y + 1, 5, 24)
      box(brush, '#BFE6F7', x + 4, y + 4, 2, 11)
      box(brush, '#8CC6E2', x + 4, y + 15, 2, 4)
      box(brush, '#3FA3C4', x + 4, y + 19, 2, 4)
      // One end is still up. The other has nothing on it.
      line(brush, PLUM, 1, RAIL + 6, 40, RAIL - 2, 4)
      line(brush, '#E9B479', 2, RAIL + 7, 40, RAIL - 1, 2)
      box(brush, PLUM, 0, RAIL + 5, 1, 4)
      box(brush, '#5B3426', 1, RAIL + 7, 1, 2)
      return
    }
    box(brush, PLUM, 1, RAIL - 1, 42, 4)
    box(brush, '#E9B479', 1, RAIL, 42, 1)
    box(brush, '#D6995E', 1, RAIL + 1, 42, 1)
    // Your end, and the one it came with.
    roundThing(brush, CORAL, 0, RAIL - 3, 7, 7)
    box(brush, '#F78E7C', 2, RAIL - 1, 2, 1)
    roundThing(brush, '#A2683A', 38, RAIL - 2, 6, 6)
    const curtains = look === 'drawn' ? [[x + 1, 17], [x + 18, 17]] as const : [[x + 1, 6], [x + 29, 6]] as const
    for (const [left, wide] of curtains) {
      box(brush, PLUM, left - 1, RAIL + 3, wide + 1, 24)
      box(brush, CORAL, left, RAIL + 3, wide, 23)
      for (let fold = 3; fold < wide; fold += 4)
        box(brush, '#B23F3A', left + fold, RAIL + 3, 1, 23)
      for (let fold = 1; fold < wide; fold += 4)
        box(brush, '#F78E7C', left + fold, RAIL + 4, 1, 20)
    }
  })
}

/** Where it landed. You can walk on it, and the gulls hope that you will. */
export function paintCurtainDown() {
  return picture(26, 15, (brush) => {
    shade(brush, 1, 11, 24, 4)
    oval(brush, PLUM, 0, 2, 26, 12)
    oval(brush, CORAL, 1, 3, 24, 10)
    for (const [fromX, fromY, toX, toY] of [[4, 5, 10, 11], [9, 4, 14, 11], [15, 4, 18, 11], [20, 5, 22, 9]] as const)
      line(brush, '#B23F3A', fromX, fromY, toX, toY)
    for (const [fromX, fromY, toX, toY] of [[6, 5, 11, 10], [12, 4, 16, 10], [18, 5, 20, 9]] as const)
      line(brush, '#F78E7C', fromX, fromY, toX, toY)
    // The rings came down with it.
    for (const [x, y] of [[3, 0], [19, 1]] as const) {
      outlined(brush, '#E9B479', x, y, 5, 5)
      box(brush, CORAL, x + 2, y + 2, 1, 1)
    }
  })
}

export const LAMP = { width: 24, height: 46 } as const

/** By the top of the stairs: a post, and whatever it has over the bulb. */
export function paintLandingLamp(look: 'broken' | 'mended') {
  const { honey, chestnut } = TONES
  return picture(LAMP.width, LAMP.height, (brush) => {
    shade(brush, 4, 42, 17, 4)
    outlined(brush, chestnut.main, 6, 39, 12, 6)
    box(brush, chestnut.light, 7, 40, 10, 1)
    const isLeaning = look === 'broken'
    const top = isLeaning ? 15 : 12
    line(brush, PLUM, isLeaning ? top - 1 : 10, 15, 10, 39, 4)
    line(brush, '#8C95A8', isLeaning ? top : 11, 15, 11, 39, 2)
    line(brush, '#C9CED8', isLeaning ? top : 11, 15, 11, 39)
    // The bulb, which is not on while anybody can see it.
    const middle = isLeaning ? 16 : 12
    const down = isLeaning ? 3 : 0
    if (isLeaning) {
      roundThing(brush, '#E6F5F8', middle - 3, down + 4, 7, 8)
      box(brush, '#8C95A8', middle - 1, down + 11, 3, 3)
      line(brush, '#8C95A8', middle, down + 1, middle + 6, down + 3)
      line(brush, '#8C95A8', middle + 6, down + 3, middle + 7, down + 12)
    }
    // A shade is wider at the bottom. The left half came with it, and the right half did not.
    for (let row = 0; row < 15; row++) {
      const wide = 5 + Math.floor(row * 5 / 14)
      const edge = row === 0 || row === 14
      box(brush, PLUM, middle - wide - 1, down + row, wide + 1, 1)
      if (!edge)
        box(brush, row > 11 ? '#D8B45A' : '#F6DF9A', middle - wide, down + row, wide, 1)
      if (isLeaning)
        continue
      box(brush, PLUM, middle, down + row, wide + 1, 1)
      if (!edge)
        box(brush, row > 11 ? '#B23F3A' : CORAL, middle, down + row, wide, 1)
    }
    if (isLeaning)
      box(brush, PLUM, middle, down, 1, 15)
    else
      box(brush, '#F78E7C', middle, 1, 1, 13)
    box(brush, honey.light, middle - 5, down + 3, 1, 8)
  })
}

/** What shines out of it at night, both halves. */
export function paintLandingLampLit() {
  return picture(LAMP.width, LAMP.height, (brush) => {
    for (let row = 1; row < 14; row++) {
      const wide = 5 + Math.floor(row * 5 / 14)
      box(brush, '#FFF3C4', 12 - wide, row, wide, 1)
      box(brush, '#FFB09A', 12, row, wide, 1)
    }
    box(brush, '#FFFFFF', 9, 4, 3, 6)
    box(brush, '#FFD9C8', 13, 4, 2, 6)
  })
}

export type Bath = 'broken' | 'broken-drip' | 'filling' | 'mended' | 'laps'
/** As far as the shower curtain, which hangs down in front of the other end. */
export const BATH = { width: 60, height: 26 } as const
/** Where the top of the bath starts in this picture, from its own top left. */
const RIM = { x: 2, y: 8 }

/** What is in the bath: a flannel, doing its best, and then a very great deal of hot water. */
export function paintInTheBath(look: Bath) {
  const { enamel } = TONES
  const { x, y } = RIM
  /** The bottom of it, with a line round three sides. */
  const inside = (brush: Brush, colour: string) => {
    box(brush, PLUM, x + 5, y + 4, 51, 9)
    box(brush, PLUM, x + 4, y + 5, 1, 7)
    box(brush, enamel.shade, x + 5, y + 5, 51, 7)
    box(brush, colour, x + 5, y + 7, 51, 5)
  }
  return picture(BATH.width, BATH.height, (brush) => {
    if (look.startsWith('broken')) {
      inside(brush, '#D9D2EA')
      box(brush, '#EEF0F7', x + 9, y + 10, 40, 2)
      // The plughole, with a damp flannel in it.
      oval(brush, PLUM, x + 21, y + 7, 9, 5)
      stamp(brush, [
        '..KKKKKK..',
        '.KRWRWRWK.',
        'KRWRWRWRWK',
        'KWRWRWRWRK',
        '.KRWRWRWK.',
        '..KKKKKK..',
      ], { K: PLUM, R: '#48BDAA', W: '#CFF0E6' }, x + 24, y + 4)
      box(brush, '#8CD0DE', x + 15, y + 11, 9, 1)
      if (look === 'broken-drip')
        box(brush, '#6FC1DA', x + 14, y + 7, 1, 3)
      return
    }
    inside(brush, '#8CD0DE')
    if (look === 'filling') {
      box(brush, enamel.shade, x + 5, y + 5, 51, 4)
      box(brush, '#D3EEF6', x + 14, y + 6, 1, 4)
      return
    }
    box(brush, '#8CD0DE', x + 5, y + 5, 51, 7)
    // Foam, all the way along the back and a little way over the side.
    const along = look === 'laps' ? 1 : 0
    for (const [across, down, wide, tall] of [[22, 1, 10, 6], [30, -1, 12, 8], [40, 1, 9, 6], [6, 5, 9, 6], [46, 0, 9, 8]] as const) {
      oval(brush, '#C9DDF0', x + across + along, y + down, wide, tall)
      oval(brush, '#FFFFFF', x + across + along, y + down, wide - 1, tall - 1)
    }
    box(brush, '#FFFFFF', x + 26 - along, y + 10, 9, 1)
    box(brush, '#C5E9F2', x + 20 + along, y + 8, 13, 1)
    for (const [across, tall] of [[8, 7], [12, 4]] as const)
      box(brush, '#FFFFFF', x + across, y + 11, 3, tall)
  })
}

export const SHELF = { width: 48, height: 32 } as const
/** Two rows of three, 12 by 12, and where each goes. */
export const ON_THE_SHELF = [[3, 2], [18, 2], [33, 2], [3, 16], [18, 16], [33, 16]] as const

/** Bex’s own work, and very nearly straight. What you have put on it goes on it. */
export function paintHomeShelf(things: readonly (HTMLCanvasElement | null)[]) {
  const { honey } = TONES
  return picture(SHELF.width, SHELF.height, (brush) => {
    shade(brush, 1, 29, 46, 3)
    outlined(brush, honey.main, 0, 0, 48, 30)
    box(brush, honey.light, 1, 1, 46, 1)
    for (const y of [2, 16]) {
      for (const x of [2, 17, 32]) {
        box(brush, '#8A5A3C', x, y, 14, 12)
        box(brush, '#6E4530', x, y, 14, 2)
        box(brush, '#6E4530', x, y, 1, 12)
      }
      box(brush, honey.light, 2, y + 12, 44, 1)
    }
    things.forEach((thing, index) => {
      const [x, y] = ON_THE_SHELF[index]!
      if (thing)
        brush.drawImage(thing, x - 1, y - 1)
    })
  })
}

export const CUPBOARD = { width: 32, height: 40 } as const

/** The tank, some slats and one towel, behind a door. Then the door stays open, and it is full of plastic. */
export function paintAiringCupboard(isYours: boolean, frame = 0) {
  const { cream, coral } = TONES
  return picture(CUPBOARD.width, CUPBOARD.height, (brush) => {
    shade(brush, 1, 36, 30, 4)
    outlined(brush, cream.main, 0, 0, 32, 38)
    box(brush, cream.light, 1, 1, 30, 1)
    box(brush, cream.shade, 1, 35, 30, 2)
    if (!isYours) {
      for (const door of [3, 17]) {
        outlined(brush, cream.main, door, 4, 13, 30)
        for (let slat = 7; slat < 31; slat += 3)
          box(brush, cream.shade, door + 2, slat, 9, 1)
      }
      box(brush, YELLOW, 14, 18, 1, 2)
      box(brush, YELLOW, 18, 18, 1, 2)
      return
    }
    outlined(brush, '#6E3A35', 3, 4, 26, 31)
    // It is warm in there. You can very nearly see it.
    for (const [x, y] of [[8, 5], [16, 6], [24, 5]] as const)
      box(brush, '#F2A25C', x, y + frame, 1, 3)
    for (const shelf of [14, 24])
      box(brush, '#D6995E', 4, shelf, 24, 1)
    const spool = (x: number, y: number, light: string, dark: string) => {
      outlined(brush, dark, x, y, 8, 8)
      box(brush, light, x + 2, y + 1, 3, 6)
      box(brush, PLUM, x + 3, y + 3, 2, 2)
    }
    spool(4, 6, coral.light, coral.main)
    spool(12, 6, '#48BDAA', '#2B8C7E')
    spool(20, 16, '#7F97F2', '#4B6BE0')
    spool(12, 16, '#FFE09A', YELLOW)
    // The towel has moved over.
    outlined(brush, '#FFF3DC', 5, 18, 7, 6)
    box(brush, '#48BDAA', 6, 20, 5, 1)
    outlined(brush, '#C46A50', 5, 26, 22, 8)
    box(brush, '#F78E7C', 6, 27, 20, 1)
    box(brush, '#FFE08A', 23, 30, 2, 2)
  })
}
