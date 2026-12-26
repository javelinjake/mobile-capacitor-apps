import type { Brush } from '../paint'
import { asEvergreen, bedNow } from '../kit/months'
import { hangs, line, oval, roundThing } from '../kit/shapes'
import { box, CORAL, courses, CREAM, outlined, picture, PLUM, YELLOW } from '../paint'

/** The front of your house once things have started happening to it, and what everybody brings when they come round. */

const BULBS = [CORAL, YELLOW, '#48BDAA', '#8FA3E8', '#F093B4']
export const LANTERNS_TALL = 18

/** A string of paper lanterns from one side to the other. `lit` is only the light in them. */
export function paintLanterns(width: number, isLit: boolean, frame = 0) {
  const swag = 44
  const down = (x: number) => hangs(x % swag / swag, 7)
  return picture(width, LANTERNS_TALL, (brush) => {
    if (!isLit) {
      for (let x = 0; x < width; x++)
        box(brush, PLUM, x, 1 + down(x), 1, 1)
    }
    for (let index = 0; index * 11 + 10 < width; index++) {
      const x = 2 + index * 11
      const y = 2 + down(x)
      const colour = BULBS[index % BULBS.length]!
      if (isLit) {
        oval(brush, (index + frame) % 3 === 0 ? '#FFFFFF' : '#FFF3C4', x + 1, y + 1, 6, 6)
        box(brush, colour, x + 3, y + 2, 2, 4)
        continue
      }
      roundThing(brush, colour, x, y, 8, 8)
      box(brush, PLUM, x + 3, y - 1, 2, 1)
    }
  })
}

/** Somebody has made a paper chain, and it goes all the way across. */
export function paintPaperChain(width: number) {
  const colours = [CORAL, '#48BDAA', YELLOW, '#8FA3E8', CREAM]
  return picture(width, 14, (brush) => {
    for (let index = 0; index * 6 + 7 <= width; index++) {
      const down = 1 + hangs(index * 6 % 48 / 48, 6)
      outlined(brush, colours[index % colours.length]!, index * 6, down, 7, 5)
      box(brush, PLUM, index * 6 + 3, down + 2, 1, 1)
    }
  })
}

/** For the kitchen table. Somebody has had some already. */
export function paintPartyCake() {
  return picture(24, 20, (brush) => {
    oval(brush, PLUM, 0, 13, 24, 7)
    oval(brush, '#F0EAFA', 1, 14, 22, 5)
    outlined(brush, '#F7C9A0', 3, 8, 18, 9)
    box(brush, CORAL, 4, 12, 16, 1)
    outlined(brush, CREAM, 2, 5, 20, 5)
    for (const drip of [4, 9, 15])
      box(brush, CREAM, drip, 9, 2, 2)
    box(brush, '#7A4A33', 17, 6, 4, 10)
    for (const [candle, colour] of [[5, '#8FA3E8'], [9, '#48BDAA'], [13, '#F093B4']] as const) {
      box(brush, colour, candle, 2, 1, 4)
      box(brush, '#FFE08A', candle, 0, 1, 2)
    }
  })
}

/** On a windowsill, small enough to have been carried round in one hand. */
export function paintWindowLamp(isLit: boolean) {
  return picture(6, 8, (brush) => {
    if (isLit) {
      box(brush, '#FFFFFF', 1, 1, 4, 4)
      box(brush, '#FFF3C4', 0, 2, 6, 3)
      return
    }
    outlined(brush, YELLOW, 0, 0, 6, 6)
    box(brush, '#FFF3C4', 2, 1, 2, 3)
    box(brush, PLUM, 1, 6, 4, 2)
    box(brush, '#A2683A', 2, 6, 2, 1)
  })
}

/** The glass of the window at the top of the stairs: dark, or with a lamp behind it that has both its halves. */
export function paintLandingWindow(look: 'dark' | 'warm') {
  return picture(8, 11, (brush) => {
    for (const [pane, bright] of [[0, '#FFD98A'], [5, '#FFB09A']] as const) {
      box(brush, look === 'dark' ? '#2F2850' : bright, pane, 0, 3, 11)
      box(brush, look === 'dark' ? '#3E3763' : '#FFF3C4', pane, 0, 2, 4)
    }
  })
}

