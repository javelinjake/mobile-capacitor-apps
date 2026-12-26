import type { BreakId, mendingGame } from '@ld/little-fixing-core'
import type { BrokenAt } from '../../icons/breaks'
import type { Brush } from '../../paint'
import { broken, FALLS } from '../../icons/breaks'
import { box, mirrored, picture, PLUM } from '../../paint'
import { LABEL, label } from './labels'
import { THING_ART } from './things'

/** One of the things out of the bags, however it is by now, either way up. */

/** The way it came, as good as new, or with Len’s tape round it. */
export type State = 'broken' | 'mended' | 'taped'
export type Side = 'front' | 'back'

/** Room all round it, for the half that has fallen away. */
export const ROOM = FALLS + 1

const TAPE = '#E6D3A0'

/** Somewhere along the bit that broke, from the middle of the thing on its front. `along` is 0 at the break and 1 at the end that went. */
function pointOn(id: mendingGame.ThingId, along: number, look?: number): { x: number, y: number } {
  const { wide, tall, bit } = THING_ART[id]
  const { at, goes } = bit.where
  const isAcross = goes === 'right' || goes === 'left'
  const end = goes === 'right' ? bit.wide : goes === 'down' ? bit.tall : 0
  const down = Math.round(at + (end - at) * along)
  const [x, y] = isAcross ? [bit.x + down, bit.y + (look ?? bit.tall / 2)] : [bit.x + bit.wide / 2, bit.y + down]
  return { x: Math.round(x - wide / 2), y: Math.round(y - tall / 2) }
}

/** Where it broke: that is where the tape goes, all the way round. */
const brokeAt = (id: mendingGame.ThingId) => pointOn(id, 0)

/** Where there is most to see through the glass: an end that has worn or run, and otherwise the break itself. */
export const lookAt = ({ id, broke }: mendingGame.BrokenThing): { x: number, y: number } => pointOn(id, broke === 'worn' || broke === 'melted' ? 0.65 : 0.15, THING_ART[id].look)

/** Three goes round, none of them quite straight, and one end that he could not get to lie down. */
function tape(brush: Brush, x: number, y: number, isAcross: boolean, reach: number) {
  const dab = (colour: string, along: number, over: number) => isAcross ? box(brush, colour, x + over, y + along, 1, 1) : box(brush, colour, x + along, y + over, 1, 1)
  for (const turn of [-1, 1, 0]) {
    for (let along = -reach; along <= reach; along++) {
      const lean = turn * 4 + Math.round(along * (turn === 0 ? -0.3 : 0.12))
      for (let over = -3; over <= 2; over++)
        dab(over === -3 || over === 2 ? '#A98A55' : over === -1 ? '#F3E6C4' : TAPE, along, lean + over)
    }
  }
  for (const [along, over] of [[1, 3], [2, 4], [2, 5], [1, 6]] as const) {
    dab(TAPE, reach - along, over)
    dab('#A98A55', reach - along + 1, over)
  }
}

function flat(whole: HTMLCanvasElement, colour: string) {
  return picture(whole.width, whole.height, (brush) => {
    brush.drawImage(whole, 0, 0)
    brush.globalCompositeOperation = 'source-in'
    box(brush, colour, 0, 0, whole.width, whole.height)
  })
}

/** The bit that broke, however it went, where it goes on the thing. The inside of a break is pale, and so is the cloth, so it has a dark line round it. */
function paintBroken(brush: Brush, whole: HTMLCanvasElement, broke: BreakId, where: BrokenAt, x: number, y: number) {
  // White dots do not show on a white cloth either, so what is missing has left its shadow behind.
  if (broke === 'missing')
    brush.drawImage(flat(whole, 'rgba(58, 42, 90, 0.28)'), x, y)
  const bit = broken(whole, broke, where)
  if (broke === 'snapped') {
    const line = flat(bit, PLUM)
    for (const [right, down] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const)
      brush.drawImage(line, x - FALLS + right, y - FALLS + down)
  }
  brush.drawImage(bit, x - FALLS, y - FALLS)
}

/** The front of it is what you see first. The back is the same shape the other way round, plain and in the shade, with a label on. */
export function paintThing(id: mendingGame.ThingId, broke: BreakId, state: State, side: Side): HTMLCanvasElement {
  const { wide, tall, rest, bit } = THING_ART[id]
  const isAcross = bit.where.goes === 'right' || bit.where.goes === 'left'
  const front = picture(wide + ROOM * 2, tall + ROOM * 2, (brush) => {
    const whole = picture(bit.wide, bit.tall, bit.paint)
    if (state === 'broken')
      paintBroken(brush, whole, broke, bit.where, ROOM + bit.x, ROOM + bit.y)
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
export function labelOn(id: mendingGame.ThingId): { x: number, y: number } {
  const { x, y } = brokeAt(id)
  const isAcross = THING_ART[id].bit.where.goes === 'right'
  return isAcross ? { x: x > 6 ? 2 : 8, y: 1 } : { x: 2, y: y > 0 ? -8 : 10 }
}
