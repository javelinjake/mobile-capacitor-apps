import type { Brush } from '../paint'
import { TONES } from '../kit/colours'
import { line, oval, roundThing } from '../kit/shapes'
import { box, outlined, picture, PLUM, scatter } from '../paint'

/** From close to, on the morning a boat comes in: the sea with a boat on it, a knot, two hands, half a gate handle, and a list. */

const { blue, coral, cream, honey, iron, steel, yellow } = TONES
const SKIN = { light: '#D09A76', main: '#B87A55', dark: '#94593B' }
const WOOL = { light: '#86B4C9', main: '#5F8FA8', dark: '#41697F' }

const SKY = ['#A7DBF4', '#BCE5F5', '#CFEDF7', '#E2F4F6', '#F6F1E2']

/** Saturday morning, as far as the Skerry. `y` is where the sea stops. */
export function paintMorningSea(width: number, height: number, y: number) {
  return picture(width, height, (brush) => {
    SKY.forEach((colour, band) => box(brush, colour, 0, Math.floor(y * band / SKY.length), width, Math.ceil(y / SKY.length) + 1))
    for (const [across, down, wide] of [[0.08, 0.3, 46], [0.5, 0.18, 62], [0.78, 0.46, 38]] as const) {
      oval(brush, '#FFFFFF', Math.round(width * across), Math.round(y * down), wide, 9)
      oval(brush, '#FFFFFF', Math.round(width * across) + 9, Math.round(y * down) - 6, Math.round(wide * 0.5), 11)
    }
    box(brush, '#6DB7D2', 0, y, width, 12)
    box(brush, '#5CADCB', 0, y + 12, width, 30)
    box(brush, '#4FA3C6', 0, y + 42, width, height)
    for (let wave = 0; wave < width * 1.4; wave++) {
      const down = Math.floor(scatter(wave, 2, 811) ** 1.6 * (height - y - 4))
      box(brush, scatter(wave, 3, 811) < 0.5 ? '#BFE4EE' : '#86C6DB', Math.floor(scatter(wave, 1, 811) * width), y + 3 + down, 3 + Math.floor(down / 16), 1)
    }
    // Where they have come from.
    const rock = Math.round(width / 2) + 44
    oval(brush, '#7F93B5', rock - 11, y - 4, 24, 9)
    box(brush, '#6DB7D2', rock - 12, y + 1, 26, 5)
    box(brush, '#7F93B5', rock - 1, y - 15, 5, 13)
    box(brush, '#FFFFFF', rock, y - 13, 3, 10)
    box(brush, coral.main, rock, y - 15, 3, 3)
  })
}

/** The boat a long way out, at two sizes. The second is not a lot nearer. */
export function paintComing(isNearer: boolean) {
  return isNearer
    ? picture(24, 22, (brush) => {
        box(brush, PLUM, 11, 0, 1, 15)
        for (let row = 0; row < 11; row++)
          box(brush, row % 4 === 3 ? cream.shade : cream.main, 12, 2 + row, 1 + Math.round(row * 0.8), 1)
        box(brush, PLUM, 1, 14, 22, 1)
        box(brush, blue.main, 1, 15, 21, 4)
        box(brush, blue.light, 1, 15, 21, 1)
        box(brush, blue.shade, 3, 19, 16, 2)
        outlined(brush, coral.main, 5, 10, 4, 5)
        box(brush, 'rgba(255, 255, 255, 0.8)', 0, 21, 24, 1)
      })
    : picture(12, 11, (brush) => {
        box(brush, PLUM, 5, 0, 1, 7)
        for (let row = 0; row < 5; row++)
          box(brush, cream.main, 6, 1 + row, 1 + row, 1)
        box(brush, blue.main, 1, 7, 10, 2)
        box(brush, blue.shade, 2, 9, 7, 1)
        box(brush, 'rgba(255, 255, 255, 0.8)', 0, 10, 12, 1)
      })
}

