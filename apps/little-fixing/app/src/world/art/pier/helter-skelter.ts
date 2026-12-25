import type { Brush } from '../paint'
import { line } from '../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, TEAL, YELLOW } from '../paint'
import { paintVisitor } from '../people'

/** The helter-skelter, 78 by 126: a striped tower, a slide three times round it, and a rail at the top for the mats. */

const WIDE = 78
const TALL = 126
const MIDDLE = 36
const MATS = [CORAL, TEAL, YELLOW, '#8FA3E8', '#E16E9A'] as const
/** Each time the slide comes round the front: where it goes in at the left, and out at the right. The last one runs out on to the planks. */
const TURNS = [{ from: [12, 64], to: [59, 75] }, { from: [11, 81], to: [61, 93] }, { from: [9, 99], to: [72, 119] }] as const

export function paintHelterSkelter(isMended: boolean, flag = 0) {
  return picture(WIDE, TALL, (brush) => {
    shade(brush, 8, 120, 58, 6, 0.28)
    tower(brush)
    for (const { from, to } of TURNS)
      slide(brush, from, to)
    top(brush, flag)
    rail(brush, isMended)
    if (isMended)
      mat(brush, 62, 118, MATS[1])
    else
      heap(brush)
  })
}

/** Stripes going up it, closer together as they go. */
function tower(brush: Brush) {
  for (let row = 58; row < 122; row++) {
    const half = 17 + Math.round((row - 58) / 12)
    box(brush, PLUM, MIDDLE - half - 1, row, half * 2 + 2, 1)
    for (let stripe = 0; stripe < 7; stripe++) {
      const from = Math.round(MIDDLE - half + stripe / 7 * half * 2)
      const to = Math.round(MIDDLE - half + (stripe + 1) / 7 * half * 2)
      box(brush, stripe % 2 === 0 ? CORAL : CREAM, from, row, to - from, 1)
    }
    box(brush, 'rgba(32, 18, 58, 0.2)', MIDDLE + half - 6, row, 6, 1)
    box(brush, 'rgba(255, 255, 255, 0.24)', MIDDLE - half, row, 2, 1)
  }
  box(brush, PLUM, MIDDLE - 23, 121, 46, 1)
}

/** A trough with a yellow lip, going down to the right. */
function slide(brush: Brush, [fromX, fromY]: readonly [number, number], [toX, toY]: readonly [number, number]) {
  for (let x = fromX; x <= toX; x++) {
    const along = (x - fromX) / (toX - fromX)
    // It sags in the middle, because it is nearer to you there.
    const y = Math.round(fromY + (toY - fromY) * along + Math.sin(along * Math.PI) * 3)
    box(brush, PLUM, x, y - 4, 1, 12)
    box(brush, '#C98622', x, y - 3, 1, 2)
    box(brush, '#3F7FC4', x, y - 1, 1, 3)
    box(brush, '#7DB2E0', x, y + 1, 1, 2)
    box(brush, YELLOW, x, y + 3, 1, 4)
    box(brush, '#FFE08A', x, y + 3, 1, 1)
  }
  box(brush, PLUM, fromX - 1, fromY - 3, 1, 10)
  box(brush, PLUM, toX + 1, toY - 3, 1, 10)
}

/** The pointed roof, the four posts, and a flag that never stops. */
function top(brush: Brush, flag: number) {
  box(brush, PLUM, MIDDLE - 1, 0, 2, 12)
  for (let row = 0; row < 6; row++)
    box(brush, CORAL, MIDDLE + 1, 1 + row + (row > 2 ? flag : 0), 10 - Math.abs(row - 2) * 3, 1)
  // Dark inside, so that the mats show.
  box(brush, '#4A2F44', MIDDLE - 17, 34, 34, 24)
  for (const x of [-18, 14])
    outlined(brush, '#FFF3DC', MIDDLE + x, 32, 5, 27)
  for (let row = 0; row < 24; row++) {
    const half = 1 + Math.round(row * 0.95)
    box(brush, PLUM, MIDDLE - half - 1, 10 + row, half * 2 + 2, 1)
    for (let stripe = 0; stripe < 6; stripe++) {
      const from = Math.round(MIDDLE - half + stripe / 6 * half * 2)
      const to = Math.round(MIDDLE - half + (stripe + 1) / 6 * half * 2)
      box(brush, stripe % 2 === 0 ? TEAL : '#FFF3DC', from, 10 + row, to - from, 1)
    }
  }
  box(brush, PLUM, MIDDLE - 25, 34, 50, 1)
  for (let scallop = 0; scallop < 8; scallop++) {
    box(brush, PLUM, MIDDLE - 24 + scallop * 6, 35, 6, 3)
    box(brush, YELLOW, MIDDLE - 23 + scallop * 6, 35, 4, 2)
  }
}

