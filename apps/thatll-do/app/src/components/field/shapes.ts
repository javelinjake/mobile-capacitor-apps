import type { Coat } from '@/config/theme.config'
import { EWE, LAMB, RAM } from '@ld/thatll-do-core'
import { WOOL } from '@/config/theme.config'

/** Sheep and dogs as plain shapes, so the canvas and the small pictures on the other screens draw the same animals. */

export interface Blob { x: number, y: number, r: number, fill: string }
export interface Horn { from: [number, number], to: [number, number] }

export const SHEEP_SIZE = { [EWE]: 1, [LAMB]: 0.72, [RAM]: 1.25 } as Record<number, number>
const FLEECE = { [EWE]: WOOL.ewe, [LAMB]: WOOL.lamb, [RAM]: WOOL.ram } as Record<number, string>

/** How far a sheep reaches from its middle, shadow and horns included, at size 1. */
export const SHEEP_REACH = 22

/** The three lumps of wool, along the way it faces. */
const LUMPS = [{ along: 0, r: 7 }, { along: -5, r: 6 }, { along: 4, r: 5.5 }]

/**
 * One sheep from above, facing along `angle` (0 is right, as canvas angles go). `edge` is how thick the line round it is.
 * Everything is in units of a ewe at the smallest field.
 */
export function sheepShape(kind: number, angle: number, { edge = 1, edgeFill = WOOL.edge as string, shadow }: { edge?: number, edgeFill?: string, shadow?: string } = {}): { blobs: Blob[], horns: Horn[] } {
  const size = SHEEP_SIZE[kind]
  const x = Math.cos(angle)
  const y = Math.sin(angle)
  const at = (along: number, r: number, fill: string): Blob => ({ x: x * along * size, y: y * along * size, r: r * size, fill })
  // The edge stays the same thickness on a lamb and a ram.
  const edgeOf = ({ along, r }: typeof LUMPS[number]) => at(along, r + edge / size, edgeFill)
  const blobs = [
    ...(shadow ? [{ x: 2 * size, y: 4 * size, r: 7 * size, fill: shadow }] : []),
    ...LUMPS.map(edgeOf),
    at(10, 3.6, WOOL.face),
    ...LUMPS.map(({ along, r }) => at(along, r, FLEECE[kind])),
  ]
  const horns = kind === RAM
    ? [-1, 1].map((side): Horn => ({
        from: [(x * 9 - y * 3 * side) * size, (y * 9 + x * 3 * side) * size],
        to: [(x * 11 - y * 8 * side) * size, (y * 11 + x * 8 * side) * size],
      }))
    : []
  return { blobs, horns }
}

export interface DogPiece { path: string, colour: keyof Coat, isStroke?: boolean }

export const DOG_SHADOW = { x: 3, y: 10, rx: 15, ry: 26 }

/** The dog from above, facing up. `wag` moves the end of the tail from side to side. */
export function dogShape(wag = 0): DogPiece[] {
  const tip = -4 + wag
  return [
    { path: `M0 26Q8 38 ${tip} 46`, colour: 'body', isStroke: true },
    { path: `M${tip} 46L${tip + 1} 44`, colour: 'light', isStroke: true },
    { path: 'M0 -20Q12 -14 11 6Q10 26 0 28Q-10 26 -11 6Q-12 -14 0 -20Z', colour: 'body' },
    { path: 'M-9 -12Q0 -6 9 -12L7 -2Q0 3 -7 -2Z', colour: 'light' },
    { path: 'M-9 -32L-15 -24L-7 -24ZM9 -32L15 -24L7 -24Z', colour: 'ears' },
    { path: 'M-9 -30Q0 -42 9 -30Q10 -20 0 -16Q-10 -20 -9 -30Z', colour: 'body' },
    { path: 'M-2 -38H2V-28H-2Z', colour: 'light' },
  ]
}
