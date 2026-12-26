import type { BreakId, ThingId } from '@ld/little-fixing-core'
import type { Brush } from '../../paint'
import { broken, FALLS } from '../../icons/breaks'
import { box, mirrored, picture } from '../../paint'
import { LABEL, label } from './labels'
import { THING_ART } from './things'

/** One of the things out of the bags, however it is by now, either way up. */

/** The way it came, as good as new, or with Len’s tape round it. */
export type State = 'broken' | 'mended' | 'taped'
export type Side = 'front' | 'back'

/** Room all round it, for the half that has fallen away. */
export const ROOM = FALLS

const TAPE = '#E6D3A0'

/** Where it broke, on its front, from the middle of it. */
export function brokeAt(id: ThingId): { x: number, y: number } {
  const { wide, tall, bit } = THING_ART[id]
  const isAcross = bit.where.goes === 'right' || bit.where.goes === 'left'
  const [x, y] = isAcross ? [bit.x + bit.where.at, bit.y + bit.tall / 2] : [bit.x + bit.wide / 2, bit.y + bit.where.at]
  return { x: Math.round(x - wide / 2), y: Math.round(y - tall / 2) }
}

/** Three goes round, and one end he could not find the end of. */
function tape(brush: Brush, x: number, y: number, isAcross: boolean, reach: number) {
  for (const turn of [-1, 0, 1]) {
    for (let along = -reach; along <= reach; along++) {
      const lean = Math.round(along * turn * 0.35)
      const [left, top] = isAcross ? [x + lean - 2 + turn * 2, y + along] : [x + along, y + lean - 2 + turn * 2]
      box(brush, turn === 0 ? TAPE : '#D8C188', left, top, isAcross ? 5 : 1, isAcross ? 1 : 5)
      if ((along + turn) % 4 === 0)
        box(brush, 'rgba(255, 255, 255, 0.5)', left + 1, top + 1, 1, 1)
    }
  }
}

/** The front of it is what you see first. The back is the same shape the other way round, plain and in the shade, with a label on. */
export function paintThing(id: ThingId, broke: BreakId, state: State, side: Side): HTMLCanvasElement {
  const { wide, tall, rest, bit } = THING_ART[id]
  const isAcross = bit.where.goes === 'right' || bit.where.goes === 'left'
  const front = picture(wide + ROOM * 2, tall + ROOM * 2, (brush) => {
    const whole = picture(bit.wide, bit.tall, bit.paint)
    if (state === 'broken')
      brush.drawImage(broken(whole, broke, bit.where), ROOM + bit.x - FALLS, ROOM + bit.y - FALLS)
    else
      brush.drawImage(whole, ROOM + bit.x, ROOM + bit.y)
    if (rest)
      brush.drawImage(picture(wide, tall, rest), ROOM, ROOM)
    if (state === 'taped') {
      const at = brokeAt(id)
      tape(brush, ROOM + Math.round(wide / 2) + at.x, ROOM + Math.round(tall / 2) + at.y, isAcross, Math.min(11, Math.floor((isAcross ? bit.tall : bit.wide) / 2)))
    }
  })
  if (side === 'front')
    return front
  return picture(front.width, front.height, (brush) => {
    brush.drawImage(mirrored(front), 0, 0)
    brush.globalCompositeOperation = 'source-atop'
    box(brush, 'rgba(42, 31, 61, 0.42)', 0, 0, front.width, front.height)
    for (let y = 2; y < front.height; y += 4)
      box(brush, 'rgba(255, 255, 255, 0.1)', 0, y, front.width, 1)
    brush.globalCompositeOperation = 'source-over'
    const at = labelOn(id)
    label(brush, id, Math.round(front.width / 2 + at.x - LABEL.wide / 2), Math.round(front.height / 2 + at.y - LABEL.tall / 2))
  })
}

/** The middle of the label, from the middle of its back. Away from the break, so that you can still see that. */
export function labelOn(id: ThingId): { x: number, y: number } {
  const { x, y } = brokeAt(id)
  const isAcross = THING_ART[id].bit.where.goes === 'right'
  return isAcross ? { x: x > 6 ? 2 : 8, y: 1 } : { x: 2, y: y > 0 ? -8 : 10 }
}
