import type { Shown, Square } from '@ld/little-fixing-core'
import type { ShapePlan, Stroke } from './plan'
import type { Held } from './use-hold-up'
import type { Stuff } from '@/world/art/mat/carve'
import type { Brush } from '@/world/art/paint'
import { ACROSS, THERE } from '@ld/little-fixing-core'
import { STUFF } from '@/world/art/mat/carve'
import { MAT_SHADOW } from '@/world/art/mat/paints'
import { SQUARED } from '@/world/art/mat/skill-paints'
import { box, CREAM, outlined, PLUM, YELLOW } from '@/world/art/paint'
import { paintClue } from './paint-clue'
import { BORDER, isInStroke } from './plan'

/**
 * Squared paper on the mat, with what you have drawn on it in red, and the half that is still there in grey, screwed down.
 * While you go from one corner to another, what it would do is there already, to see before you let go.
 */

const MINE = STUFF.red
const THEIRS: Stuff = STUFF.steel

/** Two arrows away from the middle, or one that goes round. */
const SIDEWAYS = ['..#.....#..', '.##.....##.', '###########', '.##.....##.', '..#.....#..'] as const
const UP_AND_DOWN = ['..#..', '.###.', '#####', '..#..', '..#..', '..#..', '..#..', '..#..', '#####', '.###.', '..#..'] as const
const TURNED = ['...####..#.', '..#....#.##', '.#......###', '.#.....####', '...........', '...........', '####.....#.', '###......#.', '##.#....#..', '.#..####...'] as const

export interface ShapeLook {
  rows: readonly string[]
  /** Squares to point at. */
  lit: readonly Square[]
  stroke: Stroke | null
  /** How far yours is off the paper, and to one side, while you hold it up. */
  held: Held
}

