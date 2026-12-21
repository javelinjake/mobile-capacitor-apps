import type { GameConfig } from '../../config'
import type { Ctx } from '../../context'
import type { PlayerId, Room } from '../../types'
import type { SoundGroup, SoundsRank, SoundsState } from './types'
import { timed } from '../../config'
import { roll, RoomError } from '../../context'
import { drawFresh } from '../shared/fresh'
import { rankBy } from '../shared/ranking'

/**
 * Sounds Like Trouble. Every phone shows a sound in secret, and one other player has the same one (two others, in a
 * trio, when the numbers are odd). On Go everyone makes their noise at once and taps who they think matches.
 */

/** Pairs, with the last group a trio when the numbers are odd. */
export function groupSizes(players: number): number[] {
  const pairs = Math.floor(players / 2)
  return Array.from({ length: pairs }, (_, index) => (index === pairs - 1 && players % 2 === 1 ? 3 : 2))
}

export function groupOf(state: Pick<SoundsState, 'groups'>, playerId: PlayerId): SoundGroup | undefined {
  return state.groups.find(group => group.players.includes(playerId))
}

/** Right names score, wrong ones cost. */
export function scorePicks(state: Pick<SoundsState, 'groups' | 'picks' | 'players'>, config: GameConfig): Record<PlayerId, number> {
  return Object.fromEntries(state.players.map((id) => {
    const mates = new Set(groupOf(state, id)?.players.filter(other => other !== id) ?? [])
    const picks = state.picks[id] ?? []
    const right = picks.filter(pick => mates.has(pick)).length
    return [id, right * config.sounds.rightPoints - (picks.length - right) * config.sounds.wrongPoints]
  }))
}

export function startSounds(room: Room, players: PlayerId[], ctx: Ctx): Room {
  if (ctx.content.games.sounds.families.length === 0)
    throw new RoomError('not-now')
  const zeros = Object.fromEntries(players.map(id => [id, 0]))
  const game: SoundsState = {
    kind: 'sounds',
    players,
    phase: 'intro',
    round: 0,
    rounds: ctx.config.sounds.rounds,
    family: null,
    groups: [],
    picks: {},
    deadlineAt: ctx.now + timed(ctx.config.room.introMs, room.extraTime, ctx.config),
    reveal: null,
    scores: { ...zeros },
    found: { ...zeros },
  }
  return { ...room, status: 'playing', pausedBy: null, game }
}

/** Deals a family the room has not had, and a different sound from it to each group. */
function openLook(state: SoundsState, round: number, room: Room, ctx: Ctx): { state: SoundsState, room: Room } {
  const rolled = roll(room, `sounds-${round}`)
  const families = ctx.content.games.sounds.families
  const sizes = groupSizes(state.players.length)
  const big = families.filter(family => family.sounds.length >= sizes.length)
  const dealt = drawFresh(rolled.room, 'sounds-families', (big.length > 0 ? big : families).map(family => family.id), 1, rolled.rng)
  const family = families.find(item => item.id === dealt.ids[0])!
  const sounds = rolled.rng.shuffle(family.sounds)
  const order = rolled.rng.shuffle(state.players)
  let at = 0
  const groups = sizes.map((size, index) => {
    const players = order.slice(at, at + size)
    at += size
    return { sound: sounds[index % sounds.length], players }
  })
  return {
    room: dealt.room,
    state: {
      ...state,
      phase: 'look',
      round,
      family: { id: family.id, title: family.title },
      groups,
      picks: {},
      reveal: null,
      deadlineAt: ctx.now + timed(ctx.config.sounds.lookMs, room.extraTime, ctx.config),
    },
  }
}

function closeRound(state: SoundsState, room: Room, ctx: Ctx): SoundsState {
  const gained = scorePicks(state, ctx.config)
  const scores = { ...state.scores }
  const found = { ...state.found }
  for (const id of state.players) {
    scores[id] = (scores[id] ?? 0) + (gained[id] ?? 0)
    const mates = groupOf(state, id)?.players ?? []
    found[id] = (found[id] ?? 0) + (state.picks[id] ?? []).filter(pick => pick !== id && mates.includes(pick)).length
  }
  return {
    ...state,
    phase: 'reveal',
    scores,
    found,
    reveal: { round: state.round, groups: state.groups, picks: { ...state.picks }, gained },
    deadlineAt: ctx.now + timed(ctx.config.sounds.revealMs, room.extraTime, ctx.config),
  }
}

function afterReveal(state: SoundsState, room: Room, ctx: Ctx): SoundsState | { state: SoundsState, room: Room } {
  if (state.round + 1 >= state.rounds)
    return { ...state, phase: 'results', deadlineAt: 0 }
  return openLook(state, state.round + 1, room, ctx)
}

/** Who you think shares your sound: as many names as there are others with it, or fewer. Sent whole each time. */
export function soundsPick(state: SoundsState, playerId: PlayerId, message: { round: number, playerIds: string[] }): SoundsState {
  if ((state.phase !== 'perform' && state.phase !== 'look') || message.round !== state.round || !state.players.includes(playerId))
    throw new RoomError('not-now')
  const group = groupOf(state, playerId)
  const picks = [...new Set(message.playerIds)]
  if (!group || picks.length > group.players.length - 1 || picks.some(id => id === playerId || !state.players.includes(id)))
    throw new RoomError('bad-message')
  return { ...state, picks: { ...state.picks, [playerId]: picks } }
}

export function soundsTick(state: SoundsState, room: Room, ctx: Ctx): SoundsState | { state: SoundsState, room: Room } {
  if (state.phase === 'intro' && ctx.now >= state.deadlineAt)
    return openLook(state, 0, room, ctx)
  if (state.phase === 'look' && ctx.now >= state.deadlineAt)
    return { ...state, phase: 'perform', deadlineAt: ctx.now + timed(ctx.config.sounds.performMs, room.extraTime, ctx.config) }
  if (state.phase === 'perform' && ctx.now >= state.deadlineAt)
    return closeRound(state, room, ctx)
  if (state.phase === 'reveal' && ctx.now >= state.deadlineAt)
    return afterReveal(state, room, ctx)
  return state
}

export function soundsNext(state: SoundsState, room: Room, ctx: Ctx): SoundsState | { state: SoundsState, room: Room } {
  if (state.phase === 'intro')
    return openLook(state, 0, room, ctx)
  if (state.phase === 'reveal')
    return afterReveal(state, room, ctx)
  throw new RoomError('not-now')
}

export function soundsRestartTimers(state: SoundsState, room: Room, ctx: Ctx): SoundsState {
  const { config, now } = ctx
  const base = { intro: config.room.introMs, look: config.sounds.lookMs, perform: config.sounds.performMs, reveal: config.sounds.revealMs, results: 0 }[state.phase]
  return base === 0 ? state : { ...state, deadlineAt: now + timed(base, room.extraTime, config) }
}

export function soundsRanking(state: SoundsState): SoundsRank[] {
  const rows = state.players.map(playerId => ({ playerId, score: state.scores[playerId] ?? 0, found: state.found[playerId] ?? 0 }))
  return rankBy(rows, row => [row.score, row.found])
}