/** The mat rail. Hooks and a mat on every one, or a bar and three holes. */
function rail(brush: Brush, isMended: boolean) {
  outlined(brush, '#C9CED8', MIDDLE - 20, 41, 40, 4)
  if (isMended) {
    for (let index = 0; index < 4; index++) {
      const x = MIDDLE - 17 + index * 9
      box(brush, '#FFE08A', x + 3, 43, 2, 4)
      outlined(brush, MATS[index]!, x, 46, 8, 14)
      box(brush, 'rgba(255, 255, 255, 0.4)', x + 1, 47, 6, 1)
      box(brush, '#FFF3DC', x + 1, 55, 6, 2)
    }
  }
  else {
    for (const x of [-12, -1, 10])
      box(brush, PLUM, MIDDLE + x, 42, 2, 2)
  }
  outlined(brush, '#A2683A', MIDDLE - 22, 57, 44, 5)
  box(brush, '#E9B479', MIDDLE - 21, 58, 42, 1)
}

/** One mat lying flat, 15 by 6. */
function mat(brush: Brush, x: number, y: number, colour: string) {
  outlined(brush, colour, x, y, 15, 6)
  box(brush, 'rgba(255, 255, 255, 0.4)', x + 1, y + 1, 13, 1)
  box(brush, '#FFF3DC', x + 11, y + 1, 2, 4)
}

/** Every mat there is, where they ended up. */
function heap(brush: Brush) {
  for (const [x, y, colour] of [[46, 119, 0], [61, 120, 3], [53, 115, 2], [62, 114, 4], [50, 110, 1], [57, 107, 0]] as const)
    mat(brush, x, y, MATS[colour])
}

/** Somebody on a mat with both arms up, 16 by 18. */
export function paintSlider() {
  return picture(16, 18, (brush) => {
    outlined(brush, CORAL, 1, 13, 14, 5)
    box(brush, '#FFF3DC', 11, 14, 2, 3)
    brush.drawImage(paintVisitor(1).down.stand, 0, 0, 14, 16, 1, 1, 14, 14)
    // Both arms up. It is the only way.
    for (const x of [0, 12]) {
      outlined(brush, '#8E5A3C', x, 0, 4, 9)
      box(brush, CREAM, x + 1, 6, 2, 3)
    }
  })
}

/** Where the slider is, all the way down: from the tower's bottom left corner. Null is round the back. */
export const WAY_DOWN: readonly ({ x: number, y: number } | null)[] = [
  ...TURNS.flatMap(({ from, to }, turn) => {
    const steps = turn === 2 ? 7 : 5
    const seen = Array.from({ length: steps }, (_, step) => {
      const along = step / (steps - 1)
      return { x: Math.round(from[0] + (to[0] - from[0]) * along) - 8, y: Math.round(from[1] + (to[1] - from[1]) * along + Math.sin(along * Math.PI) * 3) + 3 - TALL }
    })
    return turn === 2 ? seen : [...seen, null, null, null]
  }),
]

/** Lamps round the roof and up the slide, after dark. */
export function paintHelterLit(frame: number) {
  return picture(WIDE, TALL, (brush) => {
    for (let bulb = 0; bulb < 8; bulb++) {
      if ((bulb + frame) % 2 === 0)
        box(brush, ['#FFF3C4', '#FF9A86', '#9BE6D4', '#FFD98A'][bulb % 4]!, MIDDLE - 22 + bulb * 6, 35, 2, 2)
    }
    for (const { from, to } of TURNS) {
      for (let bulb = 0; bulb < 6; bulb++) {
        const along = bulb / 5
        if ((bulb + frame) % 2 === 0)
          box(brush, '#FFD98A', Math.round(from[0] + (to[0] - from[0]) * along), Math.round(from[1] + (to[1] - from[1]) * along + Math.sin(along * Math.PI) * 3) + 4, 2, 2)
      }
    }
    line(brush, 'rgba(255, 243, 196, 0.6)', MIDDLE - 14, 40, MIDDLE + 13, 40)
  })
}
