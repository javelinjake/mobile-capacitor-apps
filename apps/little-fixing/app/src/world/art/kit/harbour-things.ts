import type { Brush } from '../paint'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter, shade, YELLOW } from '../paint'
import { hangs, line, oval, roundThing } from './shapes'

/** What stands about on the quay and the pier, and what floats beside it. Every one is a sprite with its feet on the bottom row. */

const LANTERNS = [YELLOW, CORAL, '#FFF3DC', '#48BDAA']
const APART = 22

/** Lantern by lantern along a cable: where the cable is above it. */
function eachLantern(width: number, sag: number, put: (x: number, y: number, index: number) => void) {
  const count = Math.max(1, Math.floor((width - 12) / APART))
  const from = Math.round((width - (count - 1) * APART) / 2)
  for (let index = 0; index < count; index++)
    put(from + index * APART, 1 + hangs((from + index * APART) / width, sag), index)
}

/** How tall a string of lanterns is. */
export const lanternsTall = (sag: number) => sag + 15

/**
 * Lanterns on a cable, for the `over` layer: any width, `lanternsTall(sag)` tall, the cable’s two ends at the top corners. With
 * `isUp` false the clips are missing: a bare cable, and `paintFallenLanterns` goes on the ground.
 */
export function paintLanterns(width: number, sag = 8, isUp = true) {
  return picture(width, lanternsTall(sag), (brush) => {
    for (let x = 0; x < width; x++)
      box(brush, PLUM, x, hangs(x / width, sag), 1, 1)
    if (!isUp)
      return
    eachLantern(width, sag, (x, y, index) => {
      const colour = LANTERNS[index % LANTERNS.length]!
      box(brush, PLUM, x, y, 1, 3)
      lantern(brush, x - 4, y + 2, colour)
    })
  })
}

/** 9 by 11: a paper lantern with a cap at each end. */
function lantern(brush: Brush, x: number, y: number, colour: string) {
  roundThing(brush, colour, x, y + 1, 9, 9)
  box(brush, 'rgba(255, 255, 255, 0.5)', x + 2, y + 3, 2, 3)
  box(brush, 'rgba(32, 18, 58, 0.18)', x + 6, y + 3, 1, 5)
  box(brush, 'rgba(32, 18, 58, 0.18)', x + 2, y + 7, 5, 1)
  box(brush, PLUM, x + 3, y, 3, 2)
  box(brush, PLUM, x + 3, y + 9, 3, 2)
}

/** The same string alight, for a sprite with `isLit`: the same width and sag, and only the lanterns. */
export function paintLanternsLit(width: number, sag = 8) {
  return picture(width, lanternsTall(sag), brush => eachLantern(width, sag, (x, y, index) => {
    oval(brush, ['#FFD98A', '#FF9A7A', '#FFF3C4', '#9BE6D4'][index % 4]!, x - 3, y + 4, 7, 7)
    box(brush, '#FFFBE8', x - 2, y + 5, 3, 3)
  }))
}

/** Three of them in a heap on the ground, 26 by 15, waiting for clips. */
export function paintFallenLanterns() {
  return picture(26, 15, (brush) => {
    shade(brush, 1, 12, 24, 3)
    line(brush, PLUM, 0, 12, 25, 9)
    lantern(brush, 8, 0, LANTERNS[1]!)
    lantern(brush, 1, 4, LANTERNS[0]!)
    lantern(brush, 16, 4, LANTERNS[3]!)
  })
}

/** An iron bollard, 13 by 15, with a rope round it or without. */
export function paintBollard(hasRope = false) {
  return picture(13, 15, (brush) => {
    shade(brush, 0, 12, 13, 3)
    outlined(brush, '#33456E', 1, 11, 11, 4)
    outlined(brush, '#33456E', 3, 4, 7, 9)
    box(brush, '#4F6FA8', 4, 5, 2, 7)
    outlined(brush, '#4A5A80', 1, 0, 11, 6)
    box(brush, '#8FAEDC', 3, 1, 4, 1)
    if (hasRope) {
      outlined(brush, '#D9B47C', 2, 7, 9, 5)
      box(brush, '#A98A66', 3, 9, 7, 1)
    }
  })
}

/** A barrel, 15 by 20. */
export function paintBarrel(top: 'lid' | 'fish' | 'water' = 'lid') {
  return picture(15, 20, (brush) => {
    shade(brush, 0, 17, 15, 3)
    outlined(brush, '#A2683A', 1, 2, 13, 18)
    outlined(brush, '#A2683A', 0, 5, 15, 12)
    box(brush, '#A2683A', 1, 6, 13, 10)
    box(brush, '#C98B56', 2, 6, 3, 11)
    box(brush, '#7A4A2B', 11, 6, 2, 11)
    for (const hoop of [7, 14]) {
      box(brush, '#4A5A80', 1, hoop, 13, 2)
      box(brush, '#8FAEDC', 3, hoop, 3, 1)
    }
    roundThing(brush, top === 'lid' ? '#D6995E' : top === 'water' ? '#6FA9C9' : '#5C93B3', 1, 0, 13, 6)
    if (top === 'lid')
      box(brush, '#A2683A', 4, 3, 7, 1)
    if (top === 'fish') {
      box(brush, '#C9D3DF', 3, 2, 5, 2)
      box(brush, '#E9EEF4', 7, 1, 4, 2)
      box(brush, PLUM, 4, 2, 1, 1)
    }
  })
}