/** A knitted sleeve from the bottom corner, up to a hand. `side` is -1 for the one on the left. */
function sleeve(brush: Brush, x: number, y: number, side: -1 | 1, height: number) {
  for (let down = 0; y + 14 + down < height; down++) {
    const wide = 24 + Math.floor(down / 5)
    const left = x - wide / 2 + side * Math.floor(down * 0.45)
    box(brush, PLUM, left - 1, y + 14 + down, wide + 2, 1)
    box(brush, WOOL.main, left, y + 14 + down, wide, 1)
    if (down % 4 < 2) {
      for (let stitch = down % 8 < 4 ? 2 : 6; stitch < wide - 2; stitch += 8)
        box(brush, down % 4 === 0 ? WOOL.light : WOOL.dark, left + stitch, y + 14 + down, 2, 1)
    }
  }
  // A cuff that has been darned in whatever there was.
  outlined(brush, WOOL.dark, x - 14, y + 11, 28, 9)
  for (let rib = -11; rib < 12; rib += 4)
    box(brush, WOOL.main, x + rib, y + 12, 2, 7)
  box(brush, yellow.main, x + side * 5, y + 13, 5, 4)
}

/** A hand round something, with its knuckles to you. */
function fist(brush: Brush, x: number, y: number, side: -1 | 1) {
  roundThing(brush, SKIN.main, x - 14, y - 8, 28, 23)
  oval(brush, SKIN.light, x - 10, y - 6, 16, 6)
  for (const finger of [0, 1, 2, 3]) {
    roundThing(brush, SKIN.main, x - 14 + finger * 7, y - 11, 8, 13)
    box(brush, SKIN.light, x - 12 + finger * 7, y - 9, 3, 2)
  }
  // The thumb comes in from the middle.
  roundThing(brush, SKIN.main, x - side * 15 - 5, y - 1, 11, 9)
  box(brush, SKIN.dark, x - 9, y + 9, 18, 1)
}

/** The new ring, a rope through it, and two hands to see that it holds. `pull` is how far they have leaned. */
export function paintTyingUp(width: number, height: number, x: number, y: number, pull: number) {
  return picture(width, height, (brush) => {
    box(brush, '#5CADCB', 0, 0, width, height)
    for (let wave = 0; wave < 90; wave++)
      box(brush, scatter(wave, 3, 821) < 0.5 ? '#BFE4EE' : '#86C6DB', Math.floor(scatter(wave, 1, 821) * width), Math.floor(scatter(wave, 2, 821) * height), 6, 1)
    // The end of the jetty, along the top.
    const edge = y - 34
    for (let plank = -1; plank * 26 < width; plank++) {
      box(brush, plank % 2 === 0 ? honey.main : '#CB8E55', plank * 26 + x % 26, 0, 25, edge)
      box(brush, honey.shade, plank * 26 + 25 + x % 26, 0, 1, edge)
    }
    box(brush, PLUM, 0, edge, width, 2)
    box(brush, honey.dark, 0, edge + 2, width, 12)
    box(brush, PLUM, 0, edge + 14, width, 1)
    // VISITORS, very straight. The paint is still a bit new.
    box(brush, yellow.main, 0, edge - 8, width, 4)
    roundThing(brush, iron.light, x - 11, edge - 12, 22, 22)
    oval(brush, steel.shade, x - 7, edge - 9, 10, 6)
    roundThing(brush, coral.main, x - 20, edge - 1, 40, 40)
    oval(brush, coral.light, x - 15, edge + 2, 22, 6)
    oval(brush, PLUM, x - 12, edge + 7, 24, 24)
    oval(brush, honey.dark, x - 11, edge + 8, 22, 6)
    oval(brush, '#5CADCB', x - 11, edge + 14, 22, 16)
    // The rope, tight.
    const [left, right] = [x - 30, x + 26]
    const hands = y + 36 + pull
    for (const [thick, colour] of [[8, PLUM], [6, cream.shade], [2, cream.main]] as const) {
      line(brush, colour, x - thick / 2, edge + 28, left, hands, thick)
      line(brush, colour, x - thick / 2, edge + 28, right, hands, thick)
    }
    for (const [handX, side] of [[left, -1], [right + 4, 1]] as const) {
      sleeve(brush, handX, hands, side, height)
      fist(brush, handX, hands, side)
    }
  })
}

