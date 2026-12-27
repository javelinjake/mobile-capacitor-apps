import type { Brush } from '../../paint'
import { snowAlong } from '../../kit/snow'
import { box, outlined, shade } from '../../paint'
import { PATH, STREAM } from './layout'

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
