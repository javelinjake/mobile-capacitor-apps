import type { Brush } from '../../paint'
import { hangs, line, oval, roundThing } from '../../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, YELLOW } from '../../paint'
import { FERRY, STAGES } from './layout'

/** The ferry, and what makes it go. */

/** A flat boat with a rail at each end and nothing at the sides, 42 by 34. You stand up in it. It is only eleven yards. */
export function paintFerry(look: string) {
  const { width, height } = FERRY
  return picture(width, height + 2, (brush) => {
    shade(brush, 1, height - 4, width - 2, 6, 0.36)
    outlined(brush, '#B23F3A', 0, 6, width, height - 6)
    box(brush, '#E8604E', 1, 7, width - 2, 2)
    outlined(brush, '#C99A5B', 3, 8, width - 6, height - 14)
    for (let plank = 0; plank < 5; plank++) {
      box(brush, plank % 2 === 0 ? '#D6A86C' : '#C99A5B', 4, 9 + plank * 4, width - 8, 3)
      box(brush, '#9A7044', 4, 12 + plank * 4, width - 8, 1)
    }
    box(brush, '#7E2B30', 1, height - 4, width - 2, 3)
    box(brush, CREAM, 1, height - 6, width - 2, 1)
    // A bench along the back, with a tin for the fare. There is no fare. It has a biscuit in.
    outlined(brush, '#8A5A3C', 9, 4, width - 18, 6)
    box(brush, '#B87A52', 10, 5, width - 20, 1)
    outlined(brush, '#4F8FCB', 25, 1, 6, 5)
    for (const post of [0, width - 5]) {
      outlined(brush, '#33456E', post, 0, 5, 13)
      box(brush, YELLOW, post + 1, 1, 3, 2)
    }
    if (look === 'tied')
      line(brush, '#F6E7C8', 1, 12, 0, 20)
  })
}

/** The plank for the last yard, 28 by 12. It is a very good plank. */
export function paintGangplank() {
  return picture(30, 12, (brush) => {
    shade(brush, 1, 9, 28, 3, 0.36)
    outlined(brush, '#C99A5B', 0, 1, 30, 9)
    box(brush, '#E3B878', 1, 2, 28, 1)
    for (const cleat of [6, 14, 22])
      box(brush, '#7A4A33', cleat, 2, 2, 7)
  })
}

/** From one landing stage to the other. It lies in the water until there is something to wind it, and then it is tight. */
export const ROPE = { x: STAGES.home.right - 22, y: 162, width: STAGES.mill.left + 14 - STAGES.home.right + 22, height: 30 }
export function paintRope(look: string) {
  const isTight = look === 'tight'
  return picture(ROPE.width, ROPE.height, (brush) => {
    for (let x = 0; x < ROPE.width; x++) {
      const along = x / ROPE.width
      const y = 6 + hangs(along, isTight ? 2 : 13)
      // Under the water, all but the ends of it.
      if (!isTight && along > 0.16 && along < 0.84) {
        if (x % 5 < 3)
          box(brush, 'rgba(246, 231, 200, 0.4)', x, y, 1, 1)
        continue
      }
      box(brush, 'rgba(32, 18, 58, 0.3)', x, y + 4, 1, 1)
      box(brush, x % 4 < 2 ? '#F6E7C8' : '#C7A878', x, y, 1, 2)
      box(brush, PLUM, x, y + 2, 1, 1)
    }
  })
}

/** The drum by the landing stage, 26 by 28: `broken`, or `mended` and one of four turns. */
export function paintWinder(look: string) {
  const [state, turn] = look.split('/')
  return picture(28, 30, (brush) => {
    shade(brush, 2, 26, 22, 4)
    for (const leg of [2, 19])
      outlined(brush, '#7A4A33', leg, 10, 5, 18)
    // The rope, wound round. More of it once it is winding.
    outlined(brush, '#C7A878', 6, 9, 14, 14)
    for (let coil = 10; coil < 22; coil += 3)
      box(brush, '#F6E7C8', 7, coil, 12, 2)
    if (state === 'broken') {
      // A gap where the gears go, and a loose end.
      roundThing(brush, '#3A3458', 9, 2, 9, 9)
      line(brush, '#F6E7C8', 19, 22, 25, 27)
      return
    }
    gear(brush, 13, 7, 7, 8, Number(turn) * Math.PI / 16, '#F0EAFA')
    gear(brush, 22, 10, 4, 5, -Number(turn) * Math.PI / 10, YELLOW)
  })
}

