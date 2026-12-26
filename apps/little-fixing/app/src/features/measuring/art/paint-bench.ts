import type { Bench } from '../bench'
import type { Shape } from '@/world/art/mat/carve'
import type { Brush } from '@/world/art/paint'
import { box, picture, PLUM } from '@/world/art/paint'
import { BEAM, jawAt } from '../bench'
import { shadowOf } from '@/world/art/mat/carve'
import { fixedHalf, movingHalf, paintBeam, paintBlade, paintHook } from './tools'

const SHADOW = 0.25

function inShadow(brush: Brush, paint: () => void) {
  brush.globalAlpha = SHADOW
  paint()
  brush.globalAlpha = 1
}

/**
 * Everything on the bench, painted once. What comes back puts it on a canvas with the jaw anywhere you like, which is
 * two pictures and a few boxes, so it keeps up with a thumb.
 */
export function paintBench(bench: Bench, shape: Shape, mm: number): (brush: Brush, gap: number) => void {
  const { how, width, height, line, left, span, thing } = bench
  const pixelsToOne = span / mm
  const drawing = shape(span, thing.tall)
  const top = thing.by === 'middle' ? Math.round(thing.at - drawing.picture.height / 2) : thing.at
  const moving = movingHalf(bench)
  const movingShadow = shadowOf(moving.picture)

  const still = picture(width, height, (brush) => {
    inShadow(brush, () => {
      brush.drawImage(shadowOf(drawing.picture), left - drawing.before + 4, top + 5)
      if (how !== 'tape')
        box(brush, PLUM, 10, line + BEAM, width, 9)
    })
    brush.drawImage(drawing.picture, left - drawing.before, top)
    if (how !== 'tape') {
      const fixed = fixedHalf(bench)
      paintBeam(brush, bench, pixelsToOne)
      brush.drawImage(fixed.picture, left - fixed.before, fixed.top)
    }
  })

  return (brush, gap) => {
    const x = jawAt(bench, gap)
    brush.clearRect(0, 0, width, height)
    brush.drawImage(still, 0, 0)
    if (how === 'tape') {
      paintBlade(brush, bench, x, pixelsToOne)
      paintHook(brush, bench)
      inShadow(brush, () => brush.drawImage(movingShadow, x - moving.before + 3, moving.top + 4))
    }
    brush.drawImage(moving.picture, x - moving.before, moving.top)
  }
}
