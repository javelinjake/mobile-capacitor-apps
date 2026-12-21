import type { Cabinet } from './club-state'
import type { GameConfig, Reward } from './config'
import type { SuperStyle } from './config-crews'
import type { MatchOutcome, MatchResult } from './match'
import type { FormationId } from './positions'
import type { LineupSnapshot } from './snapshot'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import { BASE_KITS, CREST_COUNT } from './api-types'
import { NATIONS } from './catalogue'
import { crewMoment } from './crew'
import { FORMATION_IDS } from './positions'
import { evenSnapshot, playSnapshots } from './snapshot'

// The weekly crew games. The Crew Clash: on Monday every crew is paired (with a real crew if it can be, else a ghost
// crew, a house crew or, last of all, a Super Computer week), and Monday to Saturday each member plays one duel, an
// ordinary match between two players' line-up snapshots. The Super Computer Clash: once a week, every member rated
// high enough plays the crew's Super Computer at one kick-off, and between them they need enough points to beat it.
// Everything is pure and seeded: the api decides with it, and the app shows the same numbers before it asks.

type Crews = Pick<GameConfig, 'crews'>

// ---- Pairing ----

export interface PairingCrew {
  id: string
  /** Members now. */
  members: number
  /** The average of its members' line-up scores. */
  strength: number
}

/**
 * How a crew got its week's opponent, best first: a real crew close to it (`close`), a real crew further off
 * (`wide`), another crew's saved line-ups (`ghost`), a computer crew made to match it (`house`), or no Clash and an
 * extra Super Computer attempt (`super`). A crew under the minimum size sits the Clash out (`too-small`).
 */
export type PairingStep = 'close' | 'wide' | 'ghost' | 'house' | 'super' | 'too-small'

export interface Pairing {
  crew: string
  step: PairingStep
  /** The real crew it plays (close, wide) or whose line-ups it plays (ghost). */
  opponent: string | null
}

/** Each band of the widening search: members and strength apart, close first. */
function bands(config: Crews) {
  const { closeMembers, closeRating, widestMembers, widestRating, ratingStep } = config.crews.pairing
  const steps = Math.max(1, Math.ceil((widestRating - closeRating) / ratingStep) + 1)
  return Array.from({ length: steps }, (_, step) => {
    const share = steps === 1 ? 1 : step / (steps - 1)
    return { members: Math.round(closeMembers + (widestMembers - closeMembers) * share), rating: Math.min(widestRating, closeRating + step * ratingStep) }
  })
}

const gap = (a: PairingCrew, b: PairingCrew) => Math.abs(a.strength - b.strength) + Math.abs(a.members - b.members) * 0.5

/**
 * Monday's pairing for every crew, the same for the same crews and week. Real crews pair greedily, strongest first,
 * each with the best free crew in the tightest band that has one. "Best" is the closest plus a seeded jitter for the
 * week of up to the close band's width, so neighbours meet different crews week to week without leaving the band.
 * Whoever is left plays a ghost of the nearest other crew, then a house crew.
 *
 * Each search walks outward from the crew in strength order and stops once nothing further away could beat the best
 * found (a crew's cost is never less than its strength gap), so 10,000 crews pair in well under a second.
 */
