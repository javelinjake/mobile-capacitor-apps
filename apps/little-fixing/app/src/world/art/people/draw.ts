import { mirrored, picture, PLUM, stamp } from '../paint'

/** Turns rows of letters into somebody who can stand, walk and blink. Three drawn views; left is right the other way round. */

export const PERSON = { width: 14, height: 26 }
/** Head and shoulders. */
export const PORTRAIT = { width: 14, height: 18 }
const SHOULDERS = 4
export type Look = 'down' | 'up' | 'right' | 'left'
export type Step = 'stand' | 'left' | 'right' | 'blink'
export type Person = Record<Look, Record<Step, HTMLCanvasElement>>
export type View = Exclude<Look, 'left'>

/** Standing legs. The two walking frames have one row more, because the body above them has lifted a pixel. */
export interface Legs {
  stand: string[]
  left: string[]
  right: string[]
}

export interface Body {
  front: string[]
  /** From behind, when it is not the same as the front. */
  back?: string[]
  side: string[]
  frontLegs: Legs
  sideLegs: Legs
}

export interface Figure {
  head: Record<View, string[]>
  /** Hair, a scarf or a beard that hangs over the body, from the top row of the body down. */
  over?: Partial<Record<View, string[]>>
  body: Body
  colours: Record<string, string>
}

/** The outline and the eyes are the same plum on everybody. */
export const INK = { K: PLUM, E: PLUM }

/** Eyes shut: the top pixel of each eye goes, and one dark line is left. Half-shut eyes have no top pixel, so they go pale. */
export function shutEyes(head: string[]): string[] {
  const rows = head.flatMap((row, index) => row.includes('E') ? [index] : [])
  return head.map((row, index) => index === rows[0] ? row.replaceAll('E', rows.length > 1 ? 'S' : 's') : row)
}

/** Everything above the legs, for one view. */
export function bodyRows(body: Body, view: View): string[] {
  if (view === 'right')
    return body.side
  return view === 'up' ? body.back ?? body.front : body.front
}

export function legsFor(body: Body, view: View): Legs {
  return view === 'right' ? body.sideLegs : body.frontLegs
}

function draw(figure: Figure, view: View, step: Step) {
  const legs = legsFor(figure.body, view)
  const body = bodyRows(figure.body, view)
  const head = step === 'blink' ? shutEyes(figure.head[view]) : figure.head[view]
  // Everybody’s feet are on the bottom row, and everything else is built up from there.
  const waist = PERSON.height - legs.stand.length - (step === 'left' || step === 'right' ? 1 : 0)
  const neck = waist - body.length
  return picture(PERSON.width, PERSON.height, (brush) => {
    stamp(brush, head, figure.colours, 0, neck - head.length)
    stamp(brush, body, figure.colours, 0, neck)
    stamp(brush, figure.over?.[view] ?? [], figure.colours, 0, neck)
    stamp(brush, legs[step === 'blink' ? 'stand' : step], figure.colours, 0, waist)
  })
}

export function paintFigure(figure: Figure): Person {
  const look = (view: View) => ({
    stand: draw(figure, view, 'stand'),
    left: draw(figure, view, 'left'),
    right: draw(figure, view, 'right'),
    blink: draw(figure, view, 'blink'),
  })
  const right = look('right')
  return {
    down: look('down'),
    up: look('up'),
    right,
    left: { stand: mirrored(right.stand), left: mirrored(right.left), right: mirrored(right.right), blink: mirrored(right.blink) },
  }
}

/** Head and shoulders from the front, resting on the bottom edge. */
export function paintPortrait({ head, body, over, colours }: Figure): HTMLCanvasElement {
  const neck = PORTRAIT.height - SHOULDERS
  return picture(PORTRAIT.width, PORTRAIT.height, (brush) => {
    stamp(brush, head.down, colours, 0, neck - head.down.length)
    stamp(brush, body.front.slice(0, SHOULDERS), colours, 0, neck)
    stamp(brush, over?.down?.slice(0, SHOULDERS) ?? [], colours, 0, neck)
  })
}

/** Does something the first time it is asked, and hands back the same answer from then on. */
export function kept<Key, Made>(make: (key: Key) => Made): (key: Key) => Made {
  const made = new Map<Key, Made>()
  return (key) => {
    if (!made.has(key))
      made.set(key, make(key))
    return made.get(key)!
  }
}
