import type { Brush } from '../paint'
import { hangs, line, oval } from '../kit/shapes'
import { paintWaterButt } from '../kit/street-things'
import { box, CORAL, outlined, picture, PLUM, shade, stamp, YELLOW } from '../paint'

/** Water, and where it goes: Fitz's hose and his water butt. */

const HOSE = { face: '#48B06E', dark: '#1F6B45' }

/** A brass tap on a post, 10 by 26, with the hose screwed on to it. */
export function paintStandpipe() {
  return picture(12, 26, (brush) => {
    shade(brush, 0, 22, 12, 4)
    outlined(brush, '#8A6B4A', 1, 4, 5, 22)
    box(brush, '#A98A66', 2, 5, 1, 19)
    outlined(brush, YELLOW, 4, 6, 7, 5)
    outlined(brush, YELLOW, 7, 9, 4, 5)
    box(brush, '#C98622', 8, 11, 2, 2)
    outlined(brush, CORAL, 4, 2, 6, 4)
    box(brush, PLUM, 7, 13, 4, 12)
    box(brush, HOSE.face, 8, 13, 2, 12)
  })
}

/** How the hose lies on the ground: from the tap, past the joint, over the path and up to the bed. 72 by 28, and people step over it. */
export function paintHose(look: 'broken' | 'mended') {
  return picture(72, 28, (brush) => {
    const lay = (points: readonly (readonly [number, number])[]) => {
      for (const [colour, thick, nudge] of [[PLUM, 4, 0], [HOSE.dark, 2, 1], [HOSE.face, 1, 1]] as const) {
        points.slice(1).forEach(([toX, toY], index) => {
          const [fromX, fromY] = points[index]!
          line(brush, colour, fromX + nudge, fromY + nudge, toX + nudge, toY + nudge, thick)
        })
      }
    }
    // A spare loop by the tap, and then along to the joint.
    lay([[6, 2], [2, 6], [4, 11], [12, 12], [15, 7], [10, 3], [5, 8], [10, 15], [18, 16]])
    // The far half: thrown about by itself, or neatly up into the bed.
    lay(look === 'broken' ? [[34, 22], [40, 25], [47, 22], [50, 14], [57, 13], [62, 8]] : [[28, 16], [40, 17], [54, 12], [62, 8]])
  })
}

/** The joint, 26 by 22. Broken, half the village's water is coming out of it, in three frames. */
export function paintJoint(look: 'broken' | 'mended', frame = 0) {
  return picture(34, 26, (brush) => {
    if (look === 'broken') {
      oval(brush, '#8E8AA0', 8, 18, 25, 8)
      oval(brush, '#6FA9C9', 9, 19, 23, 6)
      box(brush, '#D8F3F8', 14 + frame * 2, 21, 6, 1)
      // Three jets, each a dotted curve that runs along itself.
      for (const [reach, rise, start] of [[20, 5, 0], [15, 7, 1], [9, 5, 2]] as const) {
        for (let drop = 0; drop < reach; drop++) {
          const along = drop / reach
          const y = 15 - hangs(along, rise) + Math.round(along * 6)
          box(brush, (drop + frame + start) % 3 === 0 ? '#D8F3F8' : '#8CC6E2', 7 + drop, y, 2, 2)
        }
      }
      outlined(brush, YELLOW, 1, 13, 7, 6)
      box(brush, PLUM, 7, 15, 2, 2)
      return
    }
    // One fat coral collar, with a brass nut each side.
    outlined(brush, YELLOW, 0, 14, 6, 6)
    outlined(brush, CORAL, 4, 12, 12, 10)
    box(brush, '#FF9A86', 5, 13, 10, 2)
    for (const rib of [7, 10, 13])
      box(brush, '#B23F3A', rib, 13, 1, 8)
    outlined(brush, YELLOW, 14, 14, 6, 6)
  })
}

/** What comes out at the far end once it is mended: a fan of water over the marrow's roots. 30 by 26, three frames. */
export function paintSprinkle(frame: number) {
  return picture(30, 26, (brush) => {
    outlined(brush, YELLOW, 0, 17, 7, 6)
    for (const [reach, rise, start] of [[23, 12, 0], [17, 15, 1], [11, 11, 2]] as const) {
      for (let drop = 0; drop < reach; drop += 2) {
        const step = (drop / 2 + frame + start) % 3
        if (step === 2)
          continue
        const along = drop / reach
        box(brush, step === 0 ? '#FFFFFF' : '#8CC6E2', 6 + drop, 16 - hangs(along, rise) + Math.round(along * 8), 2, 2)
      }
    }
  })
}

/** The butt with a hole in it and a drip, in four frames, or with a tap, and a robin who has come to see. 24 by 34. */
export function paintButt(look: 'broken' | 'mended', frame = 0) {
  return picture(24, 36, (brush) => {
    if (look === 'broken') {
      oval(brush, '#6FA9C9', 3, 30, 20, 6)
      oval(brush, '#8CC6E2', 6, 31, 13, 3)
      brush.drawImage(paintWaterButt(false), 4, 9)
      oval(brush, '#8CC6E2', 6, 31, 12, 4)
      // It gathers, it falls, it lands. Then it does it again.
      if (frame === 0)
        box(brush, '#D8F3F8', 11, 28, 2, 2)
      if (frame === 1)
        box(brush, '#D8F3F8', 11, 30, 2, 3)
      if (frame === 2) {
        box(brush, '#FFFFFF', 8, 32, 2, 1)
        box(brush, '#FFFFFF', 14, 32, 2, 1)
        box(brush, '#FFFFFF', 11, 33, 2, 1)
      }
      return
    }
    brush.drawImage(paintWaterButt(true), 4, 9)
    robin(brush, frame === 1 ? 7 : 8, 1, frame === 1)
  })
}

const ROBIN = [
  '...KKKK....',
  '..KBBBBK...',
  '..KBRKRK...',
  'K.KBRRRRYY.',
  'BKKBRRRRK..',
  'KBBBRRRK...',
  '.KBBWWWK...',
  '..KKKKK....',
  '...K..K....',
]

/** Round and red in front. `isLooking` is over his shoulder at you. */
function robin(brush: Brush, x: number, y: number, isLooking: boolean) {
  const rows = isLooking ? ROBIN.map(row => [...row].reverse().join('')) : ROBIN
  stamp(brush, rows, { K: PLUM, B: '#A2704A', R: CORAL, W: '#FFF3DC', Y: YELLOW }, x, y)
}