export function pairCrews(crews: readonly PairingCrew[], week: number, config: Crews): Pairing[] {
  const { minMembers, pairing } = config.crews
  const jitter = (a: PairingCrew, b: PairingCrew) => createRng(hashSeed('crew-pairing', week, [a.id, b.id].sort().join('|'))).next() * pairing.closeRating
  const eligible = crews.filter(crew => crew.members >= minMembers)
    .sort((a, b) => b.strength - a.strength || a.id.localeCompare(b.id))
  const result = new Map<string, Pairing>()
  for (const crew of crews) {
    if (crew.members < minMembers)
      result.set(crew.id, { crew: crew.id, step: 'too-small', opponent: null })
  }

  // The free crews in strength order, as a list a paired crew is taken out of.
  const order = [...eligible].sort((a, b) => a.strength - b.strength || a.id.localeCompare(b.id))
  const position = new Map(order.map((crew, index) => [crew.id, index]))
  const prev = order.map((_, index) => index - 1)
  const next = order.map((_, index) => (index + 1 < order.length ? index + 1 : -1))
  const take = (index: number) => {
    if (prev[index] >= 0)
      next[prev[index]] = next[index]
    if (next[index] >= 0)
      prev[next[index]] = prev[index]
  }

  /** The best free partner for `crew` within a band: least cost, then id. */
  function partnerFor(crew: PairingCrew, band: { members: number, rating: number }): PairingCrew | null {
    const at = position.get(crew.id)!
    let left = prev[at]
    let right = next[at]
    let best: PairingCrew | null = null
    let bestCost = Infinity
    while (left >= 0 || right >= 0) {
      const leftGap = left >= 0 ? crew.strength - order[left].strength : Infinity
      const rightGap = right >= 0 ? order[right].strength - crew.strength : Infinity
      const goLeft = leftGap <= rightGap
      const nearest = Math.min(leftGap, rightGap)
      if (nearest > band.rating || nearest > bestCost)
        break
      const other = order[goLeft ? left : right]
      if (goLeft)
        left = prev[left]
      else
        right = next[right]
      if (Math.abs(other.members - crew.members) > band.members)
        continue
      const cost = gap(crew, other) + jitter(crew, other)
      if (cost < bestCost || (cost === bestCost && best !== null && other.id.localeCompare(best.id) < 0)) {
        best = other
        bestCost = cost
      }
    }
    return best
  }

  bands(config).forEach((band, level) => {
    for (const crew of eligible) {
      if (result.has(crew.id))
        continue
      const partner = partnerFor(crew, band)
      if (partner) {
        const step: PairingStep = level === 0 ? 'close' : 'wide'
        result.set(crew.id, { crew: crew.id, step, opponent: partner.id })
        result.set(partner.id, { crew: partner.id, step, opponent: crew.id })
        take(position.get(crew.id)!)
        take(position.get(partner.id)!)
      }
    }
  })

  /** The nearest other crew, paired or not, within the widest band: its line-ups make the ghost. */
  function ghostFor(crew: PairingCrew): PairingCrew | null {
    const at = position.get(crew.id)!
    let left = at - 1
    let right = at + 1
    let best: PairingCrew | null = null
    let bestGap = Infinity
    while (left >= 0 || right < order.length) {
      const leftGap = left >= 0 ? crew.strength - order[left].strength : Infinity
      const rightGap = right < order.length ? order[right].strength - crew.strength : Infinity
      const nearest = Math.min(leftGap, rightGap)
      if (nearest > pairing.widestRating || nearest > bestGap)
        break
      const other = order[leftGap <= rightGap ? left-- : right++]
      const cost = gap(crew, other)
      if (cost < bestGap || (cost === bestGap && best !== null && other.id.localeCompare(best.id) < 0)) {
        best = other
        bestGap = cost
      }
    }
    return best
  }

  for (const crew of eligible) {
    if (result.has(crew.id))
      continue
    const ghost = pairing.ghostCrews ? ghostFor(crew) : null
    if (ghost)
      result.set(crew.id, { crew: crew.id, step: 'ghost', opponent: ghost.id })
    else
      result.set(crew.id, { crew: crew.id, step: pairing.houseCrews ? 'house' : 'super', opponent: null })
  }
  return crews.map(crew => result.get(crew.id)!)
}

// ---- House crews ----

export interface HouseMember {
  id: string
  clubName: string
  lineupScore: number
  lineup: LineupSnapshot
}

export interface HouseCrew {
  id: string
  name: string
  crest: number
  kitPrimary: string
  kitSecondary: string
  members: HouseMember[]
}

