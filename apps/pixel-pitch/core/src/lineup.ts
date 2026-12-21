import type { GameConfig } from './config'
import type { ChemistryRules } from './config-features'
import type { FormationId, Position, PositionedPlayer } from './positions'
import type { ActiveSkill, FieldedSkill } from './skills'
import { FORMATIONS, positionFit, ROLE_WEIGHTS } from './positions'
import { activeSkills, skillWorth, teamValue } from './skills'

/** What scoring a line-up needs from the config: the chemistry rules and the skills. */
export type LineupRules = Pick<GameConfig, 'chemistry' | 'skills'>
/** And what auto pick needs besides, to weigh skills against rating. */
export type PickRules = LineupRules & Pick<GameConfig, 'match'>

export type { ChemistryRules } from './config-features'

/**
 * What the rules need to know about a player in a slot. `rating` is the card's rating including stars and training.
 * `team` is their album team (`withTeams`), absent for a player in no team (retired from packs) or a rival.
 */
export interface Fielded extends PositionedPlayer {
  rating: number
  nation: number
  team?: string
  /** The player's skill, once their card has the stars for it. Absent for a rival or a player without it yet. */
  skill?: FieldedSkill
}

export interface SlotScore {
  role: Position
  /** 0 for an empty slot. */
  fit: number
  /** rating × fit, 0 for an empty slot. */
  score: number
  /** Chemistry pips the player in this slot earns, 0 to `maxPips`; 0 for an empty slot. */
  pips: number
}

export interface LineupScore {
  slots: SlotScore[]
  /** Mean of the slot scores, before chemistry. */
  average: number
  /** The team's chemistry: every starter's pips added up. */
  pips: number
  /** The most chemistry five starters can have. */
  maxPips: number
  /** Bonus from chemistry, `pips × bonusPerPip`: 0.066 is +6.6%. */
  chemistry: number
  /** Whole number shown on the squad screen. */
  overall: number
  /** Exact values. The match uses these, not the rounded display. */
  exact: number
  /** Attack and defence strength. Before skills, they add up to 2 × `exact`. */
  att: number
  def: number
  /** The skills that count for this line-up, each once. */
  skills: ActiveSkill[]
  /** Our expected goals are multiplied by this (Poacher), and the other side's by `xgAgainst` (Shot stopper, Wall). */
  xgFor: number
  xgAgainst: number
}

/** Options for one scoring: `big` for a cup or crew game, where Big game counts. */
export interface ScoreOptions {
  big?: boolean
}

export const SLOT_COUNT = 5

type Linked = Pick<Fielded, 'nation' | 'team'> | null

/**
 * The pips each starter earns, slot by slot: from their nation, for how many other starters share it (`nationPips`,
 * the last entry for that many or more), and `teamPips` more when another starter is from their album team, at most
 * `maxPips`. An empty slot earns none and gives none.
 */
export function chemistryPips(players: ReadonlyArray<Linked>, rules: ChemistryRules): number[] {
  const { nationPips, teamPips, maxPips } = rules
  return players.map((player, index) => {
    if (!player)
      return 0
    let nationMates = 0
    let teamMate = false
    players.forEach((other, at) => {
      if (!other || at === index)
        return
      if (other.nation === player.nation)
        nationMates++
      if (player.team !== undefined && other.team === player.team)
        teamMate = true
    })
    const fromNation = nationPips[Math.min(nationMates, nationPips.length - 1)]
    return Math.min(maxPips, fromNation + (teamMate ? teamPips : 0))
  })
}

/** What a team's chemistry adds to the line-up score: 0.06 is +6%. */
export function chemistryBonus(pips: number, rules: ChemistryRules): number {
  return pips * rules.bonusPerPip
}

/**
 * Scores a lineup: `players[i]` plays slot `i` of the formation, `null` leaves it empty. `bonus` is extra team power
 * from outside the lineup, such as finished album teams (0.03 is +3%), applied to the score, ATT and DEF. The
 * starters' skills count too (each once, at its best level): Engine on its slot, Sweeper and Overlap adding to attack,
 * Playmaker's pips past the cap, Captain on everything, and Big game on everything in a cup or crew game (`big`).
 * Shot stopper, Wall and Poacher change the goals expected, so they come back as `xgFor` and `xgAgainst`.
 */
