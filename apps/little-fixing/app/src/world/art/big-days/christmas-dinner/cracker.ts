import type { Brush } from '../../paint'
import { box, CORAL, CREAM, PLUM, TEAL, YELLOW } from '../../paint'

/** A cracker, at any angle, being pulled from both ends, and then in two. */

export interface Spot { x: number, y: number }

const PAPERS = [
  { main: CORAL, light: '#F78E7C', dark: '#B8443A' },
  { main: '#2B7A58', light: '#58B07A', dark: '#1C5640' },
  { main: '#8B6FC8', light: '#C9B6F0', dark: '#5E4A96' },
  { main: TEAL, light: '#6FD0BE', dark: '#177A74' },
  { main: '#D8893A', light: '#FFC98A', dark: '#A5622A' },
] as const
/** From the end to where it is tied, and how long the tie is. */
const [FRILL, TIE] = [9, 3]

/** How wide it is each side of the middle, so far from the nearest end of it. */
function halfWide(fromEnd: number, isStretched: boolean): number {
  if (fromEnd < FRILL)
    return 5.5 - 3.2 * fromEnd / FRILL
  if (fromEnd < FRILL + TIE)
    return 2
  return isStretched ? 4.6 : 5.4
}

/**
 * From one end to the other. `apart` is how far the two halves have come from each other, for one that has gone off: nothing
 * is one that is still whole. Whoever has the big half has the gold band as well. It is worked out a pixel at a time, so it has the same hard edges at any angle.
 */
export function drawCracker(brush: Brush, from: Spot, to: Spot, { paper, apart = 0, big = 'near', isStretched = false }: { paper: number, apart?: number, big?: 'near' | 'far', isStretched?: boolean }) {
  const { main, light, dark } = PAPERS[paper % PAPERS.length]!
  const long = Math.hypot(to.x - from.x, to.y - from.y)
  const [alongX, alongY] = [(to.x - from.x) / long, (to.y - from.y) / long]
  const middle = long / 2
  /** Where it comes in two, if it has: past the band, one side or the other. */
  const tear = apart > 0 ? middle + (big === 'near' ? 1 : -1) * (apart / 2 + 4) : middle
  const bandAt = apart > 0 ? middle - (big === 'near' ? 1 : -1) * 0.5 : middle
  const [left, right] = [Math.floor(Math.min(from.x, to.x)) - 7, Math.ceil(Math.max(from.x, to.x)) + 7]
  const [top, bottom] = [Math.floor(Math.min(from.y, to.y)) - 7, Math.ceil(Math.max(from.y, to.y)) + 7]
  for (let y = top; y <= bottom; y++) {
    for (let x = left; x <= right; x++) {
      const [far, across] = [(x - from.x) * alongX + (y - from.y) * alongY, (x - from.x) * -alongY + (y - from.y) * alongX]
      const torn = apart / 2 + (Math.round(across) % 2 === 0 ? 1.5 : 0)
      if (far < 0 || far > long || (apart > 0 && Math.abs(far - tear) < torn))
        continue
      const fromEnd = Math.min(far, long - far)
      const half = halfWide(fromEnd, isStretched)
      const out = Math.abs(across)
      if (out > half + 0.9)
        continue
      const isEdge = out > half - 0.1 || fromEnd < 0.8
      const isBand = Math.abs(far - bandAt) < 3 || (fromEnd > FRILL && fromEnd < FRILL + TIE)
      const isPleat = fromEnd < FRILL && Math.round(across) % 2 === 0
      const side = across * (alongX >= 0 ? 1 : -1)
      box(brush, isEdge ? PLUM : isBand ? YELLOW : isPleat || side > half * 0.4 ? dark : side < -half * 0.35 ? light : main, x, y, 1, 1)
    }
  }
}

/** One lying on the cloth, waiting. 24 by 7. */
export function drawWaiting(brush: Brush, x: number, y: number, paper: number) {
  const { main, light, dark } = PAPERS[paper % PAPERS.length]!
  for (const end of [0, 18]) {
    box(brush, PLUM, x + end, y, 6, 7)
    box(brush, light, x + end + 1, y + 1, 4, 5)
    box(brush, dark, x + end + 1, y + 2, 4, 1)
    box(brush, dark, x + end + 1, y + 4, 4, 1)
  }
  box(brush, PLUM, x + 5, y + 2, 14, 3)
  box(brush, PLUM, x + 7, y, 10, 7)
  box(brush, main, x + 7, y + 1, 10, 5)
  box(brush, light, x + 7, y + 1, 10, 1)
  box(brush, YELLOW, x + 11, y + 1, 2, 5)
}

/** What there is to see of a small bang: bits of paper, and a puff, further out the longer ago it was. `along` is from 0 to 1. */
export function drawBang(brush: Brush, { x, y }: Spot, along: number, reach: number) {
  if (along <= 0 || along >= 1)
    return
  const far = reach * (1 - (1 - along) ** 3)
  for (let bit = 0; bit < 26; bit++) {
    const turn = bit * 2.4
    const out = far * (0.45 + (bit * 37 % 11) / 18)
    const colour = [CORAL, YELLOW, CREAM, '#6FD0BE', '#C9B6F0'][bit % 5]!
    box(brush, colour, Math.round(x + Math.cos(turn) * out), Math.round(y + Math.sin(turn) * out * 0.75 + along * along * 14), bit % 3 === 0 ? 3 : 2, along > 0.7 ? 1 : 2)
  }
  if (along > 0.4)
    return
  for (let point = 0; point < 8; point++) {
    const turn = point / 8 * Math.PI * 2 + 0.2
    for (let out = 3; out < 13 - along * 10; out++)
      box(brush, out < 7 ? '#FFFFFF' : YELLOW, Math.round(x + Math.cos(turn) * out), Math.round(y + Math.sin(turn) * out), 2, 2)
  }
}
