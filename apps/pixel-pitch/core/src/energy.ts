import type { ClubState } from './club-state'
import type { GameConfig } from './config'
import { GameRuleError } from './errors'
import { groundEffect } from './grounds'

const MINUTE = 60_000

/** What the energy rules read: the Pass, the Physio Room's level (absent on an older saved club) and the reward energy. */
type EnergyClub = Pick<ClubState, 'idle'> & Partial<Pick<ClubState, 'grounds'>>
type EnergyConfig = Pick<GameConfig, 'cabinets'> & Partial<Pick<GameConfig, 'grounds'>>

/**
 * The arcade's stamina: one shared bar for every cabinet. Each play spends one; one comes back every so often. The
 * Physio Room adds to the top of the bar.
 */
export function energyMax(state: EnergyClub, config: EnergyConfig) {
  const { max, maxWithPass } = config.cabinets.energy
  return (state.idle.hasPass ? maxWithPass : max) + (groundEffect(state, 'physio', config)?.energy ?? 0)
}

/**
 * Energy given as a reward, kept above the bar (a refill would be wasted on a full one). It never refills, and it is
 * spent before the bar.
 */
export const energyExtra = (state: Pick<ClubState, 'energy'>) => state.energy.extra ?? 0

/** How long one point of energy takes to come back: sooner with a better Physio Room. */
export function regenMs(state: EnergyClub, config: EnergyConfig) {
  return (groundEffect(state, 'physio', config)?.regenMinutes ?? config.cabinets.energy.regenMinutes) * MINUTE
}

/**
 * Energy now. Only the time at which the bar will be full again is stored, never a counter, so it refills on the
 * server's clock whether or not anyone is looking, and gaining the Pass raises the ceiling at once.
 */
export function energyAt(state: EnergyClub & Pick<ClubState, 'energy'>, config: EnergyConfig, now: number) {
  return energyBarAt(state, config, now) + energyExtra(state)
}

/** Energy on the bar, which refills on its own: up to `energyMax`. */
export function energyBarAt(state: EnergyClub & Pick<ClubState, 'energy'>, config: EnergyConfig, now: number) {
  return Math.max(0, energyMax(state, config) - energyMissing(state, config, now))
}

/** Points the bar is short of full at `now`, by the time it is full again. */
export function energyMissing(state: EnergyClub & Pick<ClubState, 'energy'>, config: EnergyConfig, now: number) {
  return Math.ceil(Math.max(0, state.energy.fullAt - now) / regenMs(state, config))
}

/** When the next point of energy arrives, or null when the bar is full. */
export function nextEnergyAt(state: EnergyClub & Pick<ClubState, 'energy'>, config: EnergyConfig, now: number): number | null {
  if (state.energy.fullAt <= now)
    return null
  const regen = regenMs(state, config)
  const missing = Math.ceil((state.energy.fullAt - now) / regen)
  // Anything above the ceiling (the Pass ran out) is not worth waiting for.
  if (missing > energyMax(state, config))
    return state.energy.fullAt - energyMax(state, config) * regen
  return state.energy.fullAt - (missing - 1) * regen
}

/** Spends one point, from the extra first. Refuses when there is none. */
export function spendEnergy(state: ClubState, config: EnergyConfig, now: number): ClubState {
  if (energyAt(state, config, now) < 1)
    throw new GameRuleError('no-energy', 'Out of energy. It comes back a little at a time, or use gems for an extra play.')
  const extra = energyExtra(state)
  if (extra > 0)
    return { ...state, energy: { ...state.energy, extra: extra - 1 } }
  return { ...state, energy: { ...state.energy, fullAt: Math.max(state.energy.fullAt, now) + regenMs(state, config) } }
}
