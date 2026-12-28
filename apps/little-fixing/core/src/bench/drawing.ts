/**
 * A drawing of something that is not there any more: ten rows of ten, a hash for a square that is there and a dot for one
 * that is not. You never see the whole of it. What you see is one of three clues, and `workOut` proves each is enough.
 */

export const ACROSS = 10
export const THERE = '#'
export const NOT_THERE = '.'
/** Broken off with the other half. */
export const GONE = '?'

/** Half is still there. The other half matches it: as in a mirror, or turned right round like the two ends of an S. */
export interface HalfClue {
  kind: 'half'
  /** The half you have. */
  has: 'left' | 'right' | 'top' | 'bottom'
  other: 'mirrored' | 'turned'
}

/** An old photograph with something in it you know the size of. Count the squares, and make it that much bigger. */
export interface PhotographClue {
  kind: 'photograph'
  /** What is beside it: "a ticket". */
  beside: string
  /** How many squares across that is in the photograph, and how many it really is. */
  inPhoto: number
  really: number
}

/** A drawing with its sizes written on, and a smudge over one of them. The others add up to the whole. */
export interface SmudgedClue {
  kind: 'smudged'
  /** Which way the sizes run: along the rows, or down them. */
  runs: 'across' | 'down'
  whole: number
  /** One after another from the first square. Nothing for the one under the smudge. */
  parts: { name: string, squares: number | null }[]
}

export interface Drawing {
  id: string
  /** "the whistle" */
  name: string
  rows: string[]
  clue: HalfClue | PhotographClue | SmudgedClue
}

/** One part of a smudged drawing: how big, and where it is the other way, as ten dots and hashes. */
export interface Band {
  name: string
  squares: number | null
  profile: string
}

/** Everything a page may show. It is all in here, so nothing has to look at the answer. */
export type Shown
  = | HalfClue & { rows: string[] }
    | PhotographClue & { rows: string[] }
    | { kind: 'smudged', runs: SmudgedClue['runs'], whole: number, bands: Band[] }

const turnedRound = (words: string) => [...words].reverse().join('')
/** Rows for columns, and columns for rows. */
export const onItsSide = (rows: readonly string[]): string[] => Array.from(rows[0] ?? '', (_, across) => rows.map(row => row[across]).join(''))

export function shownOf({ rows, clue }: Drawing): Shown {
  switch (clue.kind) {
    case 'half':
      return { ...clue, rows: rows.map((row, down) => [...row].map((square, across) => isInHalf(clue.has, down, across) ? square : GONE).join('')) }
    case 'photograph': {
      const times = clue.really / clue.inPhoto
      const inPhoto = (_: unknown, index: number) => index % times === 0
      return { ...clue, rows: rows.filter(inPhoto).map(row => [...row].filter(inPhoto).join('')) }
    }
    case 'smudged': {
      const lines = clue.runs === 'across' ? onItsSide(rows) : rows
      return { kind: 'smudged', runs: clue.runs, whole: clue.whole, bands: clue.parts.map((part, index) => ({ ...part, profile: lines[startOf(clue, index)] ?? '' })) }
    }
  }
}

function isInHalf(has: HalfClue['has'], down: number, across: number): boolean {
  const middle = ACROSS / 2
  return { left: across < middle, right: across >= middle, top: down < middle, bottom: down >= middle }[has]
}

/** The number under the smudge: whatever the others leave. */
export function underTheSmudge({ whole, sizes }: { whole: number, sizes: (number | null)[] }): number {
  return whole - sizes.reduce<number>((sum, size) => sum + (size ?? 0), 0)
}

/** How many squares before this part begins. */
function startOf({ whole, parts }: SmudgedClue, index: number): number {
  const sizes = parts.map(({ squares }) => squares)
  const gone = underTheSmudge({ whole, sizes })
  return sizes.slice(0, index).reduce<number>((sum, size) => sum + (size ?? gone), 0)
}

/** The whole drawing, from nothing but what is shown. */
export function workOut(shown: Shown): string[] {
  switch (shown.kind) {
    case 'half':
      return shown.rows.map((row, down) => [...row].map((square, across) => square === GONE ? matching(shown, down, across) : square).join(''))
    case 'photograph': {
      const times = shown.really / shown.inPhoto
      return shown.rows.flatMap(row => Array.from({ length: times }, () => [...row].map(square => square.repeat(times)).join('')))
    }
    case 'smudged': {
      const gone = underTheSmudge({ whole: shown.whole, sizes: shown.bands.map(({ squares }) => squares) })
      const lines = shown.bands.flatMap(({ squares, profile }) => Array.from({ length: Math.max(0, squares ?? gone) }, () => profile))
      const all = [...lines, ...Array.from({ length: Math.max(0, ACROSS - lines.length) }, () => NOT_THERE.repeat(ACROSS))]
      return shown.runs === 'across' ? onItsSide(all) : all
    }
  }
}

function matching({ rows, other }: Extract<Shown, { kind: 'half' }>, down: number, across: number): string {
  const last = ACROSS - 1
  if (other === 'turned')
    return turnedRound(rows[last - down]!)[across]!
  const inTheRow = turnedRound(rows[down]!)[across]!
  return inTheRow === GONE ? rows[last - down]![across]! : inTheRow
}

/** Every square joined to every other, side to side. In two bits it would not be one print. */
export function isInOnePiece(rows: readonly string[]): boolean {
  const there = rows.flatMap((row, down) => [...row].flatMap((square, across) => square === THERE ? [down * ACROSS + across] : []))
  const left = new Set(there)
  const next = there.slice(0, 1)
  while (next.length > 0) {
    const square = next.pop()!
    if (!left.delete(square))
      continue
    const across = square % ACROSS
    next.push(square - ACROSS, square + ACROSS, ...(across > 0 ? [square - 1] : []), ...(across < ACROSS - 1 ? [square + 1] : []))
  }
  return there.length > 0 && left.size === 0
}
