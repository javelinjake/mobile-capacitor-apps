import type { feteGame, Save, Who } from '@ld/little-fixing-core'
import type { Brush } from '../../paint'
import { feteGame as game } from '@ld/little-fixing-core'
import { dressOf } from '../../../dress'
import { partyNow } from '../../kit/big-days'
import { write, writeMiddle } from '../../kit/letters'
import { wearing } from '../../kit/months'
import { oval, roundThing } from '../../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, YELLOW } from '../../paint'
import { paintPerson } from '../../people'
import { awningTall, paintAcrossTheRoad, paintAtTheTable, paintAwning, paintRosettes, SHADED } from './stall'
import { LONG_THINGS } from './things'

/** Guess the length: Len, his cushion, the thing on it, and a paper strip with a flag on it for everybody who has said. */

export interface CushionPlan {
  width: number
  height: number
  awning: number
  /** The far edge of the table, and where the cloth folds over the near one. */
  table: number
  front: number
  /** Dots to a millimetre, for whatever is on the cushion. The strip has a scale of its own, so nobody can hold one against the other. */
  scale: number
  /** Where on the strip some millimetres are, and what a finger there is saying. */
  onTheStrip: (mm: number) => number
  saidAt: (x: number) => number
}

/** The strip, and the flags that stand on it. */
const FRONT = 27
/** The longest thing there is, with room at both ends. */
const [MOST, EDGE] = [352, 18]

export function planCushion(width: number, height: number): CushionPlan {
  const awning = awningTall(height)
  const front = height - FRONT
  const table = Math.min(front - 34, Math.max(awning + 20, Math.round(height * 0.42)))
  const [from, long] = [11, width - 22]
  const range = game.LONGEST - game.SHORTEST
  return {
    width,
    height,
    awning,
    table,
    front,
    scale: Math.min(0.62, (width - EDGE * 2) / MOST),
    onTheStrip: mm => Math.round(from + (mm - game.SHORTEST) / range * long),
    saidAt: x => game.slid(game.SHORTEST + Math.max(0, Math.min(1, (x - from) / long)) * range, 0),
  }
}

export interface CushionShown {
  says: number
  /** Where Len has pencilled in that your eye is looking. */
  eye: { from: number, to: number } | null
  /** How far along it the tape has got, in millimetres, or null while it is still in his pocket. */
  tape: number | null
  /** The tape is out, and this is whoever was nearest. Null is you. */
  isMeasured: boolean
  nearest: Who | null
  rosettes: feteGame.Rosettes
  isYours: boolean
}

const VELVET = { main: '#7A4FA8', light: '#9A72C4', dark: '#5B3684' }
const FLAGS = [CORAL, '#48B06E', '#4F8FCB', '#F093B4', '#8B83B0'] as const

function paintCushion(brush: Brush, { width, table, front }: CushionPlan) {
  const [x, y, wide, tall] = [6, table + 4, width - 12, front - table - 7]
  oval(brush, SHADED, x + 2, y + tall - 6, wide - 2, 10)
  // Fat in the middle and pinched in at the corners.
  for (let row = 0; row < tall; row++) {
    const inset = Math.round(3 * (1 - Math.sin(Math.PI * (row + 0.5) / tall)))
    box(brush, PLUM, x + inset, y + row, wide - inset * 2, 1)
    if (row > 0 && row < tall - 1)
      box(brush, row < 3 ? VELVET.light : row > tall - 5 ? VELVET.dark : VELVET.main, x + inset + 1, y + row, wide - inset * 2 - 2, 1)
  }
  for (const [corner, down] of [[x - 2, y - 2], [x + wide - 4, y - 2], [x - 2, y + tall - 5], [x + wide - 4, y + tall - 5]] as const) {
    roundThing(brush, YELLOW, corner, down, 7, 7)
    box(brush, '#FFE08A', corner + 2, down + 2, 1, 1)
  }
}

/** Yours is what you printed. The other is a bangle, and it is gold. */
export function paintRingLying(brush: Brush, x: number, y: number, wide: number, tall: number, isYours: boolean, half: 'both' | 'back' | 'front' = 'both') {
  const [main, light] = isYours ? [CORAL, '#FFB3A0'] : ['#E0A93A', '#FFE9A8']
  for (let row = 0; row < tall; row++) {
    const isFront = row >= Math.floor(tall / 2)
    if ((half === 'back' && isFront) || (half === 'front' && !isFront))
      continue
    const across = (thick: number) => {
      const lean = (row + 0.5 - tall / 2) / (tall / 2 - thick)
      return Math.abs(lean) >= 1 ? 0 : Math.round((wide / 2 - thick) * Math.sqrt(1 - lean * lean))
    }
    const [out, edge, inner, hole] = [across(0), across(1), across(3), across(4)]
    const middle = x + Math.floor(wide / 2)
    for (const side of [-1, 1]) {
      const span = (colour: string, far: number, near: number) => far > near && box(brush, colour, side < 0 ? middle - far : middle + near, y + row, far - near, 1)
      span(PLUM, out, hole)
      span(main, edge, inner)
      if (!isFront)
        span(light, edge, Math.max(inner, edge - 2))
    }
  }
}

