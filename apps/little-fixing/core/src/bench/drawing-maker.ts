import type { Rng } from '@ld/utils/random/rng'
import type { Band, Drawing, HalfClue, SmudgedClue } from './drawing'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import { ACROSS, isInOnePiece, NOT_THERE, onItsSide, THERE, workOut } from './drawing'
import { NEW_DRAWINGS as RULES } from './numbers'

/** Makes new drawings: something thick and thin along its length, with one length under a smudge, or with half of it gone. */

/** What each part is called, by how many there are. */
const NAMES: Record<number, string[]> = {
  4: ['the foot', 'the stem', 'the collar', 'the head'],
  5: ['the foot', 'the stem', 'the collar', 'the neck', 'the head'],
}
/** Thin, middling and thick. */
const THICK = [2, 3, 4, 6, 8, 10]

/** The same drawing for the same seed, on every phone. The lengths are drawn first and add up, so there is always one answer. */
export function makeDrawing(seed: number): Drawing {
  const dice = createRng(hashSeed(seed, 'drawing'))
  const names = NAMES[dice.int(RULES.fewestParts, RULES.mostParts)]!
  const whole = dice.int(RULES.shortest, RULES.longest)
  const lengths = shared(dice, whole, names.length)
  const profiles = steps(dice, names.length)
  // One of the longer ones, or the smudge would only ever hide a single square.
  const gone = dice.pick(lengths.flatMap((length, index) => length > 1 ? [index] : []))
  const runs = dice.pick(['across', 'down'] as const)
  const bands: Band[] = names.map((name, index) => ({ name, squares: index === gone ? null : lengths[index]!, profile: profiles[index]! }))
  const clue: SmudgedClue = { kind: 'smudged', runs, whole, parts: bands.map(({ name, squares }) => ({ name, squares })) }
  return { id: `made-${seed}`, name: 'the pin', rows: workOut({ kind: 'smudged', runs, whole, bands }), clue }
}

/** One square each, and the rest handed out by the dice. */
function shared(dice: Rng, whole: number, parts: number): number[] {
  const lengths = Array.from<number>({ length: parts }).fill(1)
  for (let left = whole - parts; left > 0; left--)
    lengths[dice.int(0, parts - 1)]! += 1
  return lengths
}

/** What each part is like the other way: never the same twice running, so you can see where one stops, and always touching the one before. */
function steps(dice: Rng, parts: number): string[] {
  const profiles: string[] = []
  while (profiles.length < parts) {
    const last = profiles.at(-1)
    const next = somewhere(dice, dice.pick(THICK))
    if (!last || (next !== last && [...next].some((square, aside) => square === THERE && last[aside] === THERE)))
      profiles.push(next)
  }
  return profiles
}

/** As likely to be over to one side as in the middle, or everything would look like the leg of a chair. */
function somewhere(dice: Rng, thick: number): string {
  const before = dice.int(0, ACROSS - thick)
  return NOT_THERE.repeat(before) + THERE.repeat(thick) + NOT_THERE.repeat(ACROSS - before - thick)
}

const turnedRound = (line: string) => [...line].reverse().join('')

/** One with half of it gone, and the other half the same: as in a mirror, or turned right round. */
export function makeHalf(seed: number): Drawing {
  const dice = createRng(hashSeed(seed, 'half'))
  const parts = dice.int(RULES.fewestInHalf, RULES.mostInHalf)
  const profiles = steps(dice, parts)
  const half = shared(dice, ACROSS / 2, parts).flatMap((length, index) => Array.from({ length }, () => profiles[index]!))
  const wholeOf = (other: HalfClue['other']) => [...half, ...half.toReversed().map(line => other === 'turned' ? turnedRound(line) : line)]
  // Some come apart in the middle when they are turned round. A mirror never does that.
  const other = dice.next() * 100 < RULES.turned && isInOnePiece(wholeOf('turned')) ? 'turned' : 'mirrored'
  const has = dice.pick(['top', 'bottom', 'left', 'right'] as const)
  const lines = wholeOf(other)
  return { id: `half-${seed}`, name: 'the old one', rows: has === 'top' || has === 'bottom' ? lines : onItsSide(lines), clue: { kind: 'half', has, other } }
}