export function scoreLineup(formation: FormationId, players: ReadonlyArray<Fielded | null>, rules: LineupRules, bonus = 0, options: ScoreOptions = {}): LineupScore {
  const chem = rules.chemistry
  const roles = FORMATIONS[formation].roles
  const fielded = roles.map((_, index) => players[index] ?? null)
  const pips = chemistryPips(fielded, chem)
  const skills = activeSkills(fielded, rules)
  const at = (id: ActiveSkill['id']) => skills.find(skill => skill.id === id)
  const engine = at('engine')
  const toAttack = [at('sweeper'), at('overlap')].filter(skill => skill !== undefined)
  let sum = 0
  let attSum = 0
  let defSum = 0

  const slots = roles.map((role, index) => {
    const player = fielded[index]
    if (!player)
      return { role, fit: 0, score: 0, pips: 0 }

    const fit = positionFit(player, role)
    const score = player.rating * fit * (engine?.slot === index ? 1 + engine.value : 1)
    sum += score
    attSum += score * ROLE_WEIGHTS[role].att
    defSum += score * ROLE_WEIGHTS[role].def
    for (const skill of toAttack) {
      if (skill.slot === index)
        attSum += score * skill.value
    }
    return { role, fit, score, pips: pips[index] }
  })

  const total = pips.reduce((all, value) => all + value, 0) + teamValue(skills, 'playmaker')
  const chemistry = chemistryBonus(total, chem)
  const lift = (1 + teamValue(skills, 'captain')) * (options.big ? 1 + teamValue(skills, 'bigGame') : 1)
  const average = sum / SLOT_COUNT
  const exact = average * (1 + chemistry) * (1 + bonus) * lift

  return {
    slots,
    average,
    pips: total,
    maxPips: SLOT_COUNT * chem.maxPips,
    chemistry,
    overall: Math.round(exact),
    exact,
    // Every role's weights add up to 1, so attSum + defSum is the sum of the slot scores. Halving the five slots for
    // each side makes ATT + DEF exactly twice the score: a formation moves strength between attack and defence and
    // never adds any. (The spec divided ATT by 2 and DEF by 3, which made Blitz best against everything.)
    att: (attSum / (SLOT_COUNT / 2)) * (1 + chemistry) * (1 + bonus) * lift,
    def: (defSum / (SLOT_COUNT / 2)) * (1 + chemistry) * (1 + bonus) * lift,
    skills,
    xgFor: 1 + teamValue(skills, 'poacher'),
    xgAgainst: (1 - teamValue(skills, 'shotStopper')) * (1 - teamValue(skills, 'wall')),
  }
}

/** A scored line-up as a side for the match maths: its formation, strengths and what its skills do to the goals. */
export function sideOf(formation: FormationId, score: Pick<LineupScore, 'att' | 'def' | 'xgFor' | 'xgAgainst'>) {
  return { formation, att: score.att, def: score.def, xgFor: score.xgFor, xgAgainst: score.xgAgainst }
}

export interface PoolPlayer extends Fielded {
  id: string
}

export interface AutoPickResult {
  /** Player ids in slot order, one per slot. Empty if the pool has no one. */
  ids: string[]
  exact: number
}

const POOL_LIMIT = 12

/**
 * The players worth trying. Ranking everyone by their best single slot would drop a goalkeeper, because a keeper only
 * shines in goal, so the best few for every role in the formation are always kept, and the rest of the 12 places go
 * to whoever is best overall.
 */
function chooseCandidates(roles: readonly Position[], pool: readonly PoolPlayer[]): PoolPlayer[] {
  const chosen = new Set<PoolPlayer>()

  for (const role of new Set(roles)) {
    const slotsForRole = roles.filter(entry => entry === role).length
    const best = [...pool].sort((a, b) => b.rating * positionFit(b, role) - a.rating * positionFit(a, role))
    for (const player of best.slice(0, slotsForRole + 1))
      chosen.add(player)
  }

  const bestSlot = (player: Fielded) => Math.max(...roles.map(role => player.rating * positionFit(player, role)))
  for (const player of [...pool].sort((a, b) => bestSlot(b) - bestSlot(a))) {
    if (chosen.size >= POOL_LIMIT)
      break
    chosen.add(player)
  }
  return [...chosen]
}

