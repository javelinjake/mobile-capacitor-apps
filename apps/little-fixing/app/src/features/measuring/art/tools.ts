import type { Bench } from '../bench'
import type { Drawing } from '@/world/art/mat/carve'
import type { Brush } from '@/world/art/paint'
import { INK } from '@/world/art/icons/ink'
import { box, outlined, picture, PLUM } from '@/world/art/paint'
import { BEAM, CASE, GLASS, HOUSING, housingAt, JAW, SMALL_JAW, TAPE } from '../bench'
import { carve, STUFF } from '@/world/art/mat/carve'

/** The callipers and the tape measure. */

const [LIT, FACE, SHADE] = STUFF.steel
/** How wide a big jaw is at its tip. */
const TIP = 5

/**
 * One half of the callipers. The big jaw is on one side of the line it measures from, and the small jaw on the other: big
 * jaws close on something, and small ones open inside it.
 */
function half(bench: Bench, side: 'fixed' | 'moving'): Drawing & { top: number } {
  const { below, above } = bench
  const isFixed = side === 'fixed'
  const height = above + BEAM + below
  // Counted away from the line it measures from, which is column 0: the big jaw one way, the small one the other.
  const tone = (from: number, down: number): string | null => {
    if (from < 0) {
      const thick = SMALL_JAW - Math.max(0, Math.round((-down - above + 12) / 4))
      return down < 7 && -from <= Math.max(2, thick) ? (from === -1) === isFixed ? LIT : FACE : null
    }
    if (from >= 1 && from <= JAW) {
      if (down < (isFixed ? -12 : 0))
        return null
      const past = down - BEAM
      const slant = past > 0 ? (JAW - TIP) * past / below : 0
      if (from > JAW - slant)
        return null
      const isOuter = from > JAW - slant - (past > 0 ? 3 : 6)
      if (isOuter)
        return isFixed || past > 0 ? LIT : FACE
      return from <= 3 && past > -16 ? SHADE : FACE
    }
    // The line itself, where one half is joined to the other over the beam.
    return from === 0 && down >= 0 && down < 7 ? FACE : null
  }
  const width = JAW + 1 + SMALL_JAW
  const zero = isFixed ? JAW : SMALL_JAW
  return {
    ...carve(width, height, (x, y) => tone(isFixed ? zero - x : x - zero, y - above), zero + 1),
    top: bench.line - above - 1,
  }
}

function paintHousing(brush: Brush, x: number, y: number) {
  const { width, height } = HOUSING
  outlined(brush, INK.e!, x, y, width, height)
  box(brush, INK.d!, x + 1, y + 1, width - 2, 3)
  paintGlass(brush, x, y)
  box(brush, INK.Y!, x + 6, y + height - 6, 5, 3)
  box(brush, INK.T!, x + 14, y + height - 6, 5, 3)
}

function paintGlass(brush: Brush, x: number, y: number) {
  box(brush, INK.x!, x + GLASS.x, y + GLASS.y, GLASS.width, GLASS.height)
  box(brush, INK.X!, x + GLASS.x, y + GLASS.y + GLASS.height - 1, GLASS.width, 1)
  box(brush, INK.f!, x + GLASS.x, y + GLASS.y, GLASS.width, 1)
}

function paintCase(brush: Brush) {
  const { width, height } = CASE
  outlined(brush, INK.R!, 0, 0, width, height)
  box(brush, INK.P!, 1, 1, width - 2, 3)
  box(brush, INK.r!, 1, height - 5, width - 2, 4)
  paintGlass(brush, 0, 0)
  // The mouth the tape comes out of.
  box(brush, PLUM, 1, CASE.above - 1, 3, TAPE + 1)
}

/** Millimetres between marks, and the pixels between them. A mark every pixel or two would only be grey. */
function marksFor(pixelsToOne: number): number {
  return [0.1, 0.5, 1, 5, 10, 50, 100].find(step => step * pixelsToOne >= 4)! * pixelsToOne
}

function paintMarks(brush: Brush, from: number, to: number, top: number, apart: number, [short, long]: [number, number]) {
  for (let index = 0; from + index * apart < to; index++)
    box(brush, INK.e!, Math.round(from + index * apart), top, 1, index % 5 === 0 ? long : short)
}

/** The beam, with its marks counted from the jaw that does not move. */
export function paintBeam(brush: Brush, { left, line, width }: Bench, pixelsToOne: number) {
  const from = 6
  box(brush, PLUM, from, line - 1, width - from, BEAM + 2)
  box(brush, FACE, from + 1, line, width - from, BEAM)
  box(brush, LIT, from + 1, line, width - from, 3)
  box(brush, SHADE, from + 1, line + BEAM - 3, width - from, 3)
  paintMarks(brush, left, width, line + 5, marksFor(pixelsToOne), [4, 8])
}

/** The tape that is out, from the hook to the case. */
export function paintBlade(brush: Brush, { left, line }: Bench, to: number, pixelsToOne: number) {
  box(brush, PLUM, left - 1, line - 1, to - left + 2, TAPE + 2)
  box(brush, INK.H!, left, line, to - left, TAPE)
  box(brush, INK.j!, left, line + TAPE - 2, to - left, 2)
  paintMarks(brush, left, to, line, marksFor(pixelsToOne), [3, 5])
}

/** The hook goes over the end of whatever you are measuring. */
export function paintHook(brush: Brush, { left, line }: Bench) {
  box(brush, PLUM, left - 4, line - 2, 5, TAPE + 7)
  box(brush, LIT, left - 3, line - 1, 3, TAPE + 5)
}

/** The half that stays where it is. */
export const fixedHalf = (bench: Bench) => half(bench, 'fixed')

/** Everything that moves: a jaw with the reading on it, or the case the tape comes out of. */
export function movingHalf(bench: Bench): Drawing & { top: number } {
  if (bench.how === 'tape')
    return { picture: picture(CASE.width, CASE.height, paintCase), before: 0, top: housingAt(bench) }
  const jaws = half(bench, 'moving')
  // The housing starts on the same line as the big jaw.
  const top = Math.min(jaws.top, housingAt(bench))
  const size = { width: jaws.before + HOUSING.width, height: jaws.top - top + jaws.picture.height }
  return {
    before: jaws.before,
    top,
    picture: picture(size.width, size.height, (brush) => {
      brush.drawImage(jaws.picture, 0, jaws.top - top)
      paintHousing(brush, jaws.before, housingAt(bench) - top)
    }),
  }
}
