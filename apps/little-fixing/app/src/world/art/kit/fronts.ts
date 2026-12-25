import type { Brush } from '../paint'
import type { Front } from './buildings'
import { box, CORAL, outlined, PLUM, YELLOW } from '../paint'
import { wordsWide } from './letters'
import { door } from './openings'
import { roundThing } from './shapes'
import { ironSign, lightsSign, lightsSignLit, PAINTS } from './signs'
import { TIN, tinWall } from './walls'

/**
 * The village’s buildings, each written down as a `Front`. Change what you like: `{ ...cottage(), wall: 'mint' }`. Sizes are
 * the wall’s width, then the height of all of it with its roof and chimney; a roof sticks out 4 more at each side. Doors are 20
 * wide with their frames, and how far along is to the left of the frame.
 */

/** Len’s: one floor and a steep red roof. 80 across, 93 tall. The door is 14 along. */
export function cottage(): Front {
  return {
    width: 80,
    height: 48,
    wall: 'blue',
    finish: 'painted',
    foot: 'stone',
    roof: { colour: 'red', deep: 36, lean: 9 },
    windows: [{ x: 46, y: 16, width: 20, height: 16, hasFlowers: true }],
    doors: [{ x: 14, colour: PAINTS.green, hasStep: true }],
    chimneys: [56],
  }
}

/** Three floors, two flats on each, under a low slate roof. 112 across, 132 tall. The door is in the middle, 46 along. */
export function flats(): Front {
  return {
    width: 112,
    height: 110,
    wall: 'peach',
    finish: 'painted',
    foot: 'stone',
    roof: { kind: 'slates', colour: 'slate', deep: 22, lean: 5 },
    bands: [35, 71],
    windows: [
      ...[10, 78].flatMap(x => [9, 46].map(y => ({ x, y, width: 24, height: 18, panes: [3, 1] as [number, number], curtains: y === 9 ? PAINTS.coral : PAINTS.blue }))),
      ...[9, 46].map(y => ({ x: 49, y, width: 14, height: 18, panes: [1, 2] as [number, number] })),
      ...[10, 78].map(x => ({ x, y: 80, width: 24, height: 18, panes: [3, 1] as [number, number] })),
    ],
    doors: [{ x: 46, colour: PAINTS.plum, isGlazed: true, hasStep: true }],
    pipes: [4],
    more: (brush, x, y) => doorbells(brush, x + 68, y + 88),
  }
}

/** Six of them, 5 by 9. Dev’s is the one with the light on. */
function doorbells(brush: Brush, x: number, y: number) {
  box(brush, '#A9B4C2', x, y, 5, 9)
  for (let bell = 0; bell < 6; bell++)
    box(brush, bell === 3 ? '#FFE08A' : '#5A5280', x + 1 + (bell % 2) * 2, y + 1 + Math.floor(bell / 2) * 3, 1, 1)
}

/** A shop with a window, an awning and a flat upstairs. 96 across, 100 tall. The door is 70 along. */
export function shop(words = 'To let', colour: string = PAINTS.teal, ink = colour === PAINTS.yellow ? '#5B3426' : '#FFFFFF'): Front {
  return {
    width: 96,
    height: 76,
    wall: 'lilac',
    finish: 'painted',
    foot: 'dark',
    roof: { colour: 'blue', deep: 24, lean: 6 },
    windows: [{ x: 14, y: 8 }, { x: 40, y: 8 }, { x: 66, y: 8 }],
    fascias: [{ x: 4, y: 29, width: 88, words, board: colour, ink }],
    shopWindows: [{ x: 6, y: 42, width: 58 }],
    awnings: [{ x: 5, y: 39, width: 60, colour }],
    doors: [{ x: 70, colour, isGlazed: true }],
  }
}

/** The post office: cream, with a blue awning and somewhere to put your letters. 88 across, 101 tall. The door is 46 along. */
export function postOffice(letterbox: 'flap' | 'gap' = 'flap'): Front {
  return {
    width: 88,
    height: 60,
    wall: 'cream',
    finish: 'painted',
    foot: 'stone',
    roof: { colour: 'brown', deep: 32, lean: 8 },
    fascias: [{ x: 12, y: 5, width: 64, words: 'Post office', board: PAINTS.blue }],
    windows: [{ x: 10, y: 28, width: 24, height: 18, panes: [3, 1], hasFlowers: true }],
    awnings: [{ x: 5, y: 17, width: 34, colour: PAINTS.blue, deep: 11 }],
    doors: [{ x: 46, colour: PAINTS.blue, letterbox, hasStep: true }],
    hanging: [{ x: 68, y: 22, what: 'letter' }],
    chimneys: [62],
  }
}