/** A wooden crate for out of doors, 18 by 18: shut, empty, or with fish or apples in it. */
export function paintQuayCrate(inside: 'shut' | 'empty' | 'fish' | 'apples' = 'shut') {
  return picture(18, 18, (brush) => {
    shade(brush, 0, 15, 18, 3)
    outlined(brush, '#C99A5B', 0, 0, 18, 18)
    if (inside === 'shut') {
      box(brush, '#E3B878', 1, 1, 16, 6)
      box(brush, '#A2784A', 1, 4, 16, 1)
    }
    else {
      box(brush, '#5B3426', 2, 2, 14, 6)
      const [face, light] = inside === 'fish' ? ['#A9C4DC', '#EAF8FA'] : [CORAL, '#FF9A86']
      const count = inside === 'empty' ? 0 : 4
      for (let item = 0; item < count; item++) {
        box(brush, face!, 2 + item * 4, 3 - (item % 2), 3, 5)
        box(brush, light!, 2 + item * 4, 3 - (item % 2), 2, 1)
      }
    }
    box(brush, PLUM, 1, 7, 16, 1)
    for (const slat of [8, 13]) {
      box(brush, '#C99A5B', 1, slat, 16, 4)
      box(brush, '#E3B878', 1, slat, 16, 1)
      box(brush, '#7A5531', 1, slat + 4, 16, 1)
    }
    for (const side of [2, 14]) {
      box(brush, '#A2784A', side, 8, 2, 9)
      box(brush, PLUM, side, 9, 1, 1)
      box(brush, PLUM, side, 14, 1, 1)
    }
  })
}

/** A lobster pot, 24 by 17: hoops, net, and nobody in. */
export function paintLobsterPot() {
  return picture(24, 17, (brush) => {
    shade(brush, 0, 14, 24, 3)
    for (const [inset, top] of [[4, 0], [2, 1], [1, 3], [0, 5]] as const)
      box(brush, PLUM, inset, top, 24 - inset * 2, 15 - top)
    for (const [inset, top] of [[4, 1], [2, 2], [1, 4]] as const)
      box(brush, '#33284A', inset + 1, top, 22 - inset * 2, 12 - top)
    // The net, with the dark inside showing through.
    for (let y = 1; y < 13; y++) {
      for (let x = 2; x < 22; x++) {
        const isInside = y > 3 || (y > 1 && x > 3 && x < 20) || (x > 4 && x < 19)
        if (isInside && ((x + y) % 4 === 0 || (x - y + 40) % 4 === 0))
          box(brush, y < 5 ? '#A8D3C8' : '#6FA99E', x, y, 1, 1)
      }
    }
    for (const hoop of [1, 11, 21]) {
      const top = hoop === 11 ? 1 : 4
      box(brush, PLUM, hoop - 1, top, 4, 13 - top)
      box(brush, '#C99A5B', hoop, top, 2, 13 - top)
      box(brush, '#E3B878', hoop, top, 1, 13 - top)
    }
    outlined(brush, '#A2683A', 0, 12, 24, 5)
    box(brush, '#D6995E', 1, 13, 22, 1)
  })
}

/** A coil of rope, 18 by 11, its end trailing off to the right. */
export function paintRopeCoil() {
  return picture(18, 11, (brush) => {
    shade(brush, 0, 8, 17, 3)
    box(brush, PLUM, 12, 8, 6, 3)
    box(brush, '#D9B47C', 12, 9, 5, 1)
    roundThing(brush, '#D9B47C', 0, 2, 15, 9)
    roundThing(brush, '#EBCF9E', 0, 0, 15, 8)
    for (const [x, y] of [[2, 3], [5, 5], [9, 5], [12, 3], [3, 8], [7, 9], [11, 8]] as const)
      box(brush, '#A98A66', x, y, 2, 1)
    roundThing(brush, '#5B3426', 4, 2, 7, 4)
  })
}

export interface BoatLook {
  /** The hull, and the shade under it. */
  hull?: 'red' | 'green' | 'blue' | 'yellow'
  /** With a cabin and a mast, or open with two seats in it. */
  kind?: 'fishing' | 'rowing'
}

const HULLS = {
  red: [CORAL, '#B23F3A', '#FF9A86'],
  green: ['#2B8C7E', '#1E6B62', '#48BDAA'],
  blue: ['#4F6FD0', '#33459A', '#8FA3E8'],
  yellow: [YELLOW, '#C98622', '#FFD877'],
} as const