export type WindowBox = 'broken' | 'propped' | 'mended'
export const WINDOW_BOX = { width: 28, height: 36 } as const
/** Where the box used to sit, from the top left of this picture. */
const SILL = { x: 3, y: 2 }

/** The window box at the right of the front door: hanging on by a corner, propped up with a spade, or dead level. */
export function paintWindowBox(look: WindowBox) {
  const { x, y } = SILL
  const wide = 20
  const petals = bedNow([CORAL, '#FFE08A', '#FFFFFF']) ?? []
  const drop = (along: number) => look === 'broken' ? Math.round(along * 0.75) : look === 'propped' ? Math.round(along * 0.3) : 0
  return picture(WINDOW_BOX.width, WINDOW_BOX.height, (brush) => {
    if (look !== 'mended') {
      // The bottom of the window, and the wall that was behind it.
      box(brush, '#FFF3DC', x + 1, y, 18, 2)
      courses(brush, { x: x - 1, y: y + 2, width: 22, height: 8 }, { width: 10, height: 4 }, '#A9543D', ['#C46A50'])
      for (const hole of [x, x + 18])
        box(brush, '#5B2A22', hole, y + 4, 2, 2)
    }
    if (look === 'propped') {
      line(brush, PLUM, x + 15, y + 12, x + 13, 32, 3)
      line(brush, '#D6995E', x + 16, y + 12, x + 14, 31)
      outlined(brush, '#98A1B3', x + 10, 29, 8, 7)
    }
    for (let along = 0; along < wide; along++) {
      const top = y + 3 + drop(along)
      box(brush, '#8A5A3C', x + along, top, 1, 4)
      box(brush, '#6E4530', x + along, top + 4, 1, 1)
      asEvergreen(() => box(brush, '#48B06E', x + along, top - 2, 1, 2))
    }
    for (let index = 0; index < 6 && petals.length > 0; index++) {
      // They have all swung round to look at the ground.
      const along = 2 + index * 3
      box(brush, petals[index % petals.length]!, x + along, y + drop(along) + (look === 'broken' ? 8 : 0), 2, 2)
    }
    if (look === 'broken') {
      line(brush, '#5B3426', x + 2, y + 9, x + 6, y + 24)
      for (const [fleck, down] of [[14, 29], [18, 31], [21, 28]] as const)
        box(brush, '#6E4530', x + fleck, down, 3, 2)
      if (petals.length > 0)
        box(brush, petals[0]!, x + 17, 29, 2, 2)
    }
    if (look === 'mended') {
      // Two brackets in your best plastic, and a marble that has not moved.
      for (const bracket of [x + 2, x + 15]) {
        box(brush, PLUM, bracket - 1, y + 8, 5, 5)
        box(brush, '#7F97F2', bracket, y + 8, 3, 2)
        box(brush, '#4B6BE0', bracket, y + 10, 1, 2)
      }
      roundThing(brush, '#A9D6E8', x + 13, y, 5, 5)
      box(brush, '#FFFFFF', x + 14, y + 1, 1, 1)
    }
  })
}

export const PATS_WINDOW = { width: 42, height: 25 } as const

/** The good window of the post office, with whatever you have put in it, and a ticket on each. */
export function paintPatsWindow(things: readonly (HTMLCanvasElement | null)[]) {
  return picture(PATS_WINDOW.width, PATS_WINDOW.height, (brush: Brush) => {
    outlined(brush, '#FFF3DC', 0, 0, 42, 22)
    for (let index = 0; index < 3; index++) {
      const x = 2 + index * 13
      box(brush, '#3F7FA6', x, 2, 12, 17)
      box(brush, '#6FA9C9', x, 2, 12, 5)
      box(brush, '#A9D6E8', x, 2, 4, 3)
      box(brush, '#C98B56', x, 17, 12, 2)
      const thing = things[index]
      if (!thing)
        continue
      brush.drawImage(thing, x - 1, 3)
      box(brush, '#FFFFFF', x + 7, 15, 5, 3)
      box(brush, CORAL, x + 8, 16, 3, 1)
    }
    outlined(brush, '#8A5A3C', 0, 20, 42, 5)
    box(brush, '#A2683A', 1, 21, 40, 1)
  })
}
