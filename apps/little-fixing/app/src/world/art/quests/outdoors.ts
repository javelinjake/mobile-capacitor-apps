import type { Brush } from '../paint'
import { line, oval, roundThing } from '../kit/shapes'
import { paintMarrow } from '../kit/vegetables'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, stamp, TEAL, YELLOW } from '../paint'
import { bigWords } from './bits'

/** What the side quests leave at the station, on the allotments and on the pier. */

/** The grass they stand on, over the top of the old white stones. */
function mound(brush: Brush, y: number, wide: number, tall: number) {
  // The colours of any other grass, so that it goes brown and white when they do.
  oval(brush, '#4F9A4A', 0, y, wide, tall)
  oval(brush, '#6DB85C', 1, y, wide - 2, tall - 3)
  for (let blade = 6; blade < wide - 6; blade += 11)
    box(brush, '#93D67D', blade, y + 4 + (blade * 3) % (tall - 9), 2, 1)
}

/** Under the signals, 104 by 42. The stones, one of them mostly moss, with an old photograph in a jar. Then letters you can read from the bend. */
export function paintPlatformLetters(look: 'broken' | 'hello' | 'stay') {
  return picture(104, 42, (brush) => {
    if (look === 'broken') {
      // The third letter has gone green, and there is a jam jar by the last.
      for (const [x, y] of [[41, 10], [41, 16], [42, 22], [46, 27]] as const) {
        box(brush, '#4C9E55', x, y, 5, 4)
        box(brush, '#8BDB7C', x + 1, y, 3, 1)
      }
      outlined(brush, '#BFE6F7', 89, 22, 9, 12)
      box(brush, '#98A1B3', 89, 21, 9, 3)
      box(brush, CREAM, 91, 26, 5, 6)
      box(brush, '#48B06E', 91, 30, 5, 2)
      return
    }
    // Turf over the old stones, so that there is only one thing to read. No higher than they were: there are pumpkins behind it.
    box(brush, '#79C267', 3, 9, 86, 26)
    mound(brush, 14, 104, 27)
    if (look === 'hello') {
      for (const post of [12, 28, 43, 57, 74])
        box(brush, '#7A4A33', post, 28, 2, 8)
      bigWords(brush, 'HELLO', 6, 5, 4)
      flag(brush, 87, CORAL)
      flag(brush, 96, YELLOW)
      return
    }
    for (const post of [10, 34, 56, 72])
      box(brush, '#7A4A33', post, 24, 2, 8)
    bigWords(brush, 'STAY A BIT', 5, 11, 2)
    // A tray, for anybody who does.
    outlined(brush, '#A2683A', 77, 29, 22, 4)
    outlined(brush, '#4F8FCB', 79, 21, 10, 9)
    box(brush, '#8FC2EA', 80, 22, 2, 6)
    box(brush, PLUM, 82, 19, 3, 2)
    box(brush, PLUM, 88, 23, 3, 2)
    outlined(brush, CREAM, 92, 24, 6, 6)
  })
}

function flag(brush: Brush, x: number, colour: string) {
  box(brush, PLUM, x, 10, 1, 24)
  outlined(brush, colour, x, colour === YELLOW ? 13 : 9, 8, 6)
}

/** On a hook on the lamp post, 20 by 40 down to the ground. After that the hook has nothing on it but what it left behind. */
export function paintWatch(look: 'broken' | 'mended' | 'right' | 'early') {
  return picture(20, 40, (brush) => {
    outlined(brush, '#E9B13F', 7, 1, 13, 3)
    box(brush, PLUM, 8, 3, 2, 3)
    if (look === 'broken' || look === 'mended') {
      box(brush, PLUM, 7, 5, 4, 18)
      box(brush, '#7A4A33', 8, 6, 2, 16)
      if (look === 'mended')
        outlined(brush, YELLOW, 6, 19, 6, 4)
      roundThing(brush, '#C9CED8', 3, 8, 12, 12)
      roundThing(brush, CREAM, 5, 10, 8, 8)
      box(brush, PLUM, 8, 12, 1, 3)
      box(brush, PLUM, 9, 14, 2, 1)
      return
    }
    if (look === 'right') {
      // On time, with nobody else there yet. He has made tea.
      shade(brush, 3, 37, 14, 3)
      outlined(brush, '#4F6FD0', 0, 27, 8, 12)
      box(brush, '#8FA3E8', 1, 28, 1, 10)
      outlined(brush, CREAM, 0, 25, 8, 4)
      outlined(brush, CREAM, 9, 32, 7, 7)
      box(brush, '#8A5A3C', 10, 33, 5, 1)
      box(brush, PLUM, 16, 34, 2, 3)
      for (const [x, y] of [[11, 28], [13, 26], [11, 23]] as const)
        box(brush, '#FFFFFF', x, y, 1, 2)
      return
    }
    // “Five fast, always. Don’t tell him.”
    outlined(brush, CREAM, 1, 6, 15, 16)
    box(brush, CORAL, 8, 5, 2, 3)
    for (const row of [10, 12, 14])
      box(brush, '#8B83B0', 3, row, row === 14 ? 6 : 11, 1)
    line(brush, CORAL, 10, 19, 13, 16)
  })
}