const HOUSE_WORDS = ['Machines', 'Automatons', 'Circuits', 'Engines', 'Robots', 'Clockwork', 'Gears', 'Pistons']
const PLACES = ['Kestrel', 'Harbour', 'Moorside', 'Copper', 'Willow', 'Granite', 'Falcon', 'Thistle', 'Lantern', 'Bramble', 'Saltmarsh', 'Ironbridge']
const CLUB_WORDS = ['Athletic', 'Town', 'Rovers', 'United', 'City', 'Wanderers', 'Albion', 'Rangers']

/**
 * The computer crew made for a crew with no real opponent: as many members, each rated within `houseSpread` of the
 * crew's strength, so the week is as close as a real one. The same for the same crew and week. Its members' line-ups
 * are fixed, all in position and from five places, so each plays at exactly its rating. `salt` is the server's secret
 * for the week, so its line-ups cannot be worked out before the day's reveal.
 */
export function houseCrew(opponent: PairingCrew, week: number, config: Crews, salt = ''): HouseCrew {
  const rng = createRng(hashSeed('house-crew', opponent.id, week, ...(salt ? [salt] : [])))
  const kit = rng.pick(BASE_KITS)
  const spread = config.crews.pairing.houseSpread
  const members = Array.from({ length: opponent.members }, (_, index): HouseMember => {
    const rating = Math.max(1, Math.round((opponent.strength + (rng.next() * 2 - 1) * spread) * 10) / 10)
    const formation = rng.pick(FORMATION_IDS)
    return { id: `house-${index}`, clubName: `${rng.pick(PLACES)} ${rng.pick(CLUB_WORDS)}`, lineupScore: rating, lineup: evenSnapshot(formation, rating) }
  })
  return { id: `house:${week}:${opponent.id}`, name: `${rng.pick(NATIONS)} ${rng.pick(HOUSE_WORDS)}`, crest: rng.int(0, CREST_COUNT - 1), kitPrimary: kit.primary, kitSecondary: kit.secondary, members }
}

// ---- Duels ----

export interface DuelSide {
  id: string
  lineupScore: number
}

export interface DuelDraw {
  home: string
  away: string
}

const byScore = (a: DuelSide, b: DuelSide) => b.lineupScore - a.lineupScore || a.id.localeCompare(b.id)

/**
 * One duel day's draw: every member of the bigger crew gets one opponent from the other, of a similar line-up score
 * (by rank), and members of the smaller crew play again where they must. The draw moves a step each day (no change,
 * then neighbours swapped one way, then the other), so opponents change through the week but stay close.
 */
export function drawDuels(home: readonly DuelSide[], away: readonly DuelSide[], dayIndex: number): DuelDraw[] {
  if (home.length === 0 || away.length === 0)
    return []
  const flip = home.length < away.length
  const big = [...(flip ? away : home)].sort(byScore)
  const small = [...(flip ? home : away)].sort(byScore)
  const shape = dayIndex % 3
  const swap = (index: number) => {
    if (shape === 1)
      return index % 2 === 0 ? Math.min(index + 1, small.length - 1) : index - 1
    if (shape === 2)
      return index === 0 ? 0 : index % 2 === 1 ? Math.min(index + 1, small.length - 1) : index - 1
    return index
  }
  return big.map((member, index) => {
    const rank = big.length === 1 ? 0 : Math.round((index * (small.length - 1)) / (big.length - 1))
    const other = small[swap(rank)]
    return flip ? { home: other.id, away: member.id } : { home: member.id, away: other.id }
  })
}

/** One duel, from the home player's side, with its own seed: the same snapshots and seed always give the same match. */
export function playDuel(home: LineupSnapshot, away: LineupSnapshot, seed: string, config: GameConfig): MatchOutcome {
  return playSnapshots(home, away, seed, config, { big: true })
}