const HANDLE = { wide: 92, tall: 38 }
/** A gate handle from the front: a bar to hold on to, and a foot at each end with a screw in it. */
function handle(brush: Brush, x: number, y: number, [light, main, dark]: readonly [string, string, string]) {
  const { wide, tall } = HANDLE
  for (const foot of [0, wide - 24]) {
    outlined(brush, main, x + foot, y + 14, 24, tall - 14)
    box(brush, light, x + foot + 1, y + 15, 22, 2)
    box(brush, dark, x + foot + 1, y + tall - 5, 22, 4)
    roundThing(brush, steel.shade, x + foot + 7, y + 22, 9, 9)
    box(brush, PLUM, x + foot + 9, y + 26, 5, 1)
  }
  outlined(brush, main, x + 4, y, wide - 8, 18)
  box(brush, light, x + 6, y + 2, wide - 12, 3)
  box(brush, dark, x + 6, y + 14, wide - 12, 3)
  // The layers it was printed in.
  for (let layer = 7; layer < 14; layer += 2)
    box(brush, dark, x + 7, y + layer, wide - 14, 1)
}

const OLD = ['#C9B7A0', '#A8937A', '#7F6C58'] as const
const NEW = ['#7F97F2', '#4B6BE0', '#26389A'] as const

/** Where it broke, a good while ago: the end of it is worn smooth. */
export function paintHalfHandle() {
  return picture(48, HANDLE.tall, (brush) => {
    handle(brush, 0, 0, OLD)
    for (let row = 0; row < HANDLE.tall; row++)
      brush.clearRect(43 + [0, 1, 3, 2, 4, 2, 1, 3][row % 8]!, row, 20, 1)
    for (let row = 1; row < 17; row++)
      box(brush, PLUM, 42 + [0, 1, 3, 2, 4, 2, 1, 3][row % 8]!, row, 1, 1)
  })
}
export const paintNewHandle = () => picture(HANDLE.wide, HANDLE.tall, brush => handle(brush, 0, 0, NEW))

/** One of their arms, from the shoulder down to a cuff at this height. */
function heldOut(brush: Brush, x: number, y: number, side: -1 | 1) {
  for (let up = 0; up < y + 4; up++) {
    const wide = 32 + Math.floor(up / 4)
    const left = Math.round(x - wide / 2 + side * up * 0.42)
    const down = y - up
    box(brush, PLUM, left - 1, down, wide + 2, 1)
    box(brush, WOOL.main, left, down, wide, 1)
    box(brush, WOOL.dark, side < 0 ? left + wide - 5 : left, down, 5, 1)
    if (up % 4 < 2) {
      for (let stitch = up % 8 < 4 ? 2 : 6; stitch < wide - 2; stitch += 8)
        box(brush, up % 4 === 0 ? WOOL.light : WOOL.dark, left + stitch, down, 2, 1)
    }
  }
  outlined(brush, WOOL.dark, x - 19, y - 4, 38, 13)
  for (let rib = -16; rib < 17; rib += 4)
    box(brush, WOOL.main, x + rib, y - 3, 2, 11)
  box(brush, yellow.main, x + side * 7, y - 1, 6, 5)
}

