import type { Brush } from '../paint'
import { TONES } from '../kit/colours'
import { line, oval, roundThing } from '../kit/shapes'
import { box, CREAM, outlined, picture, PLUM, shade } from '../paint'

/** What you talk to the other light with, up in the lens room, and the light itself, a long way out. */

const { brass, blue, chestnut, coral, cream, steel, teal } = TONES

export const SHUTTER = { wide: 24, tall: 42 }
const SLATS = [6, 10, 14, 18, 22, 26]

/**
 * A signal lamp on a leg, with a shutter over the front of it. The slats are curled up like old toast to begin with, and
 * then there is nothing to pull them with until it has a handle.
 */
export function paintShutter(look: 'broken' | 'shut' | 'open') {
  return picture(SHUTTER.wide, SHUTTER.tall, (brush) => {
    shade(brush, 3, 39, 18, 3)
    outlined(brush, brass.shade, 10, 30, 4, 11)
    outlined(brush, brass.dark, 5, 38, 14, 3)
    outlined(brush, brass.main, 1, 2, 22, 30)
    box(brush, brass.light, 2, 3, 20, 1)
    box(brush, look === 'open' ? '#FFF3C4' : '#33305A', 4, 5, 16, 24)
    if (look === 'open')
      oval(brush, '#FFFFFF', 7, 11, 10, 11)
    for (const [index, y] of SLATS.entries()) {
      if (look === 'broken')
        curled(brush, index, y)
      else
        box(brush, look === 'open' ? teal.dark : teal.main, 4, y, 16, look === 'open' ? 1 : 3)
      if (look === 'shut')
        box(brush, teal.light, 4, y, 16, 1)
    }
  })
}

/** Up at one end, or gone. */
function curled(brush: Brush, index: number, y: number) {
  if (index === 2)
    return
  const lean = index % 2 === 0 ? -2 : 2
  line(brush, index % 3 === 0 ? '#A98A6A' : '#C9B08C', 5, y + 1 + lean, 11, y + 1, 2)
  line(brush, '#8A6B4A', 11, y + 1, 18, y + 1 + lean, 1)
}

export const CRANK = { wide: 18, tall: 30 }
/** The handle that works it, on a post. Round it goes: 0 is up, and a quarter of the way at a time. */
export function paintCrank(isMended: boolean, quarter = 0) {
  return picture(CRANK.wide, CRANK.tall, (brush) => {
    shade(brush, 2, 27, 14, 3)
    outlined(brush, chestnut.main, 6, 12, 6, 17)
    box(brush, chestnut.light, 7, 13, 1, 15)
    roundThing(brush, isMended ? cream.main : steel.shade, 4, 7, 10, 10)
    box(brush, PLUM, 8, 11, 2, 2)
    if (!isMended) {
      // Hanging down, with nothing behind it to turn.
      line(brush, steel.dark, 9, 12, 12, 20, 2)
      outlined(brush, coral.shade, 11, 19, 5, 5)
      return
    }
    const [x, y] = [[9, 2], [15, 11], [9, 19], [2, 11]][quarter % 4]!
    line(brush, steel.main, 9, 11, x!, y!, 2)
    outlined(brush, coral.main, x! - 2, y! - 1, 5, 5)
  })
}

export const DESK = { wide: 26, tall: 28 }
/** Dev's little table: the drawing with a saucer on it, and then the wheel off the drawing. */
export function paintWheelDesk(isMended: boolean) {
  return picture(DESK.wide, DESK.tall, (brush) => {
    shade(brush, 1, 25, 24, 3)
    for (const leg of [2, 20])
      outlined(brush, chestnut.shade, leg, 14, 4, 13)
    outlined(brush, chestnut.main, 0, 6, 26, 12)
    box(brush, chestnut.light, 1, 7, 24, 1)
    // Nine pages of it.
    outlined(brush, CREAM, 17, 9, 7, 7)
    for (const row of [11, 13])
      box(brush, blue.main, 19, row, 3, 1)
    if (!isMended) {
      outlined(brush, CREAM, 2, 8, 14, 9)
      oval(brush, blue.light, 5, 9, 8, 7)
      oval(brush, CREAM, 7, 11, 4, 3)
      return
    }
    roundThing(brush, cream.main, 1, 1, 15, 15)
    oval(brush, blue.main, 4, 4, 9, 9)
    oval(brush, cream.light, 6, 6, 5, 5)
    box(brush, coral.main, 8, 1, 2, 4)
  })
}

export const FAR = { wide: 15, tall: 13 }
/** Where the light is in that picture, from its left and up from the bottom. */
const LAMP = { x: 7, y: 5 }

/** The Skerry: a rock with a small tower on it, no bigger than a fingernail. */
export function paintSkerry(isNight: boolean) {
  const [rock, tower] = isNight ? ['#1B2268', '#2A3280'] : ['#6F7FA8', '#B9BEDA']
  return picture(FAR.wide, FAR.tall, (brush) => {
    box(brush, rock, 2, 11, 11, 2)
    box(brush, rock, 4, 10, 6, 1)
    box(brush, tower, LAMP.x, LAMP.y + 1, 1, 5)
  })
}

/** On, with a glow round it. It shines, so it goes over the dark. */
export function paintSkerryLit() {
  return picture(FAR.wide, FAR.tall, (brush) => {
    for (const [far, strength] of [[5, 0.16], [3, 0.3]] as const)
      oval(brush, `rgba(255, 236, 170, ${strength})`, LAMP.x - far, LAMP.y - far, far * 2 + 1, far * 2 + 1)
    box(brush, '#FFE9A8', LAMP.x - 1, LAMP.y - 1, 3, 3)
    box(brush, '#FFFFFF', LAMP.x, LAMP.y, 1, 1)
    // What the sea does with it.
    box(brush, 'rgba(255, 224, 138, 0.6)', LAMP.x - 1, 12, 3, 1)
  })
}

/** Letters where they fell, one or two of them. 18 by 10. */
export function paintPost(count: number) {
  return picture(18, 10, (brush) => {
    if (count > 1)
      envelope(brush, 7, 0, blue.light)
    envelope(brush, 0, 2, CREAM)
  })
}

function envelope(brush: Brush, x: number, y: number, colour: string) {
  outlined(brush, colour, x, y, 11, 8)
  line(brush, cream.dark, x + 1, y + 1, x + 5, y + 4)
  line(brush, cream.dark, x + 9, y + 1, x + 5, y + 4)
  box(brush, coral.main, x + 5, y + 4, 1, 2)
}