/** The Chipped Mug: mint and green, with cakes in the window. 104 across, 109 tall. The door is 14 along. */
export function cafe(): Front {
  return {
    width: 104,
    height: 74,
    wall: 'mint',
    finish: 'painted',
    foot: 'dark',
    roof: { colour: 'green', deep: 26, lean: 6 },
    windows: [18, 44].map(x => ({ x, y: 7, curtains: PAINTS.coral })),
    fascias: [{ x: 14, y: 27, width: 76, words: 'The chipped mug', board: '#FFF3DC', ink: '#B23F3A' }],
    shopWindows: [{ x: 40, y: 42, width: 58, height: 26, frame: '#1E6B62', goods: cakes }],
    awnings: [{ x: 39, y: 38, width: 58, colour: CORAL, deep: 13 }],
    doors: [{ x: 14, colour: CORAL, isGlazed: true }],
    hanging: [{ x: 76, y: 5, what: 'mug' }],
    chimneys: [14],
  }
}

/** Cakes on stands and a pot of tea, along the bottom of a window. */
function cakes(brush: Brush, x: number, y: number, width: number) {
  box(brush, '#A2683A', x, y - 3, width, 3)
  box(brush, '#D6995E', x, y - 3, width, 1)
  for (let stand = 0; stand * 13 + 10 < width; stand++) {
    const left = x + 3 + stand * 13
    box(brush, '#FFF8EA', left, y - 5, 9, 1)
    box(brush, '#FFF8EA', left + 4, y - 4, 1, 1)
    if (stand % 2 === 0) {
      box(brush, '#E9A6B4', left + 1, y - 10, 7, 5)
      box(brush, '#FFFFFF', left + 1, y - 10, 7, 2)
      box(brush, CORAL, left + 4, y - 11, 1, 1)
    }
    else {
      box(brush, '#C98B56', left + 1, y - 8, 3, 3)
      box(brush, '#C98B56', left + 5, y - 8, 3, 3)
      box(brush, YELLOW, left + 1, y - 9, 3, 1)
      box(brush, '#E9A6B4', left + 5, y - 9, 3, 1)
    }
  }
}

/** Dov’s: boarded, with an anchor over the door and floats on the wall. 112 across, 96 tall. The door is 78 along. */
export function chandlery(words = 'Chandlery'): Front {
  return {
    width: 112,
    height: 66,
    wall: 'blue',
    finish: 'boards',
    foot: 'dark',
    roof: { kind: 'slates', colour: 'slate', deep: 30, lean: 7 },
    fascias: [{ x: 10, y: 6, width: 60, words, board: PAINTS.navy }],
    shopWindows: [{ x: 8, y: 26, width: 60, height: 30, frame: '#33456E', goods: tackle }],
    doors: [{ x: 78, colour: PAINTS.navy, isGlazed: true, hasStep: true }],
    hanging: [{ x: 80, y: 10, what: 'anchor' }],
    more: (brush, x, y) => {
      for (const [index, float] of [CORAL, YELLOW, '#FFF3DC'].entries()) {
        box(brush, '#8A6B4A', x + 103, y + 22 + index * 9, 1, 4)
        roundThing(brush, float, x + 100, y + 24 + index * 9, 8, 8)
      }
    },
  }
}

/** Rope, a lamp and a tin of paint, along the bottom of a window. */
function tackle(brush: Brush, x: number, y: number, width: number) {
  box(brush, '#A2683A', x, y - 2, width, 2)
  roundThing(brush, '#D9B47C', x + 4, y - 11, 13, 10)
  box(brush, '#8A6B4A', x + 9, y - 7, 3, 2)
  outlined(brush, YELLOW, x + 22, y - 12, 8, 11)
  box(brush, '#FFF3C4', x + 24, y - 9, 4, 5)
  outlined(brush, CORAL, x + 35, y - 8, 9, 7)
  outlined(brush, '#48BDAA', x + 43, y - 8, 9, 7)
  outlined(brush, '#FFF3DC', x + 39, y - 14, 9, 7)
}

/** The old works, dark brick with tall windows, as many as fit: one for each 30 of the width past 72. 118 tall. The big yellow door is 40 wide, 14 along. */
export function works(width = 240, state: 'broken' | 'shut' | 'lit' = 'broken'): Front {
  return {
    width,
    height: 92,
    wall: 'works',
    foot: 'dark',
    roof: { kind: 'tin', deep: 26, lean: 5 },
    bands: [28],
    windows: Array.from({ length: Math.floor((width - 72) / 30) }, (_, index) => ({ x: 70 + index * 30, y: 38, width: 20, height: 40, panes: [3, 6] as [number, number], state: state === 'broken' && index % 3 === 1 ? 'shut' as const : state })),
    pipes: [62, width - 6],
    more: (brush, x, y) => {
      ironSign(brush, x + 66, y + 7, 'Marlow Fixings')
      rollerDoor(brush, x + 14, y + 51, false)
      // A brick arch over each window.
      for (let arch = 70; arch + 20 < width; arch += 30) {
        box(brush, '#6E3A38', x + arch - 1, y + 34, 22, 1)
        box(brush, '#A5635A', x + arch - 1, y + 35, 22, 3)
        for (let brick = 0; brick < 22; brick += 4)
          box(brush, '#6E3A38', x + arch - 1 + brick, y + 35, 1, 3)
      }
    },
  }
}

