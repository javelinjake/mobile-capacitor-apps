import type { Person, Seating, Wedding } from '../types'
import { GAME } from '../config'
import { openingSeating, seat, standUp, whoIsIn } from './table'

/** Guests pencilled in above an empty chair, by chair. */
export type Pencil = Record<number, Person[]>

/** One wedding being worked on. Everything the table screen needs to carry on where you left off. */
export interface Playing {
  seating: Seating
  pencil: Pencil
  /** How often Keith has been put in a different chair. */
  keithMoves: number
  /** Which hints have been shown, by their place in the list, in the order they were asked for. */
  hintsShown: number[]
  /** Time spent looking at the table, in seconds. */
  seconds: number
  /** Earlier seatings, newest last, for undo. */
  before: Seating[]
}

export function startPlaying(wedding: Wedding): Playing {
  return { seating: openingSeating(wedding), pencil: {}, keithMoves: 0, hintsShown: [], seconds: 0, before: [] }
}

function remember(playing: Playing): Seating[] {
  return [...playing.before, playing.seating].slice(-GAME.undoSteps)
}

/** Keith counts as moved when he is put in a chair he was not in. Being swapped out by somebody else counts too. */
function keithWasMoved(before: Seating, after: Seating): boolean {
  return after.keith !== undefined && after.keith !== before.keith
}

function changeSeating(playing: Playing, seating: Seating): Playing {
  if (seating === playing.seating)
    return playing
  const keithMoves = playing.keithMoves + (keithWasMoved(playing.seating, seating) ? 1 : 0)
  return { ...playing, seating, keithMoves, before: remember(playing) }
}

export function moveGuest(wedding: Wedding, playing: Playing, person: Person, chair: number): Playing {
  return changeSeating(playing, seat(wedding, playing.seating, person, chair))
}

export function sendBack(wedding: Wedding, playing: Playing, person: Person): Playing {
  return changeSeating(playing, standUp(wedding, playing.seating, person))
}

/** Puts the last move back. Keith was still moved, so his count stays. */
export function undo(playing: Playing): Playing {
  const last = playing.before.at(-1)
  if (last === undefined)
    return playing
  return { ...playing, seating: last, before: playing.before.slice(0, -1) }
}

/** Pencils a guest in above a chair, or rubs them out. Three at most, so a fourth changes nothing. */
export function togglePencil(playing: Playing, chair: number, person: Person): Playing {
  if (whoIsIn(playing.seating, chair) !== undefined)
    return playing
  const marks = playing.pencil[chair] ?? []
  const already = marks.includes(person)
  if (!already && marks.length >= GAME.pencilMarks)
    return playing
  const next = already ? marks.filter(other => other !== person) : [...marks, person]
  const pencil = { ...playing.pencil, [chair]: next }
  if (next.length === 0)
    delete pencil[chair]
  return { ...playing, pencil }
}

/**
 * The next hint worth giving: the first one about a guest who is not in the right chair yet and that has not been
 * shown. When every useful one has been shown, the first useful one again. Nothing when everybody is right.
 */
export function nextHint(wedding: Wedding, playing: Playing): number | null {
  const useful = wedding.hints.flatMap((hint, index) => {
    const chair = wedding.answer.indexOf(hint.about)
    return playing.seating[hint.about] === chair ? [] : [index]
  })
  const fresh = useful.find(index => !playing.hintsShown.includes(index))
  return fresh ?? useful[0] ?? null
}

export function showHint(playing: Playing, hint: number): Playing {
  if (playing.hintsShown.includes(hint))
    return playing
  return { ...playing, hintsShown: [...playing.hintsShown, hint] }
}
