import type { Brush } from '../../paint'
import { planks } from '../../kit/ground'
import { snowAlong } from '../../kit/snow'
import { box, outlined, shade } from '../../paint'
import { PATH, STAGES, STREAM } from './layout'

/** A plain one, with a rail. It is painted with the water, because it is over it. It has never once let anybody down, and has never been thanked. */
export function bridge(brush: Brush) {
  const { top, bottom, bridge: { left, right } } = PATH
  const { left: from, right: to } = STREAM
  shade(brush, from - 4, bottom, to - from + 8, 5, 0.34)
  outlined(brush, '#7E5A40', left, top + 1, right - left, bottom - top - 1)
  for (let x = left + 1; x < right - 1; x += 7) {
    box(brush, x % 2 === 0 ? '#B08864' : '#A9805C', x, top + 2, 6, bottom - top - 3)
    box(brush, '#C99A5B', x, top + 2, 1, bottom - top - 3)
  }
  for (const y of [top - 8, bottom - 9]) {
    for (const x of [left, left + 32, right - 4]) {
      outlined(brush, '#8A5A3C', x, y, 4, 12)
      snowAlong(brush, x, y + 1, 4, 1)
    }
    outlined(brush, '#A2683A', left - 1, y + 2, right - left + 2, 3)
    snowAlong(brush, left, y + 2, right - left, 2)
  }
}

/** Planks on legs, out over the water, with a post at each corner for tying a ferry to. Half of each is painted with the ground, and all of it again with the water. */
export function stages(brush: Brush) {
  const { top, bottom, home, mill: far } = STAGES
  for (const { left, right } of [home, far]) {
    shade(brush, left, bottom, right - left, 5, 0.34)
    outlined(brush, '#7E5A40', left, top, right - left, bottom - top + 3)
    planks(brush, left + 1, top + 1, right - left - 2, bottom - top - 2)
    box(brush, '#6A4A36', left + 1, bottom - 1, right - left - 2, 3)
    snowAlong(brush, left + 1, top + 1, right - left - 2, 3)
  }
}
