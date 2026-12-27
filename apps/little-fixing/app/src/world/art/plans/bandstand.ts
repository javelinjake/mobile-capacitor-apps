import type { Brush } from '../paint'
import { PLASTICS } from '../kit/colours'
import { line, oval, roundThing } from '../kit/shapes'
import { box, CREAM, outlined, picture, PLUM, shade, YELLOW } from '../paint'
import { paintVisitor } from '../people'
import { pegsRound, pile } from './pegs'

/** The bandstand at the end of the pier, 54 by 66: a round floor, posts, and a roof like a lid. */
export const BANDSTAND = { wide: 56, tall: 68 }
const [LIGHT, MAIN] = PLASTICS.ASA
const DARK = '#33459E'
const FLOOR = 50

function floor(brush: Brush) {
  shade(brush, 0, FLOOR + 12, 56, 6)
  roundThing(brush, '#D9CFC0', 0, FLOOR - 6, 54, 23)
  roundThing(brush, '#FFF3DC', 0, FLOOR - 9, 54, 20)
  for (let board = 0; board < 4; board++)
    box(brush, '#E2CFAA', 6 + (board === 0 || board === 3 ? 5 : 0), FLOOR - 5 + board * 4, board === 0 || board === 3 ? 32 : 42, 1)
}

function post(brush: Brush, x: number, from: number, to: number) {
  outlined(brush, CREAM, x, from, 4, to - from)
  box(brush, LIGHT, x + 1, from + 1, 1, to - from - 2)
}

/** How the panels are: pale and blue until you say, and then a deckchair, or the night. */
const PANELS: Record<string, readonly [pale: string, dark: string]> = { stripes: [CREAM, '#E8604E'], stars: ['#33459E', '#2A3676'] }
const STARS = [[13, 17], [21, 11], [26, 18], [33, 12], [40, 17]] as const

function roof(brush: Brush, turn = '') {
  const [pale, dark] = PANELS[turn] ?? [LIGHT, MAIN]
  for (let row = 0; row < 16; row++) {
    const half = 3 + Math.round(24 * Math.sqrt(row / 15))
    box(brush, PLUM, 27 - half - 1, 7 + row, half * 2 + 2, 1)
    box(brush, dark, 27 - half, 7 + row, half * 2, 1)
    // Every other panel is paler.
    for (const [from, to] of [[-0.62, -0.2], [0.2, 0.62]] as const)
      box(brush, pale, 27 + Math.round(half * from), 7 + row, Math.round(half * (to - from)), 1)
  }
  for (const [x, y] of turn === 'stars' ? STARS : []) {
    box(brush, YELLOW, x - 1, y, 3, 1)
    box(brush, YELLOW, x, y - 1, 1, 3)
  }
  box(brush, PLUM, 1, 23, 53, 1)
  for (let point = 0; point < 9; point++) {
    box(brush, point % 2 ? CREAM : DARK, 1 + point * 6, 24, 5, 3)
    box(brush, point % 2 ? CREAM : DARK, 2 + point * 6, 27, 3, 1)
  }
  box(brush, PLUM, 26, 2, 3, 6)
  roundThing(brush, YELLOW, 24, 0, 7, 7)
}

/** Four of them, two behind two, and they are quite good. They lean with the tune. */
const BAND = [{ x: 14, up: 25 }, { x: 25, up: 25 }, { x: 5, up: 16 }, { x: 33, up: 16 }]
function band(brush: Brush, beat: number) {
  for (const [index, { x, up }] of BAND.entries()) {
    const top = FLOOR - up - (index + beat) % 2
    brush.drawImage(paintVisitor(index + 1).down.stand, x, top)
    if (index === 2)
      line(brush, YELLOW, x + 8, top + 15, x + 14, top + 12, 2)
    else if (index === 3)
      roundThing(brush, '#A2683A', x + 3, top + 13, 9, 9)
  }
  // The drum, between them.
  roundThing(brush, '#FFF8EA', 21, FLOOR - 3, 12, 11)
  oval(brush, '#E8604E', 24, FLOOR, 6, 5)
}

/** `playing/0` and `playing/1` have the band in, and `done` or either of them can have what is on the roof after it: `done/stars`. */
export function paintBandstand(look: string) {
  const [stage, ...rest] = look.split('/')
  const turn = rest.find(one => one in PANELS)
  return picture(BANDSTAND.wide, BANDSTAND.tall, (brush) => {
    if (stage === 'pegs') {
      pegsRound(brush, 2, 31, 50, 24)
      return
    }
    floor(brush)
    const top = stage === 'half' ? 28 : 20
    for (const x of [9, 41])
      post(brush, x, top, FLOOR - 4)
    if (stage === 'playing')
      band(brush, Number(rest[0]))
    for (const x of stage === 'half' ? [1] : [1, 49])
      post(brush, x, top, FLOOR + 5)
    if (stage === 'half')
      pile(brush, 24, FLOOR - 6, PLASTICS.ASA)
    else
      roof(brush, turn)
  })
}

/** A bulb over every panel, after dark. */
export function paintBandstandLit() {
  return picture(BANDSTAND.wide, BANDSTAND.tall, (brush) => {
    for (let point = 0; point < 9; point++) {
      box(brush, '#FFE9A8', 2 + point * 6, 25, 3, 3)
      box(brush, '#FFFFFF', 3 + point * 6, 25, 1, 1)
    }
  })
}
