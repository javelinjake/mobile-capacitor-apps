import type { HitKind } from '../board/types'
import type { MatId } from '../mats/types'
import type { Game } from '../run/game'
import type { Hit, Match, Run } from '../run/types'
import type { Weight } from '../throw/flick'
import type { NightResult } from '../tonight/tonight'
import { landlordById } from '../landlords/landlords'
import { copiedBy, matById } from '../mats/mats'
import { RUN } from '../numbers'
import { dartsFor, isLandlordMatch, landlordOf, MATCHES_IN_A_RUN, matchInPub, pubOf, targetOf } from '../run/match'

const COUNTS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
const inWords = (count: number) => COUNTS[count] ?? String(count)
const some = (count: number, one: string) => `${inWords(count)} ${one}${count === 1 ? '' : 's'}`

const WEIGHTS: Record<Weight, string> = { soft: 'A bit soft', good: 'Good weight', hard: 'A bit hard' }
export const sayWeight = (weight: Weight) => WEIGHTS[weight]

const KINDS: Record<HitKind, string> = { single: 'Single', double: 'Double', treble: 'Treble', outer: 'Outer bull', bull: 'Bullseye', miss: 'Off the board' }

export function sayBed({ kind, number }: Pick<Hit, 'kind' | 'number'>): string {
  // Lucky rim makes a double of a dart that is, to look at, off the board.
  return kind === 'single' || kind === 'double' || kind === 'treble' ? `${KINDS[kind]} ${number}` : KINDS[kind]
}

/** “Treble 20: 70”. */
export function sayHit(hit: Hit): string {
  if (hit.points > 0)
    return `${sayBed(hit)}: ${hit.points}`
  return hit.kind === 'miss' ? sayBed(hit) : `${sayBed(hit)} scores nothing`
}

/** For reading out loud: “Treble 20. 60. 143 to get.” */
export function saySpoken(hit: Hit, after: Match): string {
  const points = hit.points > 0 ? `${hit.points}.` : 'Nothing.'
  if (after.over === 'won')
    return `${sayBed(hit)}. ${points} You’ve won it.`
  const toGet = `${after.target - after.score} to get.`
  return `${sayBed(hit)}. ${points} ${after.over === 'lost' ? `${after.target - after.score} short.` : toGet}`
}

export const sayDartsLeft = (count: number) => count === 1 ? '1 dart left' : `${count} darts left`

/** Under the name of the pub, or of the landlord. */
export function sayMatch(run: Run): string {
  return landlordOf(run)?.rule ?? `Match ${matchInPub(run.match) + 1} of ${RUN.matchesInAPub}. Beat the target.`
}

export const sayWhereItEnded = (run: Run) => `${pubOf(run.match).name}, match ${run.match + 1} of ${MATCHES_IN_A_RUN}`

/** “400 with ten darts”. */
export const sayTarget = (run: Run, match = run.match) => `${targetOf(run, match)} with ${some(dartsFor(run, match), 'dart')}`

/** How a match was won. */
export function sayWon({ score, target, dartsLeft }: Match): string {
  if (score < target)
    return 'Shanghai. That’s the match.'
  if (dartsLeft === 0)
    return 'Won with your last dart'
  return dartsLeft === 1 ? 'Won with a dart to spare' : `Won with ${some(dartsLeft, 'dart')} to spare`
}

const BEST_SINGLE = 20
const BEST_TREBLE = 60

/** How close it was, in darts rather than sums. */
export function sayShort({ score, target }: Match): string {
  const short = target - score
  if (short <= BEST_SINGLE)
    return 'One single short.'
  if (short <= BEST_TREBLE)
    return 'One treble short.'
  return short <= BEST_TREBLE * 2 ? 'Two trebles short.' : `${short} short.`
}

/** What is waiting after this match, for the bottom of the card where a mat is picked. */
export function sayNext(game: Game): string {
  const next = game.run.match + 1
  const landlord = landlordOf(game.run, next)
  if (landlord)
    return `Next up: ${landlord.name}. ${landlord.rule}`
  const target = `Next target: ${targetOf(game.run, next)}.`
  return isLandlordMatch(game.run.match) ? `Next pub: ${pubOf(next).name}. ${target}` : target
}

/** A mat’s one line. For Copycat, which one it copies: `mats` are the ones already picked, or the ones before it. */
export function sayMat(id: MatId, mats: readonly MatId[]): string {
  const mat = matById(id)
  if (!mat.copies)
    return mat.text
  const place = mats.indexOf(id)
  const copied = copiedBy(mats, place === -1 ? mats.length : place)
  return copied ? `Does the same again as ${copied.name}: ${copied.text.charAt(0).toLowerCase()}${copied.text.slice(1)}` : mat.text
}

/** Under a name on tonight’s table. */
export function sayNight({ matchesWon, dartsUsed }: NightResult, landlords: Run['landlords']): string {
  if (matchesWon >= MATCHES_IN_A_RUN)
    return `${dartsUsed} darts`
  const pub = Math.floor(matchesWon / RUN.matchesInAPub)
  return isLandlordMatch(matchesWon) ? `fell to ${landlordById(landlords[pub]!).name}` : `fell at ${pubOf(matchesWon).name}`
}
