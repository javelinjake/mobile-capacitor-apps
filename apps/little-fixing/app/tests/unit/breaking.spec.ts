import type { Goes, Rows } from '@/world/art/icons/breaking'
import { BREAKS } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { breaking, FALLS } from '@/world/art/icons/breaking'
import { PLUM } from '@/world/art/paint'

const kinds = BREAKS.map(({ id }) => id)
const [LONG, HIGH, AT] = [30, 13, 14]
const CORAL = '#E8604E'

/** A coral bar with a plum line round it, and teeth along the end that goes. */
const toothed: Rows = Array.from({ length: HIGH }, (_row, y) => Array.from({ length: LONG }, (_pixel, x) => {
  const isIn = (across: number, down: number) => across >= 0 && across < LONG && down >= (across > AT && across % 4 < 2 ? 0 : 2) && down < HIGH - (across > AT && across % 4 < 2 ? 0 : 2)
  if (!isIn(x, y))
    return null
  return [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([right, below]) => isIn(x + right!, y + below!)) ? CORAL : PLUM
}))
const everyWay = kinds.flatMap(how => (['right', 'left', 'up', 'down'] as const).map((goes): [string, Goes] => [how, goes]))

/** How many pixels there are in each column of the end that went, and how far down the lowest is. */
const columns = (rows: Rows) => rows[0]!.map((_, x) => rows.flatMap((row, y) => row[x] ? [y] : [])).slice(FALLS + AT)

/** The biggest patches that hang together, biggest first, in pixels. */
function patches(rows: Rows): number[] {
  const seen = new Set<string>()
  const sizes: number[] = []
  rows.forEach((row, y) => row.forEach((_, x) => {
    const next: [number, number][] = [[x, y]]
    let size = 0
    while (next.length > 0) {
      const [across, down] = next.pop()!
      const key = `${across} ${down}`
      if (!rows[down]?.[across] || seen.has(key))
        continue
      seen.add(key)
      size++
      next.push([across + 1, down], [across - 1, down], [across, down + 1], [across, down - 1])
    }
    if (size > 0)
      sizes.push(size)
  }))
  return sizes.sort((one, other) => other - one)
}

describe('what a break does to a picture', () => {
  it.each(everyWay)('has a dark line round every edge of one that is %s going %s, so it shows on anything', (how, goes) => {
    // 1. Set up: a bar that is whole
    const whole = toothed

    // 2. Do one thing: break the end of it
    const rows = breaking(whole, how as typeof kinds[number], AT, goes)

    // 3. Check: no colour touches nothing, and none of it goes off the picture
    const bare = rows.flatMap((row, y) => row.flatMap((colour, x) => {
      const near = [row[x - 1], row[x + 1], rows[y - 1]?.[x], rows[y + 1]?.[x]]
      return colour === CORAL && near.some(one => !one) ? [[x, y]] : []
    }))
    expect(bare).toEqual([])
    expect([rows.length, rows[0]!.length]).toEqual([HIGH + FALLS * 2, LONG + FALLS * 2])
  })

  it('wears an end shorter and smooth, with no teeth left on it', () => {
    // 1. Set up: a bar with teeth
    const whole = toothed

    // 2. Do one thing: wear it down
    const rows = breaking(whole, 'worn', AT, 'right')

    // 3. Check: each column is no taller than the last, the end of it is round and not square, and it stops before it used to
    const middle = rows.slice(FALLS + 3, FALLS + HIGH - 3)
    const tall = columns(rows).map((_, along) => middle.filter(row => row[FALLS + AT + along] && row[FALLS + AT + along] !== PLUM).length)
    const ends = tall.findLastIndex(high => high > 0)
    expect(tall).toEqual(tall.toSorted((one, other) => other - one))
    expect(tall[ends]!).toBeLessThan(tall[0]! * 0.7)
    expect(ends).toBeLessThan(LONG - AT - 2)
  })

  it('snaps one into two halves that do not touch, with the pale inside showing on both', () => {
    // 1. Set up: a bar in one piece
    const whole = toothed

    // 2. Do one thing: snap it
    const rows = breaking(whole, 'snapped', AT, 'right')

    // 3. Check: two big pieces where there was one, and a pale edge each side of the gap
    const [first, second, third = 0] = patches(rows)
    expect([patches(whole).length, second! > first! / 3, third < second! / 3]).toEqual([1, true, true])
    const pale = rows.flatMap(row => row.flatMap((colour, x) => colour === '#FFF3DC' ? [x] : []))
    expect([Math.min(...pale) < FALLS + AT, Math.max(...pale) > FALLS + AT + 4]).toEqual([true, true])
  })

  it.each(['right', 'left'] as const)('melts an end that goes %s downwards, and every drip has an end to it', (goes) => {
    // 1. Set up: a bar, and how low it is
    const bottom = FALLS + HIGH

    // 2. Do one thing: melt it
    const rows = breaking(toothed, 'melted', AT, goes)

    // 3. Check: it hangs lower than it did, its top has come down, and nothing is cut off by the bottom of the picture
    const lowest = columns(rows).map(all => Math.max(...all))
    const top = columns(rows).slice(0, LONG - AT).map(all => Math.min(...all))
    expect(Math.max(...lowest)).toBeGreaterThan(bottom + 2)
    expect(top.at(-1)! - top[0]!).toBeGreaterThan(3)
    expect(rows.at(-1)!.filter(Boolean).filter(colour => colour !== PLUM)).toEqual([])
  })

  it('leaves a missing end as good as new right up to the gap, and a dotted line where the rest was', () => {
    // 1. Set up: a bar that is whole
    const whole = toothed

    // 2. Do one thing: take the end of it away
    const rows = breaking(whole, 'missing', AT, 'right')

    // 3. Check: the first part has not changed, there is no plastic after it, and the dots are both light and dark
    const before = (all: Rows, room: number) => all.slice(room, room + HIGH).map(row => row.slice(room, room + AT - 1))
    expect(before(rows, FALLS)).toEqual(before(whole, 0))
    const after = rows.flatMap(row => row.slice(FALLS + AT + 1).filter(colour => colour !== null))
    expect(new Set(after)).toEqual(new Set(['#FFFFFF', PLUM]))
  })
})