/** A boat side on, bow to the right, for the water: 52 by 42 fishing, 38 by 16 rowing. The bottom row is where it sits in the water. */
export function paintBoat({ hull = 'red', kind = 'fishing' }: BoatLook = {}) {
  const isFishing = kind === 'fishing'
  const [width, height, deep] = isFishing ? [52, 42, 17] : [38, 16, 11]
  const [face, dark, light] = HULLS[hull]
  return picture(width, height, (brush) => {
    const top = height - deep - 1
    if (isFishing)
      cabin(brush, top)
    for (let row = 0; row < deep; row++) {
      // Steep at the stern, longer at the bow.
      const stern = Math.floor(row / 4) + (row > 3 ? 1 : 0)
      const bow = Math.floor(row / 2) + (row > deep - 4 ? 1 : 0)
      const wide = width - stern - bow
      box(brush, PLUM, stern, top + row, wide, 1)
      if (row > 0)
        box(brush, row < 3 ? CREAM : row === 3 ? light : row > deep * 0.66 ? dark : face, stern + 1, top + row, wide - 2, 1)
    }
    box(brush, PLUM, Math.floor(deep / 4) + 1, height - 2, width - Math.floor(deep * 0.8) - 1, 1)
    box(brush, 'rgba(216, 243, 248, 0.9)', 1, height - 1, width - 6, 1)
    if (isFishing) {
      for (const porthole of [10, 40])
        roundThing(brush, '#8E8598', porthole, top + 5, 5, 5)
      return
    }
    for (const seat of [8, 21]) {
      box(brush, '#7A4A2B', seat, top - 1, 7, 2)
      box(brush, '#D6995E', seat, top - 1, 7, 1)
    }
    line(brush, PLUM, 3, top - 1, 17, top + 5, 2)
    line(brush, '#E9B479', 3, top - 1, 16, top + 4)
  })
}

function cabin(brush: Brush, deck: number) {
  outlined(brush, '#7A4A33', 27, 0, 4, deck + 2)
  box(brush, '#9C6242', 28, 1, 1, deck)
  line(brush, PLUM, 30, 2, 48, deck)
  outlined(brush, CREAM, 11, deck - 12, 18, 14)
  box(brush, '#D8C9AC', 25, deck - 10, 3, 11)
  outlined(brush, '#33456E', 9, deck - 14, 21, 4)
  box(brush, '#4F6FA8', 10, deck - 13, 19, 1)
  outlined(brush, '#6FA9C9', 13, deck - 9, 9, 7)
  box(brush, '#A9D6E8', 14, deck - 8, 4, 2)
}

/** The boat’s window alight, for a sprite with `isLit` in the same place as the boat: 52 by 42. */
export function paintBoatLit() {
  return picture(52, 42, (brush) => {
    box(brush, '#FFD98A', 14, 16, 7, 5)
    box(brush, '#FFF3C4', 14, 16, 4, 3)
  })
}

/** A lifebelt on its post, 16 by 26. */
export function paintLifebelt() {
  return picture(16, 26, (brush) => {
    shade(brush, 2, 23, 12, 3)
    roundThing(brush, CORAL, 0, 0, 16, 16)
    for (const [x, y, width, height] of [[6, 1, 4, 4], [6, 11, 4, 4], [1, 6, 4, 4], [11, 6, 4, 4]] as const)
      box(brush, CREAM, x, y, width, height)
    oval(brush, PLUM, 4, 4, 8, 8)
    brush.clearRect(5, 5, 6, 6)
    // The post, through the hole and below.
    outlined(brush, '#A2683A', 6, 14, 5, 12)
    box(brush, '#A2683A', 6, 5, 4, 6)
    box(brush, '#D6995E', 7, 15, 1, 10)
    box(brush, '#D6995E', 7, 5, 1, 6)
  })
}

/** Nets hung up to dry, 34 by 26, with floats along the top: any number of `floats` from 0 to 5. */
export function paintNets(floats = 5) {
  return picture(34, 26, (brush) => {
    shade(brush, 0, 23, 34, 3)
    for (const pole of [0, 30])
      outlined(brush, '#8A6B4A', pole, 0, 4, 26)
    outlined(brush, '#8A6B4A', 0, 3, 34, 4)
    for (let x = 4; x < 30; x++) {
      const long = 13 + Math.floor(scatter(Math.floor(x / 5), 1, 251) * 6)
      for (let y = 6; y < 6 + long; y++) {
        if ((x + y) % 4 === 0 || (x - y + 40) % 4 === 0)
          box(brush, y > 4 + long ? '#1E6B62' : '#2B8C7E', x, y, 1, 1)
      }
    }
    for (let index = 0; index < floats; index++)
      roundThing(brush, index % 2 === 0 ? CORAL : YELLOW, 4 + index * 5, 5, 6, 6)
  })
}
