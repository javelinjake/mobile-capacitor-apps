import type { Clock } from '@ld/little-fixing-core'
import type { Place, Sign, Spot } from './plan'
import type { Brush } from '@/world/art/paint'
import { write } from '@/world/art/kit/letters'
import { WHITE } from '@/world/art/mat/skill-paints'
import { box, CORAL, CREAM, outlined, PLUM, stamp, YELLOW } from '@/world/art/paint'

/** What is drawn over the gears: which way they go, where they touch, which one is stuck, and what to do next. */

/** From here it goes three quarters of the way round. */
const STARTS = -Math.PI * 0.5
const SWEEP = Math.PI * 1.45

/** An arrow that goes round, in the middle of a gear. */
export function paintRoundArrow(brush: Brush, { x, y }: Spot, radius: number, way: Clock, colour: string) {
  const turn = way === 'clockwise' ? 1 : -1
  const ends = STARTS + turn * SWEEP
  const thick = radius < 7 ? 0.8 : 1.2
  const head = radius < 7 ? 2.6 : 3.6
  const [tipX, tipY] = [Math.cos(ends) * radius, Math.sin(ends) * radius]
  /** The way it is going when it gets there. */
  const [goesX, goesY] = [-Math.sin(ends) * turn, Math.cos(ends) * turn]
  const isIn = (across: number, down: number) => {
    const from = Math.hypot(across, down)
    const round = ((Math.atan2(down, across) - STARTS) * turn + Math.PI * 4) % (Math.PI * 2)
    if (Math.abs(from - radius) <= thick && round <= SWEEP)
      return true
    const [along, aside] = [(across - tipX) * goesX + (down - tipY) * goesY, Math.abs((across - tipX) * goesY - (down - tipY) * goesX)]
    return along >= -0.5 && along <= head && aside <= (head - along) * 0.95
  }
  const reach = Math.ceil(radius + head + 2)
  const spots: [number, number][] = []
  for (let down = -reach; down <= reach; down++) {
    for (let across = -reach; across <= reach; across++) {
      if (isIn(across, down))
        spots.push([Math.round(x) + across, Math.round(y) + down])
    }
  }
  for (const [across, down] of spots) {
    box(brush, PLUM, across - 1, down, 3, 1)
    box(brush, PLUM, across, down - 1, 1, 3)
  }
  for (const [across, down] of spots)
    box(brush, colour, across, down, 1, 1)
}

/** A ring of dashes as big as the gear that would go here, or that is in the way. */
export function paintDashes(brush: Brush, { x, y }: Spot, radius: number, colour: string) {
  const dashes = Math.max(8, Math.round(radius * 0.9))
  const round = Math.PI * 2
  for (const [paint, wide] of [[PLUM, 1.7], [colour, 0.75]] as const) {
    for (let step = 0; step < radius * 8; step++) {
      const angle = step / (radius * 8) * round
      if ((angle / round * dashes) % 1 > 0.6)
        continue
      const [across, down] = [Math.round(x + Math.cos(angle) * radius - wide / 2), Math.round(y + Math.sin(angle) * radius - wide / 2)]
      box(brush, paint, across, down, paint === PLUM ? 3 : 1, paint === PLUM ? 3 : 1)
    }
  }
}

/** Where two sets of teeth meet, once they are joined to the one that turns. */
export function paintSpark(brush: Brush, { x, y }: Spot) {
  stamp(brush, ['..K..', '.KYK.', 'KYWYK', '.KYK.', '..K..'], { K: PLUM, Y: YELLOW, W: WHITE }, Math.round(x) - 2, Math.round(y) - 2)
}

/** On the one that is being pushed both ways. */
export function paintStuck(brush: Brush, { x, y }: Spot) {
  const [left, top] = [Math.round(x) - 6, Math.round(y) - 6]
  box(brush, PLUM, left + 2, top - 1, 9, 15)
  box(brush, PLUM, left - 1, top + 2, 15, 9)
  box(brush, PLUM, left, top, 13, 13)
  box(brush, CORAL, left + 2, top, 9, 13)
  box(brush, CORAL, left, top + 2, 13, 9)
  box(brush, CORAL, left + 1, top + 1, 11, 11)
  box(brush, WHITE, left + 5, top + 2, 3, 5)
  box(brush, WHITE, left + 5, top + 9, 3, 2)
}

/** Round a place in the tray: this one, or the one in your hand. */
export function paintFrame(brush: Brush, { x, y, width, height }: Place, colour: string) {
  for (const [paint, out, thick] of [[PLUM, 1, 4], [colour, 0, 2]] as const) {
    box(brush, paint, x - out, y - out, width + out * 2, thick)
    box(brush, paint, x - out, y + height + out - thick, width + out * 2, thick)
    box(brush, paint, x - out, y - out, thick, height + out * 2)
    box(brush, paint, x + width + out - thick, y - out, thick, height + out * 2)
  }
}

/** An arrow that goes round, the way a clock does. The other way is the same one in a mirror. */
const CLOCKWISE = ['..###.#', '.#...##', '#...###', '#......', '#.....#', '.#...#.', '..###..']

/** What a gear is part of, on a little plate over it or under it, and which way it ought to go. */
export function paintSign(brush: Brush, { x, y, width, height, words, way }: Sign) {
  outlined(brush, CREAM, x, y, width, height)
  write(brush, words, x + 3, y + 2, PLUM)
  if (way) {
    const rows = way === 'clockwise' ? CLOCKWISE : CLOCKWISE.map(row => [...row].toReversed().join(''))
    stamp(brush, rows, { '#': PLUM }, x + width - 9, y + 1)
  }
}