/** The seed of a duel: the clash, the day and the two players. */
export const duelSeed = (clash: string, day: number, home: string, away: string) => `duel:${clash}:${day}:${home}:${away}`

/** The Clash's duel days in a week, with when each is revealed and kicks off. */
export function duelSchedule(week: number, config: Crews) {
  const { duelWeekdays, revealHour, kickoffHour } = config.crews.clash
  return duelWeekdays.map(weekday => ({ weekday, revealAt: crewMoment(week, weekday, revealHour, config), kickoffAt: crewMoment(week, weekday, kickoffHour, config) }))
}

/**
 * Whether a crew with no Clash yet this week can still be paired: while a duel day is still to kick off, so a crew is
 * never paired into a week with nothing left to play. It starts the next Monday instead.
 */
export const canPairClash = (week: number, now: number, config: Crews) => now < duelSchedule(week, config).at(-1)!.kickoffAt

/** When a week's Clash ends. */
export const clashFullTime = (week: number, config: Crews) => crewMoment(week, config.crews.clash.fullTimeWeekday, config.crews.clash.fullTimeHour, config)

// ---- The Clash's score ----

export interface DuelResult {
  /** The duel's result for the crew being scored. */
  result: MatchResult
}

/**
 * A crew's Clash score, exactly: points per duel (3 a win, 1 a draw), times the duel days played so far, plus the
 * arcade points for each arcade day it won. Averaging per duel is what lets a crew of 12 beat one of 20. Results are
 * decided on this; `clashScore` is the same rounded for the page.
 */
export function clashScoreExact(duels: readonly DuelResult[], daysPlayed: number, arcadeWins: number, config: Crews): number {
  const { winPoints, drawPoints, arcadePoints } = config.crews.clash
  const points = duels.reduce((sum, duel) => sum + (duel.result === 'win' ? winPoints : duel.result === 'draw' ? drawPoints : 0), 0)
  const perDuel = duels.length === 0 ? 0 : points / duels.length
  return perDuel * daysPlayed + arcadeWins * arcadePoints
}

/** A crew's Clash score to two places, as the page shows it. */
export function clashScore(duels: readonly DuelResult[], daysPlayed: number, arcadeWins: number, config: Crews): number {
  return Math.round(clashScoreExact(duels, daysPlayed, arcadeWins, config) * 100) / 100
}

/** Which of two exact Clash scores is ahead: 1, -1, or 0 for level (to within rounding of the sums). */
export const compareClashScores = (a: number, b: number) => (Math.abs(a - b) < 1e-9 ? 0 : a > b ? 1 : -1)

/** An arcade day's total: the best `arcadeBest` scores. */
export function arcadeDayTotal(scores: readonly number[], config: Crews): number {
  return [...scores].sort((a, b) => b - a).slice(0, config.crews.clash.arcadeBest).reduce((sum, score) => sum + score, 0)
}

// ---- Chests ----

/** Coins, gems and tokens scaled by `share`, rounded; packs and the rest kept as they are. */
function scaled(rewards: readonly Reward[], share: number): Reward[] {
  return rewards.map(reward => (reward.kind === 'coins' || reward.kind === 'gems' || reward.kind === 'tokens' ? { ...reward, amount: Math.round(reward.amount * share) } : reward))
}

/** The Clash chest for a member: the crew's result, less against a house or ghost crew, plus their own duel wins. */
export function clashChest(result: MatchResult, step: PairingStep, duelWins: number, config: Crews): Reward[] {
  const { chests } = config.crews
  const base = result === 'win' ? chests.clashWin : result === 'draw' ? chests.clashDraw : chests.clashLoss
  const crew = step === 'house' || step === 'ghost' ? scaled(base, chests.houseShare) : [...base]
  const own = duelWins > 0 ? scaled(chests.perDuelWin, duelWins) : []
  return [...crew, ...own].filter(reward => reward.amount > 0)
}

// ---- The Super Computer ----

