import type { Who } from '@ld/little-fixing-core'
import type { Brush } from '../../paint'
import { box, CORAL, CREAM, outlined, picture, PLUM, YELLOW } from '../../paint'
import { paintPerson } from '../../people'

/** The lamps on the big tree: a jam jar each, with whoever it belongs to looking out of it. And what goes on the top. */

/** Lit or not lit yet, and the same for somebody you have never met, whose label is turned round. */
export type LampLook = 'lit' | 'dark' | 'somebody' | 'nobody'
export const isLit = (look: LampLook | undefined) => look === 'lit' || look === 'somebody'
export const LAMP = { width: 20, height: 23 }

/** Where a head begins in the picture of somebody. Only one of them is that short. */
const headFrom = (who: Who) => who === 'Wren' ? 7 : 3

/** Lit is bright, with a flame over the lid and light coming off it. Not lit is dark blue, with a wick. So it is the shape as well. */
export function paintLamp(who: Who, look: LampLook): HTMLCanvasElement {
  const isOn = isLit(look)
  return picture(LAMP.width, LAMP.height, (brush) => {
    // Its wire, and the lid.
    box(brush, PLUM, 6, 1, 8, 1)
    box(brush, PLUM, 5, 2, 1, 3)
    box(brush, PLUM, 14, 2, 1, 3)
    outlined(brush, isOn ? '#E9C27C' : '#4A5284', 3, 4, 14, 3)
    // The glass.
    box(brush, PLUM, 1, 7, 18, 15)
    box(brush, PLUM, 2, 6, 16, 17)
    box(brush, isOn ? '#FFE7A6' : '#26305E', 2, 7, 16, 15)
    if (look === 'nobody' || look === 'somebody') {
      label(brush)
      if (isOn)
        flame(brush, 10, 0)
      return
    }
    brush.save()
    brush.beginPath()
    brush.rect(2, 7, 16, 15)
    brush.clip()
    brush.drawImage(paintPerson(who).down.stand, 0, headFrom(who), 14, 15, 3, 7, 14, 15)
    if (!isOn) {
      brush.fillStyle = 'rgba(30, 38, 92, 0.66)'
      brush.fillRect(2, 7, 16, 15)
    }
    brush.restore()
    // The shine down one side of it.
    box(brush, isOn ? '#FFFFFF' : '#5A67A6', 3, 9, 1, 5)
    box(brush, isOn ? '#FFFFFF' : '#5A67A6', 3, 15, 1, 1)
    if (isOn)
      flame(brush, 10, 0)
  })
}

function flame(brush: Brush, x: number, y: number) {
  box(brush, CORAL, x - 2, y + 1, 4, 3)
  box(brush, YELLOW, x - 1, y, 2, 4)
  box(brush, '#FFFFFF', x - 1, y + 2, 2, 1)
}

/** Its back. There is a name on the other side. */
function label(brush: Brush) {
  outlined(brush, '#8F8AB4', 5, 11, 10, 7)
  box(brush, PLUM, 7, 13, 1, 1)
  box(brush, '#6C6898', 9, 13, 4, 1)
  box(brush, '#6C6898', 7, 15, 6, 1)
}

export type TopId = 'star' | 'lobster'

/** The one you printed: five points, and two sheets of it at right angles. 25 by 24. */
function paintStar(): HTMLCanvasElement {
  return picture(25, 24, (brush) => {
    const points = Array.from({ length: 10 }, (_, point) => {
      const turn = -Math.PI / 2 + point * Math.PI / 5
      const reach = point % 2 === 0 ? 11.5 : 5
      return { x: 12.5 + Math.cos(turn) * reach, y: 12.5 + Math.sin(turn) * reach }
    })
    const isIn = (x: number, y: number) => {
      let inside = false
      for (let at = 0, last = points.length - 1; at < points.length; last = at++) {
        const [a, b] = [points[at]!, points[last]!]
        if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x)
          inside = !inside
      }
      return inside
    }
    for (let y = 0; y < 24; y++) {
      for (let x = 0; x < 25; x++) {
        if (isIn(x + 0.5, y + 0.5)) {
          box(brush, x < 12 ? '#FFE08A' : x === 12 ? '#FFFFFF' : '#F2B53A', x, y, 1, 1)
        }
        else if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([across, down]) => isIn(x + 0.5 + across!, y + 0.5 + down!))) {
          box(brush, PLUM, x, y, 1, 1)
        }
      }
    }
  })
}

/** Dov’s. It is on loan. 25 by 26. */
function paintLobster(): HTMLCanvasElement {
  return picture(25, 26, (brush) => {
    const [main, light, dark] = ['#E0463A', '#FF8468', '#A92C34']
    // The claws, one up and one waving.
    outlined(brush, main, 1, 1, 7, 6)
    box(brush, PLUM, 4, 0, 1, 4)
    box(brush, light, 2, 2, 2, 2)
    outlined(brush, main, 17, 3, 7, 6)
    box(brush, PLUM, 20, 2, 1, 4)
    box(brush, light, 18, 4, 2, 2)
    outlined(brush, main, 5, 7, 4, 4)
    outlined(brush, main, 16, 9, 4, 3)
    // Its body, in bands, and a tail like a fan.
    outlined(brush, main, 8, 5, 9, 13)
    box(brush, light, 9, 6, 2, 10)
    for (const row of [10, 13, 16])
      box(brush, dark, 9, row, 7, 1)
    outlined(brush, main, 6, 18, 13, 5)
    box(brush, dark, 9, 19, 1, 3)
    box(brush, dark, 12, 19, 1, 3)
    box(brush, dark, 15, 19, 1, 3)
    for (const row of [9, 12, 15]) {
      box(brush, PLUM, 5, row + 2, 3, 1)
      box(brush, PLUM, 17, row + 2, 3, 1)
    }
    // Two eyes, and it looks delighted.
    box(brush, PLUM, 9, 2, 1, 4)
    box(brush, PLUM, 15, 2, 1, 4)
    outlined(brush, CREAM, 8, 1, 4, 4)
    outlined(brush, CREAM, 13, 1, 4, 4)
    box(brush, PLUM, 10, 2, 1, 1)
    box(brush, PLUM, 14, 2, 1, 1)
  })
}

export const paintTop = (top: TopId): HTMLCanvasElement => top === 'star' ? paintStar() : paintLobster()