const OWL = [
  '.b........b.',
  '.bbbbbbbbbb.',
  'bbYYYbbYYYbb',
  'bYYKYbbYKYYb',
  'bYYKYbbYKYYb',
  'bbYYYOOYYYbb',
  '.bbbbOObbbb.',
  '..bLLLLLLb..',
]
const FEATHERS = { b: '#A2683A', Y: YELLOW, K: PLUM, O: '#E8641C', L: '#F6E7C8' }

/** Two round eyes in the dark of the hive shed, 14 by 8. Every so often there are none. */
export function paintEyes() {
  return picture(14, 8, (brush) => {
    box(brush, '#1E1A2E', 0, 0, 14, 8)
    for (const x of [1, 8]) {
      outlined(brush, YELLOW, x, 1, 5, 5)
      box(brush, PLUM, x + 2, 2, 1, 3)
    }
  })
}

/** Up a pole, 28 by 54. No front on it, or a front with a round door: looking off at the moor with a glove hung out to dry, or at the hives with somebody in. */
export function paintOwlBox(look: 'broken' | 'moor' | 'bees', isBlinking = false) {
  return picture(28, 54, (brush) => {
    shade(brush, 6, 51, 16, 3)
    box(brush, PLUM, 11, 24, 6, 29)
    box(brush, '#8A5A3C', 12, 24, 4, 28)
    box(brush, '#B87A52', 12, 24, 1, 28)
    outlined(brush, '#7A4A33', 3, 6, 22, 22)
    box(brush, '#1E1A2E', 5, 8, 18, 17)
    if (look !== 'broken') {
      outlined(brush, '#D6995E', 3, 6, 22, 22)
      box(brush, '#E9B479', 4, 7, 20, 1)
      for (const plank of [13, 20])
        box(brush, '#A2683A', 4, plank, 20, 1)
    }
    if (look === 'moor') {
      // Its door is round the side, and it has gone to work.
      roundThing(brush, '#1E1A2E', 1, 11, 6, 11)
      outlined(brush, '#6E4530', 0, 21, 5, 3)
      box(brush, PLUM, 15, 12, 1, 2)
      outlined(brush, CORAL, 12, 14, 8, 10)
      for (const finger of [13, 15, 17])
        box(brush, CORAL, finger, 23, 1, 3)
      box(brush, '#F78E7C', 13, 15, 6, 2)
    }
    if (look === 'bees') {
      roundThing(brush, '#1E1A2E', 6, 8, 16, 16)
      stamp(brush, isBlinking ? OWL.map(row => row.replace(/[YK]/g, 'b')) : OWL, FEATHERS, 8, 13)
      outlined(brush, '#6E4530', 8, 23, 12, 3)
    }
    // The roof.
    outlined(brush, TEAL, 0, 2, 28, 6)
    box(brush, '#48BDAA', 1, 3, 26, 1)
  })
}

/** Two of the nineteen seconds, and the one first with its back to you. 40 by 15, propped along the front of the shed. */
export function paintCertificates() {
  return picture(40, 15, (brush) => {
    outlined(brush, '#A2683A', 26, 1, 13, 12)
    box(brush, '#C98D55', 28, 3, 9, 8)
    line(brush, CREAM, 28, 5, 32, 3, 1)
    line(brush, CREAM, 32, 3, 36, 5, 1)
    for (const x of [0, 13]) {
      outlined(brush, '#D6995E', x, 1, 13, 12)
      box(brush, CREAM, x + 2, 3, 9, 8)
      box(brush, '#8B83B0', x + 3, 4, 7, 1)
      box(brush, '#8B83B0', x + 4, 6, 5, 1)
      roundThing(brush, '#4F6FD0', x + 6, 7, 5, 5)
    }
    shade(brush, 1, 13, 37, 2)
  })
}