/** Merrin’s jumper, near enough to see where it has been mended, and both hands held out under whatever is in them. */
export function paintHeldOut(width: number, height: number, x: number, y: number) {
  return picture(width, height, (brush) => {
    box(brush, WOOL.main, 0, 0, width, height)
    for (let row = 0; row < height; row += 4) {
      for (let across = row % 8 / 2; across < width; across += 8) {
        box(brush, WOOL.light, across, row, 2, 1)
        box(brush, WOOL.dark, across + 2, row + 1, 2, 1)
      }
    }
    for (let band = 0; band < 3; band++)
      box(brush, cream.shade, 0, 18 + band * 9, width, 4)
    for (const [patch, down, colour] of [[-12, -46, coral.shade], [40, 78, '#5F8F55']] as const) {
      box(brush, colour, x + patch, y + down, 22, 18)
      for (let stitch = 0; stitch < 22; stitch += 4) {
        box(brush, cream.main, x + patch + stitch, y + down - 1, 2, 1)
        box(brush, cream.main, x + patch + stitch, y + down + 18, 2, 1)
      }
    }
    // They are facing you, so the arms come down from either side of the picture.
    for (const side of [-1, 1] as const) {
      const palm = x + side * 28
      heldOut(brush, palm, y + 6, side)
      // Fingers first, so they come out from under the palm, and the long one is in the middle.
      for (const [finger, long] of [32, 37, 36, 28].entries()) {
        roundThing(brush, SKIN.main, palm + side * (18 - finger * 12) - 6, y + 28, 13, long)
        box(brush, SKIN.light, palm + side * (18 - finger * 12) - 3, y + 40, 4, long - 20)
      }
      roundThing(brush, SKIN.main, palm - 27, y + 4, 54, 38)
      oval(brush, SKIN.light, palm - 19, y + 10, 38, 18)
      line(brush, SKIN.dark, palm - 14, y + 27, palm + 14, y + 24)
      roundThing(brush, SKIN.main, palm + side * 22 - 7, y - 2, 14, 24)
    }
  })
}

/** Their thumbs, over the edge of it. */
export function paintThumbs(apart: number) {
  return picture(apart * 2 + 20, 20, (brush) => {
    for (const x of [0, apart * 2]) {
      roundThing(brush, SKIN.main, x, 0, 17, 18)
      oval(brush, SKIN.light, x + 4, 2, 8, 6)
    }
  })
}

export const LIST = { wide: 124, tall: 230 }
/** The list, in pencil. The first thing on it has been crossed off already. */
export function paintList() {
  return picture(LIST.wide, LIST.tall, (brush) => {
    outlined(brush, cream.main, 0, 0, LIST.wide, LIST.tall)
    box(brush, cream.light, 1, 1, LIST.wide - 2, 2)
    for (const fold of [76, 152]) {
      box(brush, cream.shade, 1, fold, LIST.wide - 2, 1)
      box(brush, cream.light, 1, fold + 1, LIST.wide - 2, 1)
    }
    for (let row = 0; row < 15; row++) {
      const y = 32 + row * 12
      outlined(brush, cream.light, 9, y, 8, 8)
      let x = 23
      for (let word = 0; word < 4 && x < LIST.wide - 22; word++) {
        const long = 9 + Math.floor(scatter(row, word, 831) * 17)
        for (let along = 0; along < Math.min(long, LIST.wide - 10 - x); along++)
          box(brush, iron.main, x + along, y + 4 + Math.round(Math.sin(along * 1.3 + row) * 1.4), 1, 1)
        x += long + 5
      }
      if (row === 0) {
        line(brush, coral.main, 7, y + 4, 11, y + 8, 2)
        line(brush, coral.main, 11, y + 8, 18, y - 2, 2)
        box(brush, coral.main, 22, y + 4, 78, 1)
      }
    }
    // Over the page.
    for (let corner = 0; corner < 16; corner++) {
      box(brush, corner === 15 ? PLUM : cream.shade, LIST.wide - 17 + corner, LIST.tall - 2 - corner, 16 - corner, 1)
      brush.clearRect(LIST.wide - corner, LIST.tall - 16 + corner, corner, 1)
    }
  })
}