/** A gear from the side: a round thing with teeth on, `turned` this far. */
export function gear(brush: Brush, x: number, y: number, out: number, teeth: number, turned: number, colour: string, hub = '#5A5280') {
  for (const [grow, tone] of [[1, PLUM], [0, colour]] as const) {
    for (let tooth = 0; tooth < teeth; tooth++) {
      const angle = tooth / teeth * Math.PI * 2 + turned
      const size = 2 + Math.round(out / 7) + grow * 2
      box(brush, tone, Math.round(x + Math.cos(angle) * out - size / 2), Math.round(y + Math.sin(angle) * out - size / 2), size, size)
    }
    oval(brush, tone, x - out + 1 - grow, y - out + 1 - grow, (out - 1 + grow) * 2 + 1, (out - 1 + grow) * 2 + 1)
  }
  const inside = Math.max(1, Math.round(out * 0.35))
  roundThing(brush, hub, x - inside, y - inside, inside * 2 + 1, inside * 2 + 1)
}

/** The bell post, 18 by 40: two screw holes, and a bell on the grass in a hat. Or a bell where a bell goes. */
export function paintBellPost(look: string) {
  return picture(24, 42, (brush) => {
    shade(brush, 2, 38, 14, 4)
    outlined(brush, '#7A4A33', 5, 4, 6, 36)
    box(brush, '#A2683A', 6, 5, 1, 34)
    roundThing(brush, CORAL, 4, 0, 8, 6)
    if (look === 'broken') {
      for (const hole of [10, 16])
        box(brush, PLUM, 7, hole, 2, 2)
      bell(brush, 13, 30)
      // Osk's hat. It was getting dew in it.
      outlined(brush, '#C99A5B', 11, 28, 13, 3)
      outlined(brush, '#E3B878', 14, 24, 7, 5)
      box(brush, CORAL, 15, 27, 5, 1)
      return
    }
    outlined(brush, '#4B6BE0', 9, 8, 13, 4)
    box(brush, '#8FA3F6', 10, 9, 11, 1)
    line(brush, PLUM, 10, 18, 16, 12, 2)
    line(brush, '#4B6BE0', 11, 18, 16, 13)
    bell(brush, 14, 13)
  })
}

function bell(brush: Brush, x: number, y: number) {
  roundThing(brush, '#E9B13F', x + 1, y, 8, 8)
  outlined(brush, '#E9B13F', x, y + 5, 10, 4)
  box(brush, '#FFE08A', x + 2, y + 2, 2, 4)
  box(brush, PLUM, x + 4, y + 9, 2, 2)
}

/** One long oar, leaning at the end of the stage, 30 by 44. A sock round it, or a collar, and the sock hung out to dry. */
export function paintOar(look: string) {
  return picture(26, 46, (brush) => {
    line(brush, PLUM, 4, 2, 15, 36, 4)
    line(brush, '#C99A5B', 5, 3, 15, 36, 2)
    outlined(brush, '#C99A5B', 12, 32, 9, 12)
    box(brush, CORAL, 13, 36, 7, 3)
    box(brush, 'rgba(62, 140, 142, 0.6)', 10, 40, 14, 6)
    box(brush, '#CDEDE0', 9, 40, 15, 1)
    if (look === 'broken') {
      outlined(brush, '#8E5BB0', 8, 18, 7, 7)
      box(brush, YELLOW, 9, 20, 5, 1)
      outlined(brush, '#8E5BB0', 12, 24, 4, 8)
      return
    }
    outlined(brush, YELLOW, 7, 18, 9, 6)
    box(brush, '#FFE09A', 8, 19, 7, 1)
    outlined(brush, '#8E5BB0', 5, 3, 6, 10)
    box(brush, YELLOW, 6, 5, 4, 1)
  })
}

/** The same oar in the water beside the ferry, 26 by 30: in, along and out again. */
export function paintRowing(stroke: string) {
  const to = [4, 9, 15][Number(stroke)]!
  return picture(26, 30, (brush) => {
    line(brush, PLUM, 20, 2, to, 22, 4)
    line(brush, '#C99A5B', 20, 2, to, 22, 2)
    outlined(brush, CORAL, to - 3, 19, 8, 7)
    box(brush, '#CDEDE0', to - 4, 27, 11, 1)
  })
}