export interface SuperComputer {
  mark: number
  week: number
  style: SuperStyle
  formation: FormationId
  rating: number
  /** The line-up score a member needs to play. */
  entry: number
  /** The points the crew needs to beat it. */
  target: number
  /** The game its qualifiers each get one go at. */
  cabinet: Cabinet
  lineup: LineupSnapshot
}

/** "Mk III". */
export function markName(mark: number): string {
  const numerals = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']
  return `Mk ${numerals[mark - 1] ?? mark}`
}

/**
 * The crew's Super Computer for a week, at its Mark: a style drawn from the config for the week (the same for every
 * crew), rated higher, asking more to play and a bigger target at each Mark.
 */
export function superComputer(mark: number, week: number, config: Crews): SuperComputer {
  const { styles, firstRating, ratingStep, firstEntry, entryStep, firstTarget, targetGrowth } = config.crews.super
  const style = styles[createRng(hashSeed('super-style', week)).int(0, styles.length - 1)]
  const level = Math.max(1, Math.floor(mark)) - 1
  const rating = firstRating + level * ratingStep
  const formation = style.formation as FormationId
  return {
    mark: level + 1,
    week,
    style,
    formation,
    rating,
    entry: firstEntry + level * entryStep,
    target: Math.round(firstTarget * (1 + targetGrowth) ** level),
    cabinet: style.cabinet,
    lineup: evenSnapshot(formation, rating),
  }
}

/**
 * When a week's Super Computer game kicks off, when its result is in (`settleMinutes` later, so a go begun before
 * kick-off can finish), and the time a member must have joined by to play in it.
 */
export function superSchedule(week: number, config: Crews) {
  const { weekday, hour, lockWeekday, settleMinutes } = config.crews.super
  const kickoffAt = crewMoment(week, weekday, hour, config)
  return { kickoffAt, settlesAt: kickoffAt + settleMinutes * 60_000, joinedBy: crewMoment(week, lockWeekday, 0, config) }
}

/** Whether a member plays this week: their line-up at kick-off reaches the entry rating, and they joined in time. */
export function superQualifies(lineupScore: number, joinedAt: number, sc: SuperComputer, config: Crews): boolean {
  return lineupScore >= sc.entry && joinedAt < superSchedule(sc.week, config).joinedBy
}

/** One qualifier's game against the Super Computer. */
export function playSuper(lineup: LineupSnapshot, sc: SuperComputer, seed: string, config: GameConfig): MatchOutcome {
  return playSnapshots(lineup, sc.lineup, seed, config, { big: true })
}

export const superSeed = (crew: string, week: number, member: string) => `super:${crew}:${week}:${member}`

export interface SuperEntry {
  goalsFor: number
  result: MatchResult
  /** Their arcade go's share of the game's top score, 0 to 1; 0 if they did not play it. */
  arcadeShare: number
}

/** What one qualifier added: their goals and win at the style's prices, and their arcade go. */
export function superEntryPoints(entry: SuperEntry, sc: SuperComputer, config: Crews): number {
  const share = Math.min(1, Math.max(0, entry.arcadeShare))
  return entry.goalsFor * sc.style.goalPoints + (entry.result === 'win' ? sc.style.winPoints : 0) + Math.round(share * config.crews.super.arcadePoints)
}

/** The crew's total against the Super Computer, and whether it is beaten. */
export function superResult(entries: readonly SuperEntry[], sc: SuperComputer, config: Crews) {
  const points = entries.reduce((sum, entry) => sum + superEntryPoints(entry, sc, config), 0)
  return { points, beaten: points >= sc.target }
}

/** The chest for beating the Super Computer at a Mark: a little more each Mark. */
export function superChest(mark: number, config: Crews): Reward[] {
  const { superBeaten, superGrowth } = config.crews.chests
  return scaled(superBeaten, (1 + superGrowth) ** (Math.max(1, mark) - 1))
}
