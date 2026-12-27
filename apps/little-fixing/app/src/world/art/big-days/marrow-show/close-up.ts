import type { Grower, marrowGame, Save } from '@ld/little-fixing-core'
import type { Brush } from '../../paint'
import { growers } from '@ld/little-fixing-core'
import { wordsWide, write } from '../../kit/letters'
import { box, CORAL, CREAM, outlined, PLUM, YELLOW } from '../../paint'
import { drawMarrow, DRESSED } from './marrow'
import { drawCloth, paintAllotment, standBehind } from './show'

/** One marrow, as big as it will go, with your callipers on it and whoever grew it standing right behind. */

type Measure = marrowGame.Measure

export interface CloseUpPlan {
  width: number
  height: number
  /** The back edge of the cloth, and what a marrow lies on. */
  cloth: number
  base: number
  /** Pixels to the millimetre. */
  scale: number
}

const LONGEST = 540
export function planCloseUp(width: number, height: number): CloseUpPlan {
  const base = height - (height >= 150 ? 42 : 23)
  return { width, height, cloth: base - 9, base, scale: Math.min(0.34, (width - 26) / LONGEST) }
}

export interface CloseUp {
  show: marrowGame.Show
  at: number
  /** The callipers, and how far shut they are, from 0 to 1. Null when they are in your pocket. */
  on: { measure: Measure, shut: number } | null
  /** All three, for the row of six at the top. */
  isDone: readonly boolean[]
  marked: readonly number[]
  clock: number
}

const [STEEL, STEEL_LIGHT, STEEL_DARK] = ['#B9C1D0', '#E4E9F0', '#8790A4']
/** How far open they start. */
const OPEN = 26

export function createCloseUpPainter(plan: CloseUpPlan, save: Save, hasLongJaws: boolean) {
  const { width, height, cloth, base, scale } = plan
  const behind = paintAllotment(width, height, save)

  return (brush: Brush, { show, at, on, isDone, marked, clock }: CloseUp) => {
    const { who, sizes } = show[at]!
    const grower = who as Grower
    const long = Math.round(sizes.length * scale)
    const tall = Math.round(sizes.middle * scale)
    const left = Math.round((width - long) / 2) + 1
    brush.drawImage(behind, 0, 0)
    // Everybody else, a bit further off, when there is a bit further off for them to be.
    if (height >= 150)
      show.forEach(({ who: other }, index) => Math.abs(index - at) > 1 && standBehind(brush, other, width * (index + 0.5) / show.length, height * 0.5 + (index % 2) * 5, { away: index % 2 ? 'left' : 'right' }))
    // Whoever has the marrow each side of this one, and whoever has this one, who cannot help looking once the callipers are out.
    const feet = Math.min(cloth + 2, base - tall + 14)
    for (const [neighbour, x, away] of [[at - 1, 10, 'left'], [at + 1, width - 10, 'right']] as const) {
      const other = show[neighbour]
      if (other)
        standBehind(brush, other.who, x, feet - 6, { isLooking: on !== null && on.shut < 1, away })
    }
    const sway = Math.round(Math.sin(clock * 1.7) * 1.4)
    standBehind(brush, who, width * 0.4 + sway, feet - 2, { isLooking: on !== null || Math.sin(clock * 0.9) > 0.7, away: Math.sin(clock * 0.45) > 0 ? 'left' : 'right' })

    drawCloth(brush, cloth, width, height)
    box(brush, 'rgba(32, 18, 58, 0.2)', left + 4, base - 1, long - 10, 4)
    drawMarrow(brush, grower, sizes, left, base, scale)
    DRESSED[grower](brush, left + Math.round(long * 0.66), base - tall, base)
    drawCard(brush, `${who}: ${growers[grower].card}`, width, base + 6, marked.includes(at))
    if (on)
      drawCallipers(brush, on.measure, Math.round((1 - on.shut) * OPEN), { left, long, tall, stalk: Math.round(sizes.stalk * scale), base }, hasLongJaws, on.shut >= 1 ? sizes[on.measure] : null)
    drawRow(brush, at, isDone, marked)
  }
}

