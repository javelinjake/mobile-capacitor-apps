import type { Shown } from '@ld/little-fixing-core'
import type { Detail, Place, ShapePlan, Stroke } from './plan'
import type { Brush } from '@/world/art/paint'
import { ACROSS, THERE } from '@ld/little-fixing-core'
import { INK } from '@/world/art/icons/ink'
import { wordsWide, write } from '@/world/art/kit/letters'
import { STUFF } from '@/world/art/mat/carve'
import { MAT_SHADOW } from '@/world/art/mat/paints'
import { PHOTO, SKETCH } from '@/world/art/mat/skill-paints'
import { box, CREAM, outlined, PLUM, scatter } from '@/world/art/paint'
import { PHOTO_BORDER, PHOTO_FOOT, SKETCH_BORDER } from './plan'
import { paintThing } from './small-things'

/** What there is to go on: an old photograph, or a sketch with a smudge on it. The half that is left is drawn on the squares. */

export function paintClue(brush: Brush, plan: ShapePlan, shown: Shown, stroke: Stroke | null) {
  if (!plan.clue)
    return
  if (shown.kind === 'photograph')
    paintPhotograph(brush, plan, plan.clue, shown)
  else if (shown.kind === 'smudged')
    paintSketch(brush, plan.clue, plan.detail, shown, stroke)
}

function paintCard(brush: Brush, { x, y, width, height }: Place) {
  box(brush, MAT_SHADOW, x + 2, y + 3, width, height)
  outlined(brush, CREAM, x, y, width, height)
}

/** Five squares of it, something under it that you know the size of, and beside the photograph the real one. */
function paintPhotograph(brush: Brush, { square, isBeside, detail: { photo } }: ShapePlan, clue: Place, { rows, beside, inPhoto, really }: Extract<Shown, { kind: 'photograph' }>) {
  const size = 5 * photo
  const card = { x: clue.x, y: clue.y, width: size + PHOTO_BORDER * 2, height: size + PHOTO_FOOT + PHOTO_BORDER * 2 }
  paintCard(brush, card)
  const [left, top] = [card.x + PHOTO_BORDER, card.y + PHOTO_BORDER]
  box(brush, PHOTO.paper, left, top, size, size + PHOTO_FOOT)
  for (let line = 1; line < 5; line++) {
    box(brush, PHOTO.line, left + line * photo, top, 1, size + PHOTO_FOOT)
    box(brush, PHOTO.line, left, top + line * photo, size, 1)
  }
  rows.forEach((row, down) => [...row].forEach((one, across) => {
    if (one !== THERE)
      return
    const [x, y] = [left + across * photo, top + down * photo]
    box(brush, PHOTO.thing, x, y, photo, photo)
    if (rows[down + 1]?.[across] !== THERE)
      box(brush, PHOTO.shade, x, y + photo - 2, photo, 2)
    // A seam between two squares, so that they can be counted.
    if (row[across + 1] === THERE)
      box(brush, PHOTO.shade, x + photo, y + 1, 1, photo - 2)
  }))
  box(brush, PHOTO.line, left, top + size, size, 1)
  paintThing(brush, beside, left, top + size + 2, inPhoto * photo, PHOTO_FOOT - 3, true)

  const wide = really * square
  const high = Math.round(wide * 0.6)
  const x = isBeside ? clue.x : clue.x + clue.width - wide
  const y = isBeside ? card.y + card.height + 6 : clue.y + clue.height - high - 8
  box(brush, MAT_SHADOW, x + 2, y + 3, wide, high)
  paintThing(brush, beside, x, y, wide, high, false)
  // A ruler along it, with a mark for every square.
  for (let mark = 0; mark <= really; mark++)
    box(brush, CREAM, Math.min(x + wide - 1, x + mark * square), y + high + 3, 1, 4)
  box(brush, CREAM, x, y + high + 5, wide, 1)
}