/** The works’ door, 40 by 40: slats that roll up, or open on the dark. */
export function rollerDoor(brush: Brush, x: number, y: number, isOpen: boolean) {
  box(brush, PLUM, x, y, 40, 40)
  box(brush, isOpen ? '#33284A' : YELLOW, x + 2, y + 2, 36, 38)
  const slats = isOpen ? 7 : 38
  box(brush, YELLOW, x + 2, y + 2, 36, slats)
  for (let slat = 4; slat < slats; slat += 5) {
    box(brush, '#C98622', x + 2, y + slat, 36, 2)
    box(brush, '#FFD877', x + 2, y + slat + 2, 36, 1)
  }
  if (!isOpen)
    box(brush, PLUM, x + 17, y + 33, 6, 2)
}

/** The station: warm brick and green iron, for the canopy to go over. 176 across, 101 tall. Its two doors are 68 and 88 along. */
export function station(words = 'Station'): Front {
  return {
    width: 176,
    height: 64,
    wall: 'sandstone',
    foot: 'stone',
    roof: { kind: 'slates', colour: 'slate', deep: 28, lean: 7 },
    windows: [14, 46, 114, 146].map(x => ({ x, y: 24, width: 18, height: 26, panes: [2, 3] as [number, number] })),
    fascias: [{ x: 88 - Math.ceil(wordsWide(words) / 2) - 8, y: 7, width: wordsWide(words) + 16, words, board: PAINTS.green, ink: '#FFF3DC' }],
    doors: [{ x: 68, colour: PAINTS.green, isGlazed: true }, { x: 88, colour: PAINTS.green, isGlazed: true }],
    chimneys: [20, 140],
  }
}

/** The arcade: purple, with its name in lights. 92 across, 88 tall. The way in is 10 along, 28 wide, and always open. */
export function arcade(words = 'Arcade', frame = 0): Front {
  return {
    width: 92,
    height: 64,
    wall: 'purple',
    finish: 'painted',
    foot: 'dark',
    rises: 24,
    more: (brush, x, y) => {
      lightsSign(brush, x + 5, y - 24, 82, words, frame)
      outlined(brush, YELLOW, x + 10, y + 18, 28, 46)
      box(brush, '#FFCF70', x + 13, y + 20, 22, 6)
      for (const [index, machine] of [CORAL, '#4F8FCB'].entries()) {
        box(brush, machine, x + 14 + index * 11, y + 34, 9, 24)
        box(brush, '#FFF3DC', x + 15 + index * 11, y + 36, 7, 7)
        box(brush, 'rgba(32, 18, 58, 0.24)', x + 14 + index * 11, y + 54, 9, 4)
      }
      grabber(brush, x + 48, y + 20)
    },
    moreLit: (brush, x, y) => {
      lightsSignLit(brush, x + 5, y - 24, 82, words, frame)
      box(brush, 'rgba(255, 207, 112, 0.6)', x + 13, y + 20, 22, 40)
      box(brush, 'rgba(200, 245, 238, 0.55)', x + 50, y + 22, 34, 22)
    },
  }
}

/** The claw machine’s window, 38 by 26, with a prize nobody has won. */
function grabber(brush: Brush, x: number, y: number) {
  outlined(brush, PLUM, x, y, 38, 26)
  box(brush, '#A9E0DC', x + 2, y + 2, 34, 22)
  box(brush, '#C8F5EE', x + 2, y + 2, 15, 22)
  box(brush, '#8E8598', x + 18, y + 2, 2, 7)
  box(brush, '#8E8598', x + 14, y + 9, 10, 2)
  roundThing(brush, '#E98AA2', x + 6, y + 14, 10, 10)
  roundThing(brush, YELLOW, x + 19, y + 15, 10, 9)
}

/** A shed or a lock-up in ribbed tin, for behind things. Any width, 56 tall. The door is 10 along. */
export function tinShed(width = 64, tone: keyof typeof TIN = 'rust'): Front {
  return {
    width,
    height: 40,
    wall: 'works',
    roof: { kind: 'tin', deep: 16, lean: 3 },
    more: (brush, x, y) => {
      tinWall(brush, x + 1, y + 2, width - 2, 37, TIN[tone])
      door(brush, x + 10, y + 12, { colour: PAINTS.brown, trim: '#8A6238' })
    },
  }
}
