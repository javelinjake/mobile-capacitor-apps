import type { Brush } from '../paint'
import { water } from '../kit/water'
import { box, picture, scatter } from '../paint'
import { HORIZON, outAt, SANDBANK_PICTURE, shoreAt, TIDELINE_PICTURE } from './layout'

/** The edge of the sea: a wave comes in, goes thin over the wet sand, and thinks better of it. */

/** How far up the sand the water is, frame by frame: in quicker than out. */
const REACH = [3, 7, 11, 13, 12, 9, 6, 4] as const
export const WAVES = REACH.length
/** Seconds for each of them. */
export const WAVE_SECONDS = 0.5
/** Where the next wave is, in pixels out from the shore, in the same frames. It is what becomes the first one. */
const NEXT = [13, 10, 40, 35, 30, 26, 22, 17] as const

const wobble = (along: number, frame: number) => Math.round(1.6 * Math.sin(along / 15 + frame * 0.25) + 1.1 * Math.sin(along / 6.5))
const FILM = 'rgba(169, 224, 236, 0.55)'

/** Where the sea starts being painted, down the beach. */
export const SEA_TOP = 176

export function paintTidelineSea(frame: number) {
  const { left, top, width, height } = TIDELINE_PICTURE
  const bottom = height - top
  return picture(width, bottom - SEA_TOP, (brush) => {
    brush.translate(left, -SEA_TOP)
    brush.save()
    brush.beginPath()
    for (let x = -left; x < width - left; x += 4)
      brush.rect(x, shoreAt(x) + 5, 4, bottom)
    brush.clip()
    water(brush, -left, SEA_TOP, width, bottom - SEA_TOP, frame % 2)
    brush.restore()
    for (let x = -left; x < width - left; x += 4)
      edge(brush, x, shoreAt(x), frame)
  })
}

/** Four pixels of it: the thin water over the sand, the foam at the front of that, and the next wave behind. */
function edge(brush: Brush, x: number, shore: number, frame: number) {
  const front = shore - REACH[frame]! + wobble(x, frame)
  box(brush, FILM, x, front, 4, shore + 5 - front)
  box(brush, '#A9E0EC', x, shore + 4, 4, 2)
  box(brush, '#FFFFFF', x, front, 4, scatter(x / 4, frame, 157) < 0.3 ? 3 : 2)
  if (scatter(x / 4, frame, 158) < 0.35)
    box(brush, '#D8F3F8', x, front + 5, 3, 1)
  const next = shore + NEXT[frame]! + wobble(x + 40, frame)
  if (Math.sin(x / 47 + 1) + 0.6 * Math.sin(x / 19) > -0.7) {
    box(brush, '#FFFFFF', x, next, 4, NEXT[frame]! < 24 ? 2 : 1)
    box(brush, '#6DB7D2', x, next + 2, 4, 2)
  }
}

/** Two frames, and the sandbank is left out of the middle of them. It goes all the way round, so it is all one picture. */
export function paintSandbankSea(frame: number) {
  const { left, top, width, height } = SANDBANK_PICTURE
  return picture(width, height, (brush) => {
    brush.translate(left, top)
    brush.save()
    brush.beginPath()
    for (let y = HORIZON; y < height - top; y += 2) {
      for (const [from, to] of seaAlong(y))
        brush.rect(from, y, to - from, 2)
    }
    brush.clip()
    water(brush, -left, -top, width, height, frame)
    brush.restore()
    foamRound(brush, frame)
  })
}

/** The water lies a bit further out on one frame than on the other. */
export const EDGE = 1.03

/** Where there is sea along a row: to the left of the sandbank and to the right of it, or all the way. */
export function seaAlong(y: number, out = EDGE): [number, number][] {
  const { left, width } = SANDBANK_PICTURE
  const row = Array.from({ length: width / 2 }, (_, index) => index * 2 - left)
  const first = row.find(x => outAt(x, y) < out)
  const last = row.findLast(x => outAt(x, y) < out)
  return first === undefined || last === undefined ? [[-left, width - left]] : [[-left, first], [last + 2, width - left]]
}

function foamRound(brush: Brush, frame: number) {
  const { left, top, width, height } = SANDBANK_PICTURE
  for (let y = -top; y < height - top; y += 2) {
    for (let x = -left; x < width - left; x += 2) {
      const out = outAt(x, y) - frame * 0.02
      if (out < 0.955 || out > 1.24)
        continue
      const roll = scatter(x / 2, y / 2, 171 + frame)
      if (out < 0.985)
        box(brush, '#FFFFFF', x, y, 2, 2)
      else if (out < 1.03)
        box(brush, FILM, x, y, 2, 2)
      else if (out < 1.05)
        box(brush, '#A9E0EC', x, y, 2, 2)
      else if (out > 1.13 && out < 1.145 && roll < 0.75)
        box(brush, '#D8F3F8', x, y, 2, 1)
      else if (out > 1.225 && roll < 0.4)
        box(brush, '#D8F3F8', x, y, 2, 1)
    }
  }
}
