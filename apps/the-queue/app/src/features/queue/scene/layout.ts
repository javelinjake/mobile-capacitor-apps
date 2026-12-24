import type { Queue } from '@ld/the-queue-core'
import { BIGGER_PEOPLE, MOST_DRAWN, PLACES, wayThere } from '@ld/the-queue-core'

/**
 * Where everybody stands. The picture is 390 wide and 400 tall, the size it was drawn at, and is lined up with the bottom:
 * a short phone loses the top of it. The queue starts far away and folds towards you, each row nearer and bigger.
 */
export const SCENE = { width: 390, height: 400 }

export interface Row {
  /** Counting from the front of the queue. */
  number: number
  /** Where their feet are. */
  y: number
  scale: number
  /** Where the one nearest the front stands. */
  frontX: number
  /** 1 if the queue goes off to the right from there, -1 if it goes to the left. */
  direction: 1 | -1
  /** From one person to the next. */
  spacing: number
  people: number
  /** How many are in the rows before this one. */
  before: number
  /** Whether they shuffle up when somebody joins. The ones at the door have nowhere to go. */
  shuffles: boolean
}

export interface Layout {
  rows: Row[]
  /** The line the queue stands on. */
  ground: string
}

const NEAREST = { y: 377, scale: 1.08 }
/** Each row is this much of the one in front of it, until there are so many that the furthest would be a speck. */
const FURTHER_AWAY = 0.79
const SMALLEST = 0.5
/** From one row's feet to the next, for people of size 1. */
const BETWEEN_ROWS = 101
/** Everybody's feet are this far above the line. */
const LINE_BELOW = 3
/** The line goes on this far past each side, for a screen wider than the picture. */
const PAST_THE_EDGE = 400

/** How many rows there are on getting to each place, and by the time they leave. */
const ROWS_AT: { from: number, to: number }[] = [{ from: 1, to: 3 }, { from: 1, to: 3 }, { from: 2, to: 5 }, { from: 3, to: 6 }, { from: 2, to: 4 }, { from: 1, to: 3 }]
/** The highest the furthest row may stand at each place, so what's behind it still shows. */
const TOP_AT = [0, 238, 141, 96, 196, 252]
/** Round the corner, the corner itself: how far across it is, and how far above the first row the door is. */
export const CORNER = { x: 212, above: 98 }

/** People further away stand a touch further apart, for their size. */
const spacingFor = (scale: number) => scale * (27.7 - 4.3 * scale)

/** How many rows the queue is folded into. One more each time it's a bit further along. */
export function rowsAt(q: Queue): number {
  const rows = ROWS_AT[q.place]
  return rows ? Math.min(rows.to, rows.from + Math.floor(wayThere(q) * (rows.to - rows.from + 1))) : 0
}

/** Outside the door: everybody's drawn, one by one, in as many rows as it takes. */
function outsideTheDoor(people: number, size: number): Layout {
  const scale = 1.05 * size
  const spacing = 26 * size
  const fits = (from: number, to: number) => Math.floor((to - from) / spacing) + 1
  const [inFirst, inEach] = [fits(108, 368), fits(22, 372)]
  const count = 1 + Math.ceil(Math.max(0, people - inFirst) / inEach)
  // One row stands in the middle of the picture. More of them start from the bottom.
  const nearest = count === 1 ? 337 : NEAREST.y
  const between = Math.min(60 * size, 226 / count)
  const rows: Row[] = []
  for (let before = 0; rows.length < count;) {
    const isFirst = rows.length === 0
    const direction = rows.length % 2 === 0 ? 1 : -1
    const here = Math.min(people - before, isFirst ? inFirst : inEach)
    const frontX = isFirst ? 108 : direction === 1 ? 22 : 372
    rows.push({ number: rows.length, y: nearest - (count - 1 - rows.length) * between, scale, spacing, direction, frontX, people: here, before, shuffles: false })
    before += here
  }
  return { rows, ground: rows.map(row => `M${-PAST_THE_EDGE} ${row.y + LINE_BELOW}H${SCENE.width + PAST_THE_EDGE}`).join('') }
}

