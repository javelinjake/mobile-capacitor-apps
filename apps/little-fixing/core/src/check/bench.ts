import type { Board } from '../bench/boards'
import type { Drawing, SmudgedClue } from '../bench/drawing'
import type { Part, Village } from '../rules/types'
import { isSameRow, solve } from '../bench/board-maker'
import { boards, PEGS_ACROSS, PEGS_DOWN } from '../bench/boards'
import { ACROSS, isInOnePiece, NOT_THERE, shownOf, THERE, underTheSmudge, workOut } from '../bench/drawing'
import { inTheTray, isAt } from '../bench/gears'
import { asPiece, lensPieces } from '../bench/lens-pieces'
import { drawings } from '../bench/shapes'
import { howItLay, LAYS } from '../bench/way'
import { everyPart } from '../rules/items'

/** The lens gear goes to the bench eight times, so each piece is read as a part of its own. */
const piecesOf = (part: Part): Part[] => lensPieces.map((_, index) => ({ ...asPiece(part, index + 1), name: `${part.name}, piece ${index + 1}` }))

/** Checks which way up everything goes, every drawing and every board of pegs: one right answer each, and it can be found. */
export function checkBench(village: Village): string[] {
  return [
    ...everyPart(village).flatMap(part => part.pieces ? piecesOf(part) : [part]).flatMap(checkPartAtTheBench),
    ...Object.values(boards).flatMap(checkBoard),
    ...Object.values(drawings).flatMap(checkDrawing),
  ]
}

/** The skills that need an answer written down with the part. It goes by the same name as the skill. */
const ANSWERED = ['way', 'shape', 'gears'] as const

export function checkPartAtTheBench(part: Part): string[] {
  const { name, way, shape, gears, skills } = part
  return [
    ...ANSWERED.filter(skill => skills?.includes(skill) && part[skill] === undefined).map(skill => `${name} uses the skill “${skill}”, and nothing says what the answer is`),
    ...ANSWERED.filter(skill => skills && !skills.includes(skill) && part[skill] !== undefined).map(skill => `${name} has an answer for “${skill}”, and never asks for it`),
    // Pulled along one of its sides and overhanging on another, so the third is the one neat way.
    ...way && new Set(LAYS.map(lay => howItLay(way, lay))).size !== LAYS.length ? [`${name} does not have one way up that is neat, one that is fine and one that snaps`] : [],
    ...shape !== undefined && !drawings[shape] ? [`${name} waits for a drawing called ${shape}, which does not exist`] : [],
    ...gears !== undefined && !boards[gears] ? [`${name} waits for a board called ${gears}, which does not exist`] : [],
  ]
}

const BIGGEST = 3

export function checkBoard(board: Board): string[] {
  const { id, turns, must, pegs, tray, answer } = board
  const isOff = ({ across, down }: { across: number, down: number }) => across < 1 || across > PEGS_ACROSS || down < 1 || down > PEGS_DOWN
  const canBeLaid = answer.every(gear => pegs.some(peg => isAt(peg, gear))) && inTheTray({ board, on: answer }).length === tray.length - answer.length
  const { right, backwards } = solve(board)
  const written = right.find(row => isSameRow(row, answer))
  return [
    ...[turns, must, ...pegs].some(isOff) ? [`The board ${id} has a peg off the edge`] : [],
    ...[turns.size, must.size, ...tray].some(size => size < 1 || size > BIGGEST) ? [`The board ${id} has a gear there is no room for`] : [],
    ...canBeLaid ? [] : [`The board ${id} has an answer that its own pegs and tray cannot make`],
    ...written ? [] : [`The board ${id} is not turned the right way by the answer it was given`],
    ...right.length > 1 ? [`The board ${id} has ${right.length} right answers`] : [],
    ...right.some(row => row.length < answer.length) ? [`The board ${id} has a shorter answer than the one it was given`] : [],
    ...backwards.length > 0 ? [] : [`The board ${id} cannot be made to go backwards`],
  ]
}

export function checkDrawing(drawing: Drawing): string[] {
  const { id, rows, clue } = drawing
  const isRow = (row: string) => row.length === ACROSS && [...row].every(square => square === THERE || square === NOT_THERE)
  if (rows.length !== ACROSS || !rows.every(isRow))
    return [`The drawing ${id} is not ten rows of ten dots and hashes`]
  if (clue.kind === 'photograph' && (ACROSS * clue.inPhoto) % clue.really !== 0)
    return [`The drawing ${id} has a photograph that does not come out in whole squares`]
  const found = workOut(shownOf(drawing))
  return [
    ...isInOnePiece(rows) ? [] : [`The drawing ${id} would come out in bits`],
    ...clue.kind === 'smudged' ? checkSmudge(id, clue, drawing) : [],
    ...found.every((row, down) => row === rows[down]) ? [] : [`The drawing ${id} cannot be worked out from its clue`],
  ]
}

function checkSmudge(id: string, clue: SmudgedClue, drawing: Drawing): string[] {
  const sizes = clue.parts.map(({ squares }) => squares)
  const shown = shownOf(drawing)
  const profiles = shown.kind === 'smudged' ? shown.bands.map(({ profile }) => profile) : []
  return [
    ...sizes.filter(size => size === null).length === 1 ? [] : [`The drawing ${id} should have one number gone and no more`],
    ...underTheSmudge({ whole: clue.whole, sizes }) >= 1 ? [] : [`The drawing ${id} has numbers that do not add up`],
    ...profiles.some((profile, index) => profile === profiles[index + 1]) ? [`The drawing ${id} has two parts side by side that look the same`] : [],
  ]
}
