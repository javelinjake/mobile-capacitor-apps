import type { Build, ClubState, GameConfig, GroundLevel } from '@ld/pixel-pitch-core'
import { buildingOf, nextGroundLevel, nextStandLevel, openBuildings, promotionGate } from '@ld/pixel-pitch-core'
import { formatPercent } from '@ld/utils/number/format-number'
import { RARITY_LABEL } from './packs'

/** How long a build takes, in words: "at once", "30 min", "2 h", "1 h 30 min". */
export function buildTime(minutes: number) {
  if (minutes <= 0)
    return 'at once'
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0)
    return `${rest} min`
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`
}

/** What a build is, in words: "North Stand level 4", "Physio Room level 2". */
export function buildName(build: Pick<Build, 'kind' | 'id' | 'level'>, config: Pick<GameConfig, 'stadium' | 'grounds'>) {
  const name = build.kind === 'stand' ? config.stadium.stands.find(stand => stand.id === build.id)?.name : buildingOf(build.id, config)?.name
  return `${name ?? 'Build'} level ${build.level}`
}

/** What a level of a building does, in a line. */
export function groundEffectText(id: string, level: GroundLevel, config: Pick<GameConfig, 'cabinets'>) {
  if (id === 'physio') {
    const regen = level.regenMinutes ?? config.cabinets.energy.regenMinutes
    return `+${level.energy} energy · a point back every ${regen} min`
  }
  if (id === 'training')
    return `${level.slots === 1 ? '1 player' : `${level.slots} players`} at a time · ${level.trainMinutes} min a session · ${formatPercent(level.discount)} off`
  if (id === 'office')
    return `the assistant's warm-up: ${formatPercent(level.warmup, { signed: true })} attack every league match`
  if (id === 'tactics')
    return `${formatPercent(level.gauntletBoost, { signed: true })} strength in the Gauntlet`
  if (id === 'academy')
    return `${level.youth.map(rarity => RARITY_LABEL[rarity]).join(' and ')} players, an intake every ${level.intakeHours} h${level.copyChance > 0 ? ' · now and then a copy of one of yours' : ''}`
  return ''
}

/**
 * Whether a stand or a building could be built now, for the dots on the grounds' two tabs: the build slot is free and
 * the coins (with the stadium's pile) cover a next level.
 */
export function buildsWaiting(state: ClubState, config: GameConfig, pile: number): { stands: boolean, grounds: boolean } {
  if (state.grounds.build)
    return { stands: false, grounds: false }
  const purse = state.coins + pile
  const stands = config.stadium.stands.some((_, index) => {
    const next = nextStandLevel(state, index, config)
    return next !== null && next.cost <= purse
  })
  const grounds = openBuildings(config).some((building) => {
    const next = state.league.tier >= building.unlockTier ? nextGroundLevel(state, building.id, config) : null
    return next !== null && next.cost <= purse
  })
  return { stands, grounds }
}

/** How far off a plot is: the points still to win in this league, or how many promotions. */
export function unlockDistance(building: { unlockTier: number }, league: { tier: number, points: number }, config: GameConfig) {
  const steps = building.unlockTier - league.tier
  if (steps <= 0)
    return null
  if (steps === 1) {
    const left = Math.max(0, promotionGate(league.tier, config) - league.points)
    return `${left} ${left === 1 ? 'point' : 'points'} to win before you go up.`
  }
  return `${steps} promotions away.`
}