/** Where the marrows are judged, 40 by 36. A very stretchy bit of string, or callipers: a fair pair, or a kind one. */
export function paintJudgingTable(look: 'broken' | 'fair' | 'inch') {
  return picture(40, 36, (brush) => {
    shade(brush, 4, 33, 32, 3)
    for (const leg of [6, 29])
      outlined(brush, '#6E4530', leg, 26, 5, 8)
    outlined(brush, CREAM, 2, 17, 36, 13)
    for (let stripe = 4; stripe < 36; stripe += 6)
      box(brush, '#8FD6CC', stripe, 18, 3, 11)
    box(brush, PLUM, 2, 23, 36, 1)
    rosette(brush, 29, 23)
    if (look === 'broken') {
      line(brush, CORAL, 7, 15, 14, 19, 2)
      line(brush, CORAL, 14, 19, 22, 14, 2)
      return
    }
    const wide = look === 'fair' ? 18 : 32
    const left = 20 - wide / 2
    const marrow = paintMarrow(false)
    brush.drawImage(marrow, 0, 0, marrow.width, marrow.height, left + 2, look === 'fair' ? 10 : 4, wide - 4, look === 'fair' ? 10 : 17)
    // The jaws, and the beam over the top.
    const top = look === 'fair' ? 5 : 0
    outlined(brush, '#4B6BE0', left - 2, top, wide + 4, 5)
    outlined(brush, '#4B6BE0', left - 2, top, 4, 18 - top)
    outlined(brush, '#4B6BE0', left + wide - 2, top, 4, 18 - top)
    box(brush, '#A9B9F8', left - 1, top + 1, wide + 2, 1)
    if (look === 'inch')
      box(brush, YELLOW, left + wide - 7, top + 1, 4, 3)
  })
}

function rosette(brush: Brush, x: number, y: number) {
  box(brush, CORAL, x, y + 5, 2, 5)
  box(brush, CORAL, x + 4, y + 5, 2, 5)
  roundThing(brush, CORAL, x - 1, y - 1, 8, 8)
  box(brush, CREAM, x + 2, y + 2, 2, 2)
}

/** Stuck under a bench with a toffee, 16 by 12. */
export function paintToffeeTin() {
  return picture(16, 12, (brush) => {
    shade(brush, 1, 9, 14, 3)
    outlined(brush, '#A03A50', 0, 1, 13, 9)
    box(brush, '#CE5C64', 1, 2, 11, 2)
    box(brush, YELLOW, 4, 5, 5, 3)
    outlined(brush, '#C98622', 11, 5, 5, 5)
  })
}

const DUCK = ['..YY...', '..KYOO.', '..YYO..', 'YYYYYY.', 'YYYyYY.', '.YYYY..']

/** Twelve cards in a rack, 22 by 30, with one gap. The last is the slow one, with a moon on it, or the one for Gerald. */
export function paintOrganCards(look: 'broken' | 'slow' | 'silly') {
  return picture(22, 30, (brush) => {
    shade(brush, 1, 27, 20, 3)
    outlined(brush, '#7A4A33', 0, 9, 22, 20)
    box(brush, '#9C6242', 1, 10, 20, 1)
    for (let index = 0; index < 5; index++) {
      const isGap = index === 3
      if (isGap && look === 'broken') {
        box(brush, '#1E1A2E', 2 + index * 4, 13, 3, 13)
        continue
      }
      box(brush, isGap ? look === 'slow' ? '#4F6FD0' : YELLOW : '#F6E7C8', 2 + index * 4, 12, 3, 14)
      for (const hole of [14, 17, 21])
        box(brush, PLUM, 2 + index * 4 + (index + hole) % 3, hole, 1, 1)
    }
    if (look === 'slow') {
      outlined(brush, '#33456E', 9, 0, 12, 12)
      roundThing(brush, '#FFE9A8', 11, 2, 7, 7)
      box(brush, '#33456E', 15, 2, 3, 4)
    }
    if (look === 'silly') {
      stamp(brush, DUCK, { Y: PLUM, K: PLUM, O: PLUM, y: PLUM }, 7, 4)
      stamp(brush, DUCK, { Y: PLUM, K: PLUM, O: PLUM, y: PLUM }, 9, 4)
      stamp(brush, DUCK, { Y: PLUM, K: PLUM, O: PLUM, y: PLUM }, 8, 3)
      stamp(brush, DUCK, { Y: PLUM, K: PLUM, O: PLUM, y: PLUM }, 8, 5)
      stamp(brush, DUCK, { Y: YELLOW, K: PLUM, O: '#E8641C', y: '#C98622' }, 8, 4)
    }
  })
}
