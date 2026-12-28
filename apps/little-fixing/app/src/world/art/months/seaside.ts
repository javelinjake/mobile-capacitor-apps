import { hangs, oval, roundThing } from '../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, stamp, TEAL, YELLOW } from '../paint'

/** What June, July and August bring down to the front. */

/** The other family’s. */
export function paintBlueWindbreak() {
  return paintWindbreak('#4F8FCB')
}

/** Six stripes of canvas on seven sticks, 50 by 22. It keeps the wind off everybody but whoever put it up. */
export function paintWindbreak(colour = CORAL) {
  return picture(52, 24, (brush) => {
    shade(brush, 1, 21, 50, 3)
    for (let stripe = 0; stripe < 6; stripe++) {
      const [x, up] = [2 + stripe * 8, stripe % 2]
      box(brush, PLUM, x, 3 - up, 9, 18)
      box(brush, stripe % 2 === 0 ? colour : CREAM, x + 1, 4 - up, 7, 16)
      box(brush, 'rgba(32, 18, 58, 0.18)', x + 6, 4 - up, 2, 16)
      box(brush, 'rgba(255, 255, 255, 0.35)', x + 1, 4 - up, 7, 1)
    }
    for (let stick = 0; stick < 7; stick++) {
      box(brush, PLUM, 1 + stick * 8, 0, 3, 23)
      box(brush, '#C99A5B', 2 + stick * 8, 1, 1, 21)
    }
  })
}

/** Open, with a towel under it, 32 by 36. */
export function paintParasol(colour = CORAL) {
  return picture(34, 36, (brush) => {
    shade(brush, 3, 31, 28, 5)
    box(brush, '#4F8FCB', 6, 31, 22, 3)
    box(brush, '#A9D6E8', 6, 32, 22, 1)
    outlined(brush, '#D9CFC0', 16, 8, 3, 25)
    for (let row = 0; row < 13; row++) {
      const reach = Math.round(16 * Math.sqrt(1 - ((12 - row) / 13) ** 2))
      box(brush, PLUM, 17 - reach, 1 + row, reach * 2, 1)
      for (let x = 17 - reach + 1; x < 17 + reach - 1; x++)
        box(brush, Math.floor((x - 17) / Math.max(2, reach / 2.4) + 20) % 2 === 0 ? colour : CREAM, x, 1 + row, 1, 1)
    }
    box(brush, PLUM, 1, 13, 32, 1)
    for (let scallop = 0; scallop < 4; scallop++) {
      box(brush, PLUM, 2 + scallop * 8, 13, 7, 3)
      box(brush, scallop % 2 === 0 ? colour : CREAM, 3 + scallop * 8, 13, 5, 2)
    }
    box(brush, PLUM, 16, 0, 3, 2)
  })
}

/** A bucket, a spade and what they made, 24 by 14. */
export function paintBucketAndSpade() {
  return picture(26, 16, (brush) => {
    shade(brush, 0, 13, 25, 3, 0.2)
    outlined(brush, '#E2C684', 0, 6, 12, 9)
    box(brush, '#FFF0C8', 1, 7, 8, 2)
    for (const notch of [2, 8])
      box(brush, PLUM, notch, 5, 2, 2)
    outlined(brush, '#4F8FCB', 14, 6, 9, 9)
    box(brush, '#8FC1E8', 15, 7, 2, 6)
    box(brush, YELLOW, 15, 8, 7, 1)
    box(brush, PLUM, 15, 4, 7, 1)
    box(brush, PLUM, 23, 0, 3, 12)
    box(brush, CORAL, 24, 1, 1, 7)
    box(brush, YELLOW, 24, 8, 1, 4)
  })
}

const CONE = [
  '.....KKKK.....',
  '...KKPPPPKK...',
  '..KPPWPPPPPK..',
  '.KPPWWPPPPPPK.',
  '.KPWWPPPPPPpK.',
  'KPPPPPPPPPPppK',
  'KPPPPPPPPPpppK',
  'KpPPpPPPpPpppK',
  '.KKpKKpKKpKKK.',
  '.KBbBbBbBbBcK.',
  '..KBbBbBbBcK..',
  '..KbBbBbBbcK..',
  '...KBbBbBcK...',
  '...KbBbBbcK...',
  '....KBbBcK....',
  '....KbBbcK....',
  '.....KBcK.....',
  '.....KbcK.....',
  '......KK......',
]
const CONE_INK = { K: PLUM, P: '#FBC3D8', p: '#E58FB0', W: '#FFFFFF', B: '#F0C27A', b: '#D99A4E', c: '#B97A34' }

