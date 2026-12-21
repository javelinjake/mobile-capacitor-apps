import type { Chain, DoodleState, PlayerId } from '../types'
import type { ChainView, DoodleView } from '../view'
import type { GameModule, Place } from './module'
import { RoomError } from '../context'
import { awardWinners, chainForTurn, doodleDone, doodleNext, doodleRestartTimers, doodleSubmit, doodleTick, doodleVote, doodleWakeAt, startDoodle } from '../doodle'
import { findPlayer } from '../players'
import { reportedBy } from './reports'

/**
 * Doodle Relay's room points. Everyone draws on every chain, so a chain's wins go to the player who started it.
 * Awards won come first, then votes received. With no votes at all there is nothing to rank, so nobody gets a place.
 */
export function doodlePlaces(state: DoodleState): Place[] {
  const starterOf = new Map(state.chains.map(chain => [chain.id, chain.starterId]))
  const tally = new Map<PlayerId, { wins: number, votes: number }>(state.players.map(id => [id, { wins: 0, votes: 0 }]))
  let anyVotes = false
  state.awards.forEach((_, awardIndex) => {
    for (const chainId of Object.values(state.votes[awardIndex] ?? {})) {
      const row = tally.get(starterOf.get(chainId) ?? '')
      if (row) {
        row.votes += 1
        anyVotes = true
      }
    }
    for (const chainId of awardWinners(state, awardIndex)) {
      const row = tally.get(starterOf.get(chainId) ?? '')
      if (row)
        row.wins += 1
    }
  })
  if (!anyVotes)
    return []
  const sorted = [...tally].sort(([, a], [, b]) => b.wins - a.wins || b.votes - a.votes)
  return sorted.map(([playerId, row]) => ({
    playerId,
    rank: sorted.findIndex(([, other]) => other.wins === row.wins && other.votes === row.votes) + 1,
  }))
}

/** Doodle Relay. The rules are in `doodle.ts`. */
export const doodleModule: GameModule<DoodleState, DoodleView> = {
  kind: 'doodle',
  minPlayers: config => config.doodle.minPlayers,
  start: (room, players, _message, ctx) => startDoodle(room, players, ctx),
  act(state, room, playerId, message, ctx) {
    if (message.t === 'doodle.submit')
      return doodleSubmit(state, room, playerId, message, ctx)
    if (message.t === 'doodle.vote')
      return doodleVote(state, room, playerId, message)
    if (message.t === 'doodle.done')
      return doodleDone(state, room, playerId, message, ctx)
    throw new RoomError('not-now')
  },
  tick: doodleTick,
  next: doodleNext,
  restartTimers: doodleRestartTimers,
  wakeAt: doodleWakeAt,
  view(state, { room, viewerId, blocked, config }) {
    const chainView = (chain: Chain): ChainView => {
      const hidden = reportedBy(room, `chain:${chain.id}`, viewerId, config)
      return {
        id: chain.id,
        prompt: chain.prompt,
        starterId: chain.starterId,
        hidden,
        // A blocked player's strokes are left out, for the blocker only.
        layers: hidden ? [] : chain.layers.map(layer => (blocked.has(layer.playerId) ? { ...layer, strokes: [] } : layer)),
      }
    }
    const yourChain = (state.phase === 'draw' || state.phase === 'prompt') && viewerId ? chainForTurn(state, viewerId) : null
    const shown = state.phase === 'reveal'
      ? state.chains.slice(0, state.revealIndex + 1)
      : state.phase === 'vote' || state.phase === 'results' ? state.chains : []
    const votes = state.votes[state.awardIndex] ?? {}
    return {
      kind: 'doodle',
      phase: state.phase,
      players: state.players,
      turn: state.turn,
      turns: state.turns,
      deadlineAt: state.deadlineAt,
      submitted: state.submitted,
      yourChain: yourChain ? chainView(yourChain) : null,
      chains: shown.map(chainView),
      revealIndex: state.revealIndex,
      awardIndex: state.awardIndex,
      awards: state.awards,
      yourVote: state.phase === 'vote' && viewerId ? votes[viewerId] ?? null : null,
      done: state.phase === 'vote' ? state.voteDone : [],
      voted: state.phase === 'vote' ? Object.keys(votes) : [],
      winners: state.winners,
    }
  },
  places: state => doodlePlaces(state),
  reportable(state, room, id) {
    const chain = state.chains.find(item => item.id === id)
    if (!chain)
      return null
    const hashOf = (playerId: PlayerId) => findPlayer(room, playerId)?.deviceHash ?? ''
    return {
      key: `chain:${chain.id}`,
      snapshot: { prompt: chain.prompt, layers: chain.layers.map(layer => ({ deviceHash: hashOf(layer.playerId), name: findPlayer(room, layer.playerId)?.name ?? '', strokes: layer.strokes })) },
    }
  },
  // Rooms saved before votes could be changed until Done.
  upgrade: saved => (saved.voteDone ? saved : { ...saved, voteDone: [] }),
}
