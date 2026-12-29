import type { How, Thing } from './things'

/** Where everything goes on the bench, in art pixels. One art pixel is a whole number of points, so all of them are square. */
export interface Bench {
  width: number
  height: number
  how: How
  /** The top of the beam, or of the tape. */
  line: number
  /** What the first jaw touches, or the hook at the end of the tape. It never moves. */
  left: number
  /** From there to where the other one touches. */
  span: number
  /** How far the moving one starts from touching. Less than 0 when it starts inside, and moves right. */
  open: number
  /** How far past touching it can go, the same way. Always more than `SNAP`. */
  past: number
  /** How far the big jaws go down from the beam, and the small ones up from it. */
  below: number
  above: number
  /** The middle of the thing, or its top when a tape runs along it. */
  thing: { at: number, by: 'middle' | 'top', tall: number }
}

export const BEAM = 22
export const TAPE = 8
/** The box with the reading in it, which moves with the jaw. `above` is how much of it is over the line. */
export const HOUSING = { width: 58, height: 34, above: 23 }
export const CASE = { width: 58, height: 38, above: 28 }
/** The glass the reading is on, from the corner of the housing. */
export const GLASS = { x: 5, y: 6, width: 48, height: 20 }
/** How thick a small jaw is. Closed, they lie side by side. */
export const SMALL_JAW = 5

/** How wide a big jaw is where it leaves the beam. */
export const JAW = 22
/** A small jaw that is not wanted only just shows. */
const SMALL_SHOWING = 20
/** With the small jaws closed: one, the line between them, and the other. */
const CLOSED = 2 * SMALL_JAW + 2
const LEAST_TAPE = 8
/** Within this of the right place, it goes there by itself: about as near as a thumb can get. */
export const SNAP = 4
/** How far past the right place it goes, at the least and at the most. More of a big thing, and never the same for long. */
const LEAST_PAST = 8
const MORE_PAST = 16
/** The widest anything is drawn, so a tablet does not have you dragging right across it. */
const WIDEST = { outside: 78, inside: 76, tape: 128 }
const MOST_OPEN = 50
/** However little room there is, there is something to see and somewhere to slide. */
const LEAST_SPAN = 18
const LEAST_OPEN = 12

const clamp = (value: number, least: number, most: number) => Math.max(least, Math.min(most, value))

/** Small things are drawn smaller, though nothing like as small as they are. */
const lookOf = (mm: number) => clamp(0.6 + 0.4 * Math.log(mm / 1.5) / Math.log(30), 0.6, 1)

type Place = Omit<Bench, 'width' | 'height' | 'how'>

/** Android takes a slide from the edge of the screen for Back, so what you slide keeps this far in from the right, where there is room. */
const edgeIn = (width: number) => clamp(Math.round(width * 0.075), 2, 20)

/** Somewhere from 0 to 1, always the same for the same size, so the right place is never the same distance along twice running. */
const somewhere = (mm: number) => Math.round(mm * 10) * 37 % 100 / 100
const pastFor = (mm: number, room: number) => LEAST_PAST + Math.round(Math.min(MORE_PAST, Math.max(0, room)) * somewhere(mm))

export function benchFor(width: number, height: number, { how, along }: Pick<Thing, 'how' | 'along'>, mm: number): Bench {
  const place = how === 'tape' ? alongIt(width, height, along, mm) : how === 'inside' ? insideIt(width, height, mm) : roundIt(width, height, mm)
  return { width, height, how, ...place }
}

/** Points left for the jaws once the housing has its place on the right. */
const roomIn = (width: number) => width - HOUSING.width - edgeIn(width)

/** The big jaws, hanging down from a beam near the top. */
function roundIt(width: number, height: number, mm: number): Place {
  const left = JAW + 4
  const line = clamp(Math.round((height - 98) / 2.2), HOUSING.above + 1, 84)
  const under = height - line - BEAM
  const middle = Math.min(Math.round(under / 2), 68)
  const tall = 2 * Math.min(middle - 3, under - middle - 3)
  const room = roomIn(width) - left
  const span = Math.max(LEAST_SPAN, Math.round(Math.min(WIDEST.outside, room * 0.62, tall) * lookOf(mm)))
  return {
    line,
    left,
    span,
    open: clamp(room - span, LEAST_OPEN, MOST_OPEN),
    past: pastFor(mm, span / 2 - LEAST_PAST),
    below: Math.min(middle + 26, under - 10),
    above: SMALL_SHOWING,
    thing: { at: line + BEAM + middle, by: 'middle', tall },
  }
}

/** The small jaws, reaching up from a beam near the bottom. */
function insideIt(width: number, height: number, mm: number): Place {
  const left = 38
  const line = height - BEAM - clamp(Math.round((height - 110) * 0.35), 3, 40)
  const free = line - HOUSING.above - 2
  const tall = Math.min(free - 4, 116)
  const at = Math.round(free - tall / 2)
  const room = roomIn(width) - left
  const span = Math.max(CLOSED + LEAST_OPEN, Math.round(Math.min(WIDEST.inside, room - LEAST_PAST, tall - 20) * lookOf(mm)))
  return { line, left, span, open: CLOSED - span, past: pastFor(mm, room - span - LEAST_PAST), below: height - line, above: line - at + 9, thing: { at, by: 'middle', tall } }
}

/** The tape, along the top of something or across the middle of it. */
function alongIt(width: number, height: number, along: Thing['along'], mm: number): Place {
  const left = 14
  const room = roomIn(width) - left
  // What is left over goes past the end of it, so a long thing ends somewhere else each time.
  const past = pastFor(mm, room / 4 - LEAST_PAST)
  const span = clamp(room - past, LEAST_TAPE + LEAST_OPEN, WIDEST.tape)
  const reach = { left, span, open: LEAST_TAPE - span, past, below: 0, above: 0 }
  if (along === 'middle') {
    const line = Math.round((height - TAPE) / 2)
    return { ...reach, line, thing: { at: line + TAPE / 2, by: 'middle', tall: Infinity } }
  }
  const line = clamp(Math.round((height - 70) / 2), CASE.above + 3, 80)
  const top = line + TAPE
  return { ...reach, line, thing: { at: top, by: 'top', tall: height - top - 4 } }
}

/** The top of the box with the reading in it. */
export const housingAt = ({ how, line }: Bench): number => line - (how === 'tape' ? CASE : HOUSING).above

/** Where the moving jaw is. `gap` is 1 as it starts, 0 when it touches, and less than 0 once it has gone past. */
export const jawAt = ({ left, span, open }: Bench, gap: number): number => Math.round(left + span + gap * open)

/** The least `gap` can be: as far past the right place as it goes. */
export const mostPast = ({ open, past }: Pick<Bench, 'open' | 'past'>): number => -past / Math.abs(open)

/** What it reads there, in millimetres. */
export const readingAt = ({ span, open }: Pick<Bench, 'span' | 'open'>, mm: number, gap: number): number => mm * (1 + gap * open / span)