/** A cone as big as a child, on a board that says what it is: 24 by 38. */
export function paintIceCreamSign() {
  return picture(26, 38, (brush) => {
    shade(brush, 1, 34, 24, 4)
    outlined(brush, '#4F8FCB', 3, 24, 20, 12)
    box(brush, '#8FC1E8', 4, 25, 18, 1)
    box(brush, CREAM, 6, 28, 14, 5)
    for (const x of [7, 10, 13, 16])
      box(brush, PLUM, x, 30, 2, 1)
    stamp(brush, CONE, CONE_INK, 6, 6)
  })
}

/** The cone by itself, to hang on a wall or a roof. */
export const paintCone = () => picture(14, 19, brush => stamp(brush, CONE, CONE_INK))

const BERRY = ['.LL.LL.', '..LLL..', '.RRRRR.', 'RYRRRRr', 'RRRYRRr', '.RRRRr.', '..RRr..', '...r...']

/** Punnets on a cloth, and a tin to put the money in: 38 by 27. */
export function paintStrawberryTable() {
  return picture(38, 30, (brush) => {
    shade(brush, 1, 26, 36, 4)
    for (const x of [4, 31])
      outlined(brush, '#8A5A3C', x, 16, 3, 13)
    // The cloth.
    box(brush, PLUM, 0, 11, 38, 12)
    for (let x = 1; x < 37; x++) {
      for (let y = 12; y < 22; y++)
        box(brush, (Math.floor(x / 3) + Math.floor(y / 3)) % 2 === 0 ? '#FFFFFF' : '#FF9A86', x, y, 1, 1)
    }
    box(brush, PLUM, 0, 13, 38, 1)
    for (const [punnet, x] of [2, 13, 24].entries()) {
      outlined(brush, '#C99A5B', x, 8, 10, 6)
      box(brush, '#E0B87C', x + 1, 9, 8, 1)
      for (let berry = 0; berry < 4; berry++) {
        box(brush, PLUM, x + 1 + berry * 2, 5 + (berry + punnet) % 2, 3, 4)
        box(brush, CORAL, x + 1 + berry * 2, 6 + (berry + punnet) % 2, 2, 3)
        box(brush, '#48B06E', x + 1 + berry * 2, 5 + (berry + punnet) % 2, 2, 1)
      }
    }
    outlined(brush, '#4F6FD0', 34, 9, 4, 5)
    // What they are, for anybody who cannot tell.
    outlined(brush, CREAM, 13, 15, 13, 11)
    stamp(brush, BERRY, { L: '#48B06E', R: CORAL, r: '#B23F3A', Y: '#FFE08A' }, 16, 17)
  })
}

/** Blown up, filled from the hose, and full of grass: 40 by 18. */
export function paintPaddlingPool() {
  return picture(42, 19, (brush) => {
    shade(brush, 1, 13, 40, 6)
    roundThing(brush, '#4F8FCB', 0, 0, 42, 18)
    box(brush, CREAM, 2, 11, 38, 2)
    oval(brush, PLUM, 4, 1, 34, 11)
    oval(brush, '#8FD6E8', 5, 2, 32, 9)
    box(brush, '#FFFFFF', 11, 4, 9, 1)
    box(brush, '#FFFFFF', 23, 7, 7, 1)
    outlined(brush, YELLOW, 25, 1, 7, 5)
    box(brush, CORAL, 31, 3, 2, 1)
    box(brush, PLUM, 29, 2, 1, 1)
  })
}

/** Hot air off a road, 84 by 10, for the floor. 4 frames. */
export function paintHeat(frame: number) {
  return picture(84, 12, (brush) => {
    for (let row = 0; row < 3; row++) {
      for (let x = 0; x < 84; x++) {
        const fade = Math.min(x, 83 - x) > 8 + row * 5
        const y = 2 + row * 4 + Math.round(Math.sin((x + row * 9) / 5 + frame * Math.PI / 2))
        if (fade && (x + frame * 3 + row * 5) % 17 < 12)
          box(brush, 'rgba(255, 246, 214, 0.42)', x, y, 1, 1)
      }
    }
  })
}

/** Flags on a string, `wide` across. For July, and for whoever forgot to take them down. */
export function paintBunting(wide: number, sag: number) {
  const colours = [CORAL, YELLOW, TEAL, '#FFFFFF', '#4F8FCB']
  return picture(wide, sag + 11, (brush) => {
    for (let x = 0; x < wide; x++)
      box(brush, '#4A4170', x, 1 + hangs(x / wide, sag), 1, 1)
    for (let flag = 0; flag * 9 < wide - 8; flag++) {
      const x = 3 + flag * 9
      const y = 2 + hangs((x + 3) / wide, sag)
      for (let row = 0; row < 7; row++)
        box(brush, PLUM, x + Math.floor(row / 2), y + row, 7 - Math.floor(row / 2) * 2, 1)
      for (let row = 0; row < 5; row++)
        box(brush, colours[flag % colours.length]!, x + 1 + Math.floor(row / 2), y + row, 5 - Math.floor(row / 2) * 2, 1)
    }
  })
}