/** Rows that fold back and forth towards you, `count` of them, no higher than `top`. */
function foldedRows(count: number, top: number, size: number): { y: number, scale: number }[] {
  const step = Math.max(FURTHER_AWAY, count > 1 ? (SMALLEST / NEAREST.scale) ** (1 / (count - 1)) : 1)
  const scales = Array.from({ length: count }, (_, index) => NEAREST.scale * step ** (count - 1 - index) * size)
  const gaps = scales.map((scale, index) => index === 0 ? 0 : BETWEEN_ROWS * Math.sqrt(scale))
  const all = gaps.reduce((sum, gap) => sum + gap, 0)
  const squash = Math.min(1, (NEAREST.y - top) / Math.max(1, all))
  let y = NEAREST.y - all * squash
  return scales.map((scale, index) => {
    y += gaps[index]! * squash
    return { y, scale }
  })
}

/** A row that goes from one side of the picture to the other, with somebody half off each edge. */
function acrossThePicture(at: { y: number, scale: number }, number: number, before: number): Row {
  const direction = number % 2 === 0 ? 1 : -1
  const spacing = spacingFor(at.scale)
  const edge = 18 - spacing
  const people = Math.ceil((SCENE.width - 2 * edge) / spacing) + 1
  return { ...at, number, direction, spacing, before, people: Math.min(people, MOST_DRAWN - before), frontX: direction === 1 ? edge : SCENE.width - edge, shuffles: true }
}

/** The first row has the front of the queue in it, in the places where you can still see the front. */
function startFrom(row: Row, frontX: number, shuffles: boolean) {
  row.people -= Math.floor((frontX - row.frontX) / row.spacing)
  row.frontX = frontX
  row.shuffles = shuffles
}

/** One line that everybody stands on, turning round at each side. */
function foldedGround(ys: number[], start: string): string {
  const [left, right, corner] = [2, SCENE.width - 2, 14]
  let path = start
  ys.slice(1).forEach((next, index) => {
    const from = ys[index]!
    const [edge, inwards] = index % 2 === 0 ? [right, -corner] : [left, corner]
    path += `H${edge + inwards}Q${edge} ${from} ${edge} ${from + corner}V${next - corner}Q${edge} ${next} ${edge + inwards} ${next}`
  })
  return `${path}H${ys.length % 2 === 0 ? -PAST_THE_EDGE : SCENE.width + PAST_THE_EDGE}`
}

/** Where everybody is, from how many there are, how many rows they're in, and whether the player wants bigger people. */
export function layoutFor({ place, people, rows: rowCount, bigger }: { place: number, people: number, rows: number, bigger: boolean }): Layout {
  const size = bigger ? BIGGER_PEOPLE : 1
  if (place === 0)
    return outsideTheDoor(Math.min(Math.floor(people), PLACES[1].people - 1), size)
  const howMany = ROWS_AT[place]
  // All the way round there are no rows: everybody's in a ring.
  if (!howMany)
    return { rows: [], ground: '' }

  // Fewer rows of bigger people, but never fewer than the place starts with.
  const count = Math.max(howMany.from, Math.round(rowCount / size))
  const rows: Row[] = []
  for (const at of foldedRows(count, TOP_AT[place]!, size)) {
    const last = rows.at(-1)
    rows.push(acrossThePicture(at, rows.length, last ? last.before + last.people : 0))
  }

  const first = rows[0]!
  const ys = rows.map(row => row.y + LINE_BELOW)
  let start = `M${-PAST_THE_EDGE} ${ys[0]}`
  if (place === 1) {
    startFrom(first, CORNER.x + 20 * first.scale, true)
    start = `M${-PAST_THE_EDGE} ${ys[0]! - CORNER.above}H${CORNER.x}V${ys[0]}`
  }
  if (place === 3)
    startFrom(first, 26 + 65 * first.scale, false)
  return { rows, ground: foldedGround(ys, start) }
}

/** How many people are in the picture. */
export function peopleDrawn(layout: Layout): number {
  return layout.rows.reduce((sum, row) => sum + row.people, 0)
}

/** How many times everyone has shuffled up one: once for each new person drawn, however many each of them stands for. */
export function shufflesSoFar(q: Pick<Queue, 'place' | 'people'>, drawn: number): number {
  return q.place === 0 ? 0 : Math.max(0, Math.floor(Math.log(q.people / PLACES[q.place]!.people) * drawn + 1e-6))
}