/** On the front of the table, with your question mark by it if there is one. */
function drawCard(brush: Brush, words: string, width: number, y: number, isMarked: boolean) {
  const wide = wordsWide(words) + 10
  const x = Math.round((width - wide) / 2)
  outlined(brush, CREAM, x, y, wide, 11)
  box(brush, '#E9D9BF', x + 1, y + 9, wide - 2, 1)
  write(brush, words, x + 5, y + 3, PLUM)
  if (isMarked) {
    outlined(brush, YELLOW, x + wide + 2, y, 11, 11)
    write(brush, '?', x + wide + 6, y + 3, PLUM)
  }
}

/** Six along the top: where you are, which you have measured all of, and which have a question mark. */
function drawRow(brush: Brush, at: number, isDone: readonly boolean[], marked: readonly number[]) {
  outlined(brush, 'rgba(255, 248, 234, 0.94)', 3, 3, isDone.length * 9 + 6, 11)
  isDone.forEach((done, index) => {
    const x = 7 + index * 9
    if (index === at)
      box(brush, PLUM, x - 1, 11, 8, 1)
    box(brush, PLUM, x, 6, 6, 4)
    box(brush, marked.includes(index) ? YELLOW : done ? '#5B9A3F' : '#D9CFC0', x + 1, 7, 4, 2)
  })
}

interface Lying {
  left: number
  long: number
  tall: number
  stalk: number
  base: number
}

/** Along the top for the length, and up and down for the other two. */
function drawCallipers(brush: Brush, measure: Measure, open: number, { left, long, tall, stalk, base }: Lying, hasLongJaws: boolean, says: number | null) {
  const centre = base - Math.round(tall / 2)
  if (measure === 'length') {
    const beam = base - tall - 9
    outlined(brush, STEEL, left - 6, beam, long + open + 16, 7)
    ruled(brush, left, beam + 1, long + open, true)
    for (const [x, isRight] of [[left - 6, false], [left + long + open, true]] as const)
      jaw(brush, x, beam + 2, 6, centre - beam + 4, hasLongJaws, isRight)
    return reads(brush, left + long + open - 9, beam - 5, says)
  }
  const deep = measure === 'middle' ? tall : stalk
  const x = left + Math.round(long * (measure === 'middle' ? 0.62 : 0.06))
  const [top, foot] = [centre - Math.round(deep / 2) - open, centre + Math.round(deep / 2)]
  outlined(brush, STEEL, x - 3, top - 9, 7, foot - top + 15)
  ruled(brush, x - 2, top, foot - top, false)
  for (const y of [top - 5, foot])
    jaw(brush, x - 10, y, 21, 6, hasLongJaws, false)
  reads(brush, x - 9, top - 17, says)
}

/** Printed, or a wooden spoon with some string round it. */
function jaw(brush: Brush, x: number, y: number, wide: number, tall: number, isPrinted: boolean, isRight: boolean) {
  outlined(brush, isPrinted ? CORAL : '#D9A86C', x, y, wide, tall)
  if (isPrinted) {
    for (let line = 2; line < tall - 1; line += 2)
      box(brush, '#C94C3C', x + 1, y + line, wide - 2, 1)
    return
  }
  box(brush, '#EFC78F', x + 1, y + 1, wide - 2, 1)
  if (tall > wide)
    outlined(brush, '#D9A86C', x - (isRight ? 1 : 2), y + tall - 6, wide + 3, 8)
  else
    outlined(brush, '#D9A86C', x - 4, y - 1, 8, tall + 2)
  box(brush, CREAM, tall > wide ? x + 1 : x + 8, tall > wide ? y + 2 : y + 1, tall > wide ? wide - 2 : 4, tall > wide ? 2 : tall - 2)
}

function ruled(brush: Brush, x: number, y: number, long: number, isFlat: boolean) {
  box(brush, STEEL_LIGHT, x, y, isFlat ? long : 1, isFlat ? 1 : long)
  for (let mark = 2; mark < long; mark += 4)
    box(brush, STEEL_DARK, isFlat ? x + mark : x + 2, isFlat ? y + 2 : y + mark, isFlat ? 1 : 3, isFlat ? 3 : 1)
}

/** What it says, on its own little window. */
function reads(brush: Brush, x: number, y: number, says: number | null) {
  outlined(brush, STEEL_DARK, x, y, 21, 13)
  box(brush, '#D9EFC0', x + 2, y + 2, 17, 9)
  const words = says === null ? '---' : String(says)
  write(brush, words, x + 2 + Math.floor((17 - wordsWide(words)) / 2), y + 4, PLUM)
}
