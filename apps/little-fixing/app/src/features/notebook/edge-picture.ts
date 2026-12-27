import type { Dress } from '@/world/art/kit/months'
import type { Brush } from '@/world/art/paint'
import { TONES } from '@/world/art/kit/colours'
import { grass } from '@/world/art/kit/ground'
import { wearing } from '@/world/art/kit/months'
import { flowers } from '@/world/art/kit/nature'
import { line } from '@/world/art/kit/shapes'
import { water } from '@/world/art/kit/water'
import { box, picture, scatter } from '@/world/art/paint'
import { STRIP } from './line-picture'

/**
 * Where the map stops. The line goes on past the last station and off the edge of the paint, and there is only paper after
 * that. Out to sea somebody has drawn half an island in pencil, and then the paper ran out.
 */

const RAILS = 36
const SHORE = 52
const PENCIL = TONES.iron.main
const FAINT = TONES.cream.dark

/** How far the paint comes at each height. Whoever did it went over the lines. */
const paintEnds = (middle: number, y: number) => middle - 6 + Math.round((scatter(0, Math.floor(y / 3), 871) - 0.5) * 16)

function sketch(brush: Brush, points: readonly (readonly [number, number])[], colour: string = PENCIL) {
  points.slice(1).forEach(([x, y], index) => {
    const [fromX, fromY] = points[index]!
    line(brush, colour, fromX, fromY, x, y)
  })
}

function paint(brush: Brush) {
  const { width, height } = STRIP
  const middle = width / 2
  box(brush, TONES.cream.light, 0, 0, width, height)
  for (let x = middle % 16; x < width; x += 16)
    box(brush, TONES.cream.main, x, 0, 1, height)
  for (let y = 6; y < height; y += 16)
    box(brush, TONES.cream.main, 0, y, width, 1)

  brush.save()
  brush.beginPath()
  for (let y = 0; y < height; y++)
    brush.rect(0, y, paintEnds(middle, y), 1)
  brush.clip()
  water(brush, 0, SHORE, width, height)
  box(brush, TONES.cream.main, 0, SHORE - 2, width, 4)
  grass(brush, 0, 0, width, SHORE - 3)
  flowers(brush, 0, 3, width, 24)
  box(brush, TONES.plum.main, 0, RAILS - 2, width, 11)
  for (let sleeper = 1; sleeper < width; sleeper += 7)
    box(brush, TONES.walnut.shade, sleeper, RAILS - 1, 4, 9)
  for (const rail of [RAILS + 1, RAILS + 5])
    box(brush, TONES.steel.main, 0, rail, width, 1)
  brush.restore()

  // The rest of the line, for as long as anybody was sure of it.
  for (let sleeper = middle + 6; sleeper < middle + 60; sleeper += 7)
    box(brush, sleeper < middle + 34 ? PENCIL : FAINT, sleeper, RAILS, 1, 7)
  for (const rail of [RAILS + 1, RAILS + 5]) {
    for (let x = middle; x < middle + 66; x += 5)
      box(brush, x < middle + 34 ? PENCIL : FAINT, x, rail, 3, 1)
  }
  // The coast goes on in pencil as well.
  sketch(brush, [[middle, SHORE], [middle + 14, SHORE + 2], [middle + 26, SHORE - 1], [middle + 34, SHORE + 1]], FAINT)
  island(brush, middle + 50, 76)
}

/** Half of one: a hill, a tower on it, and the side nobody got round to. */
function island(brush: Brush, x: number, ground: number) {
  sketch(brush, [[x - 26, ground], [x - 22, ground - 5], [x - 15, ground - 7], [x - 8, ground - 13], [x - 1, ground - 14], [x + 4, ground - 12]])
  sketch(brush, [[x - 28, ground + 1], [x - 12, ground + 3], [x + 2, ground + 2]])
  sketch(brush, [[x - 6, ground - 13], [x - 5, ground - 22], [x - 2, ground - 22], [x - 1, ground - 14]])
  box(brush, PENCIL, x - 6, ground - 25, 6, 1)
  box(brush, PENCIL, x - 5, ground - 24, 1, 2)
  box(brush, PENCIL, x - 1, ground - 24, 1, 2)
  for (const [across, down] of [[-18, -3], [-14, -4], [-10, -7], [-10, -3], [-4, -8]] as const)
    line(brush, FAINT, x + across, ground + down, x + across + 3, ground + down - 3)
  for (const [across, down] of [[-36, 4], [-34, -2], [8, 4]] as const)
    line(brush, FAINT, x + across, ground + down, x + across + 5, ground + down)
}

let last: { key: string, url: string } | null = null

export function edgeUrl(dress: Dress): string {
  const key = JSON.stringify(dress)
  if (last?.key !== key)
    last = { key, url: wearing(dress, () => picture(STRIP.width, STRIP.height, paint)).toDataURL() }
  return last.url
}
