import type { Board, Cog, Peg } from './boards'
import type { Drawing } from './drawing'
import type { GearsState, Turning } from './gears'
import type { ShapeState } from './shape'
import type { Lay, WayFacts } from './way'
import { NOT_THERE, shownOf, THERE } from './drawing'
import { inTheTray, isAt, mesh, rightWay } from './gears'
import { lying } from './way'

/**
 * What a screen reader is told at the bench, so that each skill can be played without seeing it: rows of a drawing as
 * numbers, pegs as places, and which way everything goes round. It says what there is to see, and never the answer.
 */

const capital = (words: string) => `${words[0]!.toUpperCase()}${words.slice(1)}`
const some = (count: number, one: string) => `${count} ${one}${count === 1 ? '' : 's'}`
const joined = (all: string[]) => all.length > 1 ? `${all.slice(0, -1).join(', ')} and ${all.at(-1)}` : all[0] ?? ''

// Which way up.
export const LAY_NAMES: Record<Lay, string> = { flat: 'Flat', side: 'On its side', standing: 'Standing up' }

/** How it is lying: "Standing up. The layers are stacked along its length. It gets pulled along its height. It needs no props." */
export function layAloud(way: WayFacts, lay: Lay): string {
  const { up, needsProps } = lying(way, lay)
  return `${LAY_NAMES[lay]}. The layers are stacked along its ${up}. It gets pulled along its ${way.pull}. ${needsProps ? 'It overhangs, so it needs props.' : 'It needs no props.'}`
}

/** After "Bend one and see". */
export function bentAloud(way: WayFacts, lay: Lay): string {
  return `${LAY_NAMES[lay]}: you bend one. ${lying(way, lay).holds ? 'It holds.' : 'Ping. It snaps between the layers.'}`
}

// Drawing it.
/** The squares of a row that are one thing, counted from one: "2 to 4, 7". */
function runsOf(row: string, square: string): string[] {
  return [...row.matchAll(new RegExp(`[${square}]+`, 'g'))].map(({ 0: run, index }) => run.length === 1 ? `${index + 1}` : `${index + 1} to ${index + run.length}`)
}

function squaresAloud(row: string): string {
  const runs = runsOf(row, THERE)
  if (runs.length === 0)
    return row.includes(NOT_THERE) ? 'nothing there' : 'gone'
  return runs.length === 1 && !runs[0]!.includes('to') ? `square ${runs[0]} is there` : `squares ${joined(runs)} are there`
}

/** "Row 3: squares 2 to 4 are there." The same for yours, for a photograph, and for the half that is left. */
export function rowAloud(row: string, down: number): string {
  return `Row ${down + 1}: ${squaresAloud(row)}.`
}
export const rowsAloud = (rows: readonly string[]): string[] => rows.map(rowAloud)

/** What you have to go on, a sentence at a time. */
export function clueAloud(drawing: Drawing): string[] {
  const shown = shownOf(drawing)
  switch (shown.kind) {
    case 'half':
      return [
        `The ${shown.has} half of ${drawing.name} is still there. The other half has gone.`,
        shown.other === 'mirrored' ? 'It was the same on both sides, like something in a mirror.' : 'One end was the other end, turned right round.',
        ...rowsAloud(shown.rows),
      ]
    case 'photograph':
      return [
        `An old photograph of ${drawing.name}, with ${shown.beside} beside it.`,
        `In the photograph ${shown.beside} is ${some(shown.inPhoto, 'square')} across. A real one is ${some(shown.really, 'square')}.`,
        ...rowsAloud(shown.rows),
      ]
    case 'smudged': {
      const isAcross = shown.runs === 'across'
      const long = (squares: number) => isAcross ? `${some(squares, 'square')} across` : some(squares, 'row')
      const fills = (profile: string) => isAcross ? `rows ${joined(runsOf(profile, THERE))}` : `squares ${joined(runsOf(profile, THERE))} of each`
      return [
        `A drawing of ${drawing.name}, with a smudge on it. All of it is ${long(shown.whole)}, starting at ${isAcross ? 'square' : 'row'} 1.`,
        ...shown.bands.map(({ name, squares, profile }) => `${capital(name)}: ${squares === null ? 'the number has gone' : long(squares)}. It fills ${fills(profile)}.`),
      ]
    }
  }
}

/** After "Hold it up". How many, and never which. */
export function wrongAloud({ wrong }: Pick<ShapeState, 'wrong'>): string {
  if (wrong === null)
    return ''
  return wrong === 0 ? 'Every square is right.' : `${some(wrong, 'square')} ${wrong === 1 ? 'is' : 'are'} wrong.`
}

// Gears.
export const placeAloud = ({ across, down }: Peg): string => `${across} across, ${down} down`

export function pegAloud({ on }: Pick<GearsState, 'on'>, peg: Peg): string {
  const gear = on.find(one => isAt(one, peg))
  return `Peg ${placeAloud(peg)}: ${gear ? `a gear of size ${gear.size}` : 'empty'}.`
}

/** The board before you touch it, and what is in the tray. */
export function boardAloud(state: Pick<GearsState, 'board' | 'on'>): string[] {
  const { board } = state
  const tray = inTheTray(state)
  return [
    `${capital(board.handle)} turns the gear at ${placeAloud(board.turns)}. It’s size ${board.turns.size}, and it goes clockwise.`,
    `${capital(board.thing)} is on the gear at ${placeAloud(board.must)}. It’s size ${board.must.size}, and it ought to go ${rightWay(board)}.`,
    'Two gears touch when, from middle to middle, they are as far apart as their two sizes added up.',
    tray.length > 0 ? `In the tray: ${tray.length === 1 ? 'a gear' : 'gears'} of size ${joined(tray.map(String))}.` : 'The tray is empty.',
  ]
}

/** Once one is on: what it touches, which anybody looking can see straight away. */
export function touchingAloud({ board, on }: Pick<GearsState, 'board' | 'on'>, gear: Cog): string {
  const touching = [board.turns, ...on, board.must].filter(other => mesh(gear, other)).map(other => `the gear at ${placeAloud(other)}`)
  return touching.length > 0 ? `It touches ${joined(touching)}.` : 'It doesn’t touch anything.'
}

/** Why one will not go on. */
export function tooCloseAloud(other: Cog): string {
  return `That won’t go on. It’s too close to the gear at ${placeAloud(other)}.`
}

/** After "Turn it": every gear in the order it starts, and how it ended. */
export function turningAloud(board: Board, { going, stuck, goes }: Turning): string[] {
  const inBetween = going.filter(({ gear }) => gear !== board.must).map(({ gear, way }) => `The gear at ${placeAloud(gear)} goes ${way}.`)
  if (stuck)
    return [...inBetween, `It sticks at ${placeAloud(stuck)}. That one is being pushed both ways at once.`]
  const last = going.find(({ gear }) => gear === board.must)
  if (!last)
    return [...inBetween, `${capital(board.thing)} doesn’t move. Nothing reaches it.`]
  return [...inBetween, `${capital(board.thing)} goes ${last.way}. ${goes === 'right' ? 'That is the right way.' : 'That is backwards.'}`]
}