export function createShapePainter(plan: ShapePlan, shown: Shown) {
  const { width, height, x, y, square } = plan
  const size = square * ACROSS
  const isTheirs = (across: number, down: number) => shown.kind === 'half' && shown.rows[down]?.[across] !== '?'

  function paintPaper(brush: Brush) {
    box(brush, MAT_SHADOW, x - BORDER + 2, y - BORDER + 3, size + BORDER * 2 + 1, size + BORDER * 2 + 1)
    outlined(brush, CREAM, x - BORDER, y - BORDER, size + BORDER * 2 + 1, size + BORDER * 2 + 1)
    for (let line = 0; line <= ACROSS; line++) {
      const colour = line % 5 === 0 ? SQUARED.fifth : SQUARED.line
      box(brush, colour, x + line * square, y, 1, size + 1)
      box(brush, colour, x, y + line * square, size + 1, 1)
    }
  }

  /** Squares side by side are one piece, with only a seam between them to count by. */
  function paintPiece(brush: Brush, isThere: (across: number, down: number) => boolean, [bright, face, shade, edge]: Stuff, left: number, top: number, isPrinted: boolean) {
    for (let down = 0; down < ACROSS; down++) {
      for (let across = 0; across < ACROSS; across++) {
        if (!isThere(across, down))
          continue
        const [at, from] = [left + across * square, top + down * square]
        const [above, below, before, after] = [isThere(across, down - 1), isThere(across, down + 1), isThere(across - 1, down), isThere(across + 1, down)]
        box(brush, face, at, from, square + 1, square + 1)
        if (isPrinted) {
          for (let layer = 3; layer < square; layer += 4)
            box(brush, shade, at, from + layer, square + (after ? 1 : 0), 1)
        }
        if (after)
          box(brush, shade, at + square, from, 1, square)
        if (below)
          box(brush, shade, at, from + square, square + 1, 1)
        if (!above)
          box(brush, bright, at, from + 1, square + 1, 2)
        if (!before)
          box(brush, bright, at + 1, from, 2, square + 1)
        if (!below)
          box(brush, edge, at, from + square - 2, square + 1, 2)
        if (!after)
          box(brush, edge, at + square - 2, from, 2, square + 1)
        if (!above)
          box(brush, PLUM, at, from, square + 1, 1)
        if (!before)
          box(brush, PLUM, at, from, 1, square + 1)
        if (!below)
          box(brush, PLUM, at, from + square, square + 1, 1)
        if (!after)
          box(brush, PLUM, at + square, from, 1, square + 1)
      }
    }
  }

  /** On the paper, under what you are holding up. */
  function paintShadow(brush: Brush, isThere: (across: number, down: number) => boolean) {
    for (let down = 0; down < ACROSS; down++) {
      for (let across = 0; across < ACROSS; across++) {
        if (isThere(across, down))
          box(brush, MAT_SHADOW, x + across * square + 3, y + down * square + 4, square, square)
      }
    }
  }

  /** Where it broke, down or across the middle, and a sign on the end of that for how the other half goes. */
  function paintMiddle(brush: Brush) {
    if (shown.kind !== 'half')
      return
    const isDown = shown.has === 'left' || shown.has === 'right'
    const middle = 5 * square
    for (let dash = -3; dash < size + 3; dash += 6)
      box(brush, YELLOW, isDown ? x + middle : x + dash, isDown ? y + dash : y + middle, isDown ? 2 : 4, isDown ? 4 : 2)
    const [end, off] = [size + BORDER + 3, -BORDER - 3]
    paintSign(brush, isDown ? x + middle + 1 : x + end, isDown ? y + off : y + middle + 1, shown.other === 'turned' ? TURNED : isDown ? SIDEWAYS : UP_AND_DOWN)
  }

  return function paint(brush: Brush, { rows, lit, stroke, held: { lift, aside } }: ShapeLook) {
    brush.clearRect(0, 0, width, height)
    paintClue(brush, plan, shown, stroke)
    paintPaper(brush)
    const isMine = (across: number, down: number) => rows[down]?.[across] === THERE && !isTheirs(across, down)
    const isLeft = (across: number, down: number) => rows[down]?.[across] === THERE && isTheirs(across, down)
    paintPiece(brush, isLeft, THEIRS, x, y, false)
    /** What it will be if you let go now. */
    const willBe = (across: number, down: number) => stroke && isInStroke(stroke, { across, down }) && !isTheirs(across, down) ? stroke.isThere : isMine(across, down)
    if (lift > 0)
      paintShadow(brush, isMine)
    paintPiece(brush, willBe, MINE, x + aside, y - lift, true)
    for (const { across, down } of lit)
      paintLamp(brush, x + across * square, y + down * square, square)
    paintMiddle(brush)
    if (stroke)
      paintStroke(brush, stroke)
  }

  /** A line round everything from the first corner to here. */
  function paintStroke(brush: Brush, { from, to }: Stroke) {
    const [left, top] = [Math.min(from.across, to.across), Math.min(from.down, to.down)]
    const [wide, high] = [Math.abs(from.across - to.across) + 1, Math.abs(from.down - to.down) + 1]
    for (const [colour, out] of [[PLUM, 2], [YELLOW, 1]] as const)
      frame(brush, colour, x + left * square - out, y + top * square - out, wide * square + 1 + out * 2, high * square + 1 + out * 2, colour === PLUM ? 4 : 2)
  }
}

function frame(brush: Brush, colour: string, x: number, y: number, width: number, height: number, thick: number) {
  box(brush, colour, x, y, width, thick)
  box(brush, colour, x, y + height - thick, width, thick)
  box(brush, colour, x, y, thick, height)
  box(brush, colour, x + width - thick, y, thick, height)
}

/** A square to change: a yellow frame inside it, and a dot in the middle, so it is not only the colour. */
function paintLamp(brush: Brush, x: number, y: number, square: number) {
  const middle = Math.floor(square / 2)
  frame(brush, PLUM, x + 1, y + 1, square - 1, square - 1, 1)
  frame(brush, YELLOW, x + 2, y + 2, square - 3, square - 3, 1)
  box(brush, PLUM, x + middle - 1, y + middle - 1, 4, 4)
  box(brush, YELLOW, x + middle, y + middle, 2, 2)
}

function paintSign(brush: Brush, x: number, y: number, rows: readonly string[]) {
  const [wide, high] = [rows[0]!.length, rows.length]
  const [left, top] = [x - Math.floor(wide / 2), y - Math.floor(high / 2)]
  outlined(brush, YELLOW, left - 2, top - 2, wide + 4, high + 4)
  rows.forEach((row, down) => [...row].forEach((dot, across) => {
    if (dot === '#')
      box(brush, PLUM, left + across, top + down, 1, 1)
  }))
}
