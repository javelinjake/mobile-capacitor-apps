import type { ClubState, GameConfig, GameResponse, GroundId } from '@ld/pixel-pitch-core'
import { allComersOpen, crewsUnlocked, groundLevel, nextGroundLevel, openBuildings, stadiumPile } from '@ld/pixel-pitch-core'
import { ALL_COMERS_PAGE } from './cup-watch'

/** A part of the game the player has not met yet, for a row of its own in the To do list until it is opened once. */
export interface NewPart {
  id: string
  title: string
  detail: string
  to: string
}

/** Whether the coins in hand and the stadium's pile pay for a building's next level, with the build slot free. */
function canBuild(state: ClubState, config: GameConfig, now: number, id: GroundId) {
  const building = openBuildings(config).find(entry => entry.id === id)
  if (!building || state.league.tier < building.unlockTier || state.grounds.build)
    return false
  const next = nextGroundLevel(state, building.id, config)
  return next !== null && next.cost <= state.coins + stadiumPile(state, config, now)
}

/** A first level of a building, once its plot is open and the club can pay. */
function firstBuild(id: GroundId, name: string, detail: string, state: ClubState, config: GameConfig, now: number): NewPart | null {
  if (groundLevel(state, id) > 0 || !canBuild(state, config, now, id))
    return null
  return { id: `build-${id}`, title: `Build the ${name}`, detail, to: '/stadium?tab=grounds' }
}

/** The guided first steps are claimed, or were skipped. */
export function firstStepsDone(game: GameResponse, config: GameConfig) {
  const { quests } = game.club.state
  return quests.skipped || quests.claimed.length >= config.quests.guidedSteps
}

/**
 * The parts of the game a player meets after the first steps, each once, when it is their time: the grounds, the
 * transfer list, and what opens up the leagues (crews, the All-Comers Cup, more buildings). Never before the stage
 * they belong to.
 */
export function newParts({ game, config, now }: { game: GameResponse, config: GameConfig, now: number }): NewPart[] {
  const { state } = game.club
  if (!firstStepsDone(game, config))
    return []
  return [
    firstBuild('physio', 'Physio Room', 'New: your first club building', state, config, now),
    { id: 'transfers', title: 'Transfer list', detail: 'New: buy the player you want', to: '/transfers' },
    firstBuild('training', 'Training Ground', 'New: train players while you are away', state, config, now),
    crewsUnlocked(state.league.tier, config) ? { id: 'crews', title: 'Crews are open', detail: 'New: team up with friends', to: '/league?view=crew' } : null,
    allComersOpen(state.league.tier, config) ? { id: 'all-comers', title: 'The All-Comers Cup', detail: 'New: a cup with its own rule', to: ALL_COMERS_PAGE } : null,
    firstBuild('office', 'Manager\'s Office', 'New: an assistant for your matches', state, config, now),
    firstBuild('academy', 'Youth Academy', 'New: young players to sign, free', state, config, now),
  ].filter(part => part !== null)
}