/** In pencil on squared paper. The squares are only true one way: along the other there are numbers, and one has gone. */
function paintSketch(brush: Brush, clue: Place, { part, deep: square, sizes, dot }: Detail, { runs, bands, whole }: Extract<Shown, { kind: 'smudged' }>, stroke: Stroke | null) {
  paintCard(brush, clue)
  const isAcross = runs === 'across'
  const [left, top] = [clue.x + SKETCH_BORDER, clue.y + SKETCH_BORDER]
  const [along, deep] = [bands.length * part, ACROSS * square]
  /** A box given by how far along the sizes it is, and how far the other way. */
  const at = (colour: string, from: number, aside: number, long: number, wide: number) =>
    isAcross ? box(brush, colour, left + from, top + aside, long, wide) : box(brush, colour, left + aside, top + from, wide, long)

  for (let line = 0; line <= ACROSS; line++)
    at(SKETCH.line, 0, line * square, along, 1)
  bands.forEach(({ profile }, index) => [...profile].forEach((one, aside) => {
    if (one !== THERE)
      return
    at(INK.V!, index * part, aside * square, part, square)
    at(INK.Q!, index * part, aside * square, part, 1)
    // Round the outside of it, wherever there is nothing next to it.
    if (profile[aside - 1] !== THERE)
      at(SKETCH.pencil, index * part, aside * square, part, 1)
    if (profile[aside + 1] !== THERE)
      at(SKETCH.pencil, index * part, (aside + 1) * square, part + (index === bands.length - 1 ? 1 : 0), 1)
    if (bands[index - 1]?.profile[aside] !== THERE)
      at(SKETCH.pencil, index * part, aside * square, 1, square)
    if (bands[index + 1]?.profile[aside] !== THERE)
      at(SKETCH.pencil, (index + 1) * part, aside * square, 1, square)
  }))
  if (stroke) {
    const [one, other] = isAcross ? [stroke.from.down, stroke.to.down] : [stroke.from.across, stroke.to.across]
    at(SKETCH.here, 0, Math.min(one, other) * square, along, (Math.abs(one - other) + 1) * square)
  }

  // A number under each part, between two ticks, and all of it under that.
  const line = deep + 3
  const half = dot * 3
  // Beside a small number a long tick looks like a one, so the ticks of those stay above them.
  const [tick, under] = dot === 1 ? [2, 3] : [half * 2 - 1, 0]
  bands.forEach(({ squares }, index) => {
    at(SKETCH.pencil, index * part, line, 1, tick)
    const middle = (index + 0.5) * part
    const [x, y] = isAcross ? [left + middle, top + line + half - 1 + under] : [left + line + half + under, top + middle]
    if (squares === null)
      smudge(brush, x, y, dot)
    else
      number(brush, squares, x, y, dot)
  })
  at(SKETCH.pencil, along, line, 1, tick)
  const all = deep + sizes - half - 1
  at(SKETCH.pencil, 0, all, along + 1, 1)
  at(SKETCH.pencil, 0, all - 2, 1, 5)
  at(SKETCH.pencil, along, all - 2, 1, 5)
  const wide = isAcross ? wordsWide(`${whole}`) * dot + 4 : half * 2 + 2
  at(CREAM, Math.round((along - wide) / 2), all - half, wide, half * 2)
  number(brush, whole, isAcross ? left + along / 2 : left + all, isAcross ? top + all : top + along / 2, dot)
}

/** With its middle here. */
function number(brush: Brush, count: number, x: number, y: number, dot: number) {
  brush.save()
  brush.translate(Math.round(x - wordsWide(`${count}`) * dot / 2), Math.round(y - 2.5 * dot))
  brush.scale(dot, dot)
  write(brush, `${count}`, 0, 0, PLUM)
  brush.restore()
}

/** Where somebody’s thumb went over it before it was dry. */
function smudge(brush: Brush, x: number, y: number, dot: number) {
  const [wide, high] = dot === 1 ? [3.6, 3.6] : [6.5, 6.5]
  for (let down = -7; down <= 7; down++) {
    for (let across = -7; across <= 7; across++) {
      const out = Math.hypot(across / wide, down / high) + scatter(across, down, 5) * 0.35
      if (out < 0.95)
        box(brush, out < 0.55 ? STUFF.night[1] : out < 0.8 ? SKETCH.pencil : INK.V!, Math.round(x) + across, Math.round(y) + down, 1, 1)
    }
  }
}
