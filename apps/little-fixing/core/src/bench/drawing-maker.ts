import type { Rng } from '@ld/utils/random/rng'
import type { Band, Drawing, SmudgedClue } from './drawing'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import { ACROSS, NOT_THERE, THERE, workOut } from './drawing'
import numbers from './three-skills.json'

/** Makes new smudged drawings: something turned on a lathe, thick and thin along its length, with one length under the smudge. */

/** What each part is called, by how many there are. */
const NAMES: Record<number, string[]> = {
  3: ['the foot', 'the stem', 'the head'],
  4: ['the foot', 'the stem', 'the collar', 'the head'],
  5: ['the foot', 'the stem', 'the collar', 'the neck', 'the head'],
}
const RULES = numbers.newDrawings
/** Thin, middling and thick. Even, so that it sits in the middle of ten squares. */
const THICK = [2, 4, 6, 8, 10]

/** The same drawing for the same seed, on every phone. The lengths are drawn first and add up, so there is always one answer. */
export function makeDrawing(seed: number): Drawing {
  const dice = createRng(hashSeed(seed, 'drawing'))
  const names = NAMES[dice.int(RULES.fewestParts, RULES.mostParts)]!
  const whole = dice.int(RULES.shortest, RULES.longest)
  const lengths = shared(dice, whole, names.length)
  const thick = thicknesses(dice, names.length)
  // One of the longer ones, or the smudge would only ever hide a single square.
  const gone = dice.pick(lengths.flatMap((length, index) => length > 1 ? [index] : []))
  const runs = dice.pick(['across', 'down'] as const)
  const bands: Band[] = names.map((name, index) => ({ name, squares: index === gone ? null : lengths[index]!, profile: inTheMiddle(thick[index]!) }))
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

/** Never the same twice running, so you can see where each part stops. */
function thicknesses(dice: Rng, parts: number): number[] {
  const thick: number[] = []
  while (thick.length < parts)
    thick.push(dice.pick(THICK.filter(one => one !== thick.at(-1))))
  return thick
}

function inTheMiddle(thick: number): string {
  const side = NOT_THERE.repeat((ACROSS - thick) / 2)
  return `${side}${THERE.repeat(thick)}${side}`
}