function paintStrip(brush: Brush, { width, front, height, onTheStrip }: CushionPlan) {
  const [main, other] = partyNow()
  box(brush, PLUM, 0, front - 1, width, 1)
  box(brush, main, 0, front, width, height - front)
  for (let x = 5; x < width; x += 11)
    box(brush, SHADED, x, front, 2, height - front)
  box(brush, other, 0, height - 2, width, 2)
  outlined(brush, CREAM, 3, height - 13, width - 6, 11)
  for (let mm = game.SHORTEST; mm <= game.LONGEST; mm += 10)
    box(brush, PLUM, onTheStrip(mm), height - 12, 1, mm % 100 === 0 ? 3 : mm % 50 === 0 ? 2 : 1)
  for (let mm = game.SHORTEST; mm <= game.LONGEST; mm += 50) {
    const at = Math.max(5, Math.min(width - 5 - (mm === game.LONGEST ? 11 : 10), onTheStrip(mm) - 5))
    write(brush, String(mm), at, height - 9, PLUM)
  }
}

/** A little flag on a pin, with the first letter of whoever stuck it in. */
function paintFlag(brush: Brush, x: number, foot: number, tall: number, colour: string, letter: string, isLeft: boolean) {
  box(brush, PLUM, x, foot - tall, 1, tall)
  const at = isLeft ? x - 7 : x
  box(brush, PLUM, at, foot - tall - 1, 8, 9)
  box(brush, colour, at + 1, foot - tall, 6, 7)
  writeMiddle(brush, letter, at, foot - tall + 1, 8, PLUM)
}

export function createCushionPainter(plan: CushionPlan, save: Save, cushion: feteGame.Cushion) {
  const { width, height, awning, table, front, scale, onTheStrip } = plan
  const { thing, long, guesses } = cushion
  const people = ['Len', ...guesses.map(({ who }) => who)] as Who[]
  const figures = people.map(who => paintPerson(who).down.stand)
  const behind = wearing(dressOf('street', save), () => picture(width, height, (brush) => {
    paintAcrossTheRoad(brush, width, awning - 4, table, save.seed % 5)
    box(brush, CREAM, 0, table, width, front - table)
    box(brush, PLUM, 0, table - 1, width, 1)
    box(brush, '#FFFFFF', 0, table, width, 2)
  }))
  const before = wearing(dressOf('street', save), () => picture(width, height, (brush) => {
    paintCushion(brush, plan)
    paintStrip(brush, plan)
    paintAwning(brush, width, awning)
  }))
  const wide = Math.round(long * scale)
  const left = Math.round((width - wide) / 2)
  const room = front - table
  // The thing and the ring under it, as one, in the middle of the velvet.
  const middle = table + Math.round((room - 13) / 2)
  const ring = Math.round(game.RING * scale)
  const each = Math.min(21, Math.floor((width - 16) / people.length))
  const first = Math.round((width - each * people.length) / 2) + Math.floor((each - 14) / 2)

  return (brush: Brush, { says, eye, tape, isMeasured, nearest, rosettes, isYours }: CushionShown) => {
    brush.drawImage(behind, 0, 0)
    figures.forEach((figure, index) => paintAtTheTable(brush, figure, first + index * each, table - 1, isMeasured && people[index] === nearest ? 3 : 0))
    brush.drawImage(before, 0, 0)
    paintRosettes(brush, rosettes, awning)

    oval(brush, 'rgba(32, 18, 58, 0.28)', left + 1, middle + 4, wide, 6)
    LONG_THINGS[thing](brush, left, middle, wide)
    // The ring goes the other side of it, and not in line with either end.
    const ringTall = Math.max(9, Math.round(ring * 0.3))
    const [ringLeft, ringTop] = [Math.round(width * 0.56), Math.min(front - 5 - ringTall, middle + 9)]
    paintRingLying(brush, ringLeft, ringTop, ring, ringTall, isYours)
    // How far across it is, chalked inside, for as long as you need it.
    if (tape === null)
      writeMiddle(brush, String(game.RING), ringLeft, ringTop + Math.floor(ringTall / 2) - 2, ring, CREAM)

    if (tape !== null) {
      const out = Math.round(tape * scale)
      const y = middle + 9
      outlined(brush, YELLOW, left, y, Math.max(3, out), 6)
      for (let mark = 5; mark < out - 2; mark += 5)
        box(brush, PLUM, left + mark, y + 1, 1, mark % 25 === 0 ? 3 : 2)
      outlined(brush, '#C9CED8', left + out - 3, y - 3, 11, 12)
      box(brush, CORAL, left + out, y, 5, 5)
    }

    const foot = height - 12
    if (eye) {
      // A bit of paper along the top of the strip, from here to there, shaded in with a pencil.
      const [from, to] = [onTheStrip(eye.from), onTheStrip(eye.to)]
      outlined(brush, CREAM, from, foot - 6, to - from + 1, 7)
      for (let x = from + 2; x < to - 1; x++)
        box(brush, '#8D82A3', x, foot - 5 + (to - x) % 5, 1, 1)
    }
    guesses.forEach(({ who, says: said }, index) => {
      const x = onTheStrip(said)
      paintFlag(brush, x, foot, 9, isMeasured && nearest === who ? YELLOW : FLAGS[index % FLAGS.length]!, who[0]!, x > width - 12)
    })
    if (isMeasured) {
      const at = onTheStrip(long)
      box(brush, PLUM, at - 1, front - 2, 3, height - front)
      box(brush, YELLOW, at, front - 1, 1, height - front - 2)
    }
    // Yours is the one with an arrow, over all the rest.
    const x = onTheStrip(says)
    box(brush, PLUM, x - 1, foot - 13, 3, 15)
    box(brush, '#FFFFFF', x, foot - 12, 1, 13)
    outlined(brush, isMeasured && nearest === null ? YELLOW : '#FFFFFF', Math.max(1, Math.min(width - 18, x - 8)), foot - 20, 17, 9)
    write(brush, 'You', Math.max(4, Math.min(width - 15, x - 5)), foot - 18, PLUM)
  }
}