/** Calls `visit` with every way of choosing `size` of `0 … count − 1`, in rising order. */
function forEachCombination(count: number, size: number, visit: (chosen: readonly number[]) => void) {
  const chosen: number[] = []
  const walk = (from: number) => {
    if (chosen.length === size) {
      visit(chosen)
      return
    }
    for (let index = from; index <= count - (size - chosen.length); index++) {
      chosen.push(index)
      walk(index + 1)
      chosen.pop()
    }
  }
  walk(0)
}

/**
 * The best lineup for a formation from a pool. At most 12 players are tried (see `chooseCandidates`). Chemistry
 * depends only on who plays, not where, so each group of five (792 from 12) has its chemistry worked out once, and
 * then every order of them in the slots is tried: 95,040 arrangements in all. Within those 12 the answer is the true
 * best, and it runs in a few milliseconds. Skills count once per group too (`skillWorth`), so auto pick prefers a
 * side whose skills differ.
 */
export function autoPick(formation: FormationId, pool: readonly PoolPlayer[], rules: PickRules): AutoPickResult {
  const roles = FORMATIONS[formation].roles
  const candidates = chooseCandidates(roles, pool)
  if (candidates.length === 0)
    return { ids: [], exact: 0 }

  const count = candidates.length
  const slots = Math.min(SLOT_COUNT, count)
  const score = candidates.map(player => roles.map(role => player.rating * positionFit(player, role)))

  let best = -1
  let bestIds: number[] = []
  const order: number[] = []
  const used = Array.from({ length: slots }, () => false)

  forEachCombination(count, slots, (group) => {
    const members = group.map(index => candidates[index])
    const pips = chemistryPips(members, rules.chemistry).reduce((all, value) => all + value, 0)
    // Skills count once each, whoever plays where, so a group's worth is found once, like its chemistry.
    const average = members.reduce((all, member) => all + member.rating, 0) / SLOT_COUNT
    const factor = (1 + chemistryBonus(pips, rules.chemistry)) * (1 + skillWorth(activeSkills(members, rules), average, rules)) / SLOT_COUNT
    // Every order of the group in the first `slots` slots.
    const place = (slot: number, sum: number) => {
      if (slot === slots) {
        const total = sum * factor
        if (total > best + 1e-9) {
          best = total
          bestIds = [...order]
        }
        return
      }
      for (let member = 0; member < slots; member++) {
        if (used[member])
          continue
        used[member] = true
        order[slot] = group[member]
        place(slot + 1, sum + score[group[member]][slot])
        used[member] = false
      }
    }
    place(0, 0)
  })

  return { ids: bestIds.map(index => candidates[index].id), exact: best }
}

/**
 * Fills the named slots, if empty, one at a time, each with the best player left for its role (rating × position
 * fit; ties by id, so every device agrees). Nobody already in the lineup moves, and the other slots are left alone.
 */
export function fillSlots(formation: FormationId, lineup: ReadonlyArray<string | null>, pool: readonly PoolPlayer[], slots: readonly number[]): Array<string | null> {
  const roles = FORMATIONS[formation].roles
  const next = [...lineup]
  const used = new Set(next.filter((id): id is string => id !== null))
  for (const slot of slots) {
    if (next[slot] !== null)
      continue
    const role = roles[slot]
    const best = pool
      .filter(player => !used.has(player.id))
      .sort((a, b) => b.rating * positionFit(b, role) - a.rating * positionFit(a, role) || a.id.localeCompare(b.id))[0]
    if (best) {
      next[slot] = best.id
      used.add(best.id)
    }
  }
  return next
}

export interface UpgradeResult {
  /** How much the lineup's exact score rises if the candidate takes the slot that helps most. 0 if it would not help. */
  delta: number
  slot: number | null
}

/** Would this player improve the current lineup? Used for the UPGRADE badge when a card is revealed. */
export function upgradeDelta(formation: FormationId, lineup: ReadonlyArray<Fielded | null>, candidate: Fielded, rules: LineupRules): UpgradeResult {
  const current = scoreLineup(formation, lineup, rules).exact
  let best: UpgradeResult = { delta: 0, slot: null }

  for (let slot = 0; slot < SLOT_COUNT; slot++) {
    const trial = Array.from({ length: SLOT_COUNT }, (_, index) => (index === slot ? candidate : lineup[index] ?? null))
    const delta = scoreLineup(formation, trial, rules).exact - current
    if (delta > best.delta)
      best = { delta, slot }
  }
  return best
}
