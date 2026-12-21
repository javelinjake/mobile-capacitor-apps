import type { Ctx } from '../../context'
import type { PlayerId, Room } from '../../types'
import type { Judging, JudgingTimes } from '../shared/claims'
import type { NormalCard, NormalRank, NormalState, NormalSummary } from './types'
import { timed } from '../../config'
import { roll, RoomError } from '../../context'
import { activeOf } from '../../players'
import { judgeNext, judgeRestart, judgeTick, judgeVote, startJudging } from '../shared/claims'
import { drawFresh } from '../shared/fresh'
import { rankBy } from '../shared/ranking'

/**
 * Perfectly Normal Behaviour. The room talks over a problem, and everyone has a secret mission to slip into the
 * conversation without being caught. Afterwards each claim is put to the room: a mission it accepts scores, a claim it
 * turns down costs a point.
 */

type Step = NormalState | { state: NormalState, room: Room }

function judgingTimes(room: Room, ctx: Ctx): JudgingTimes {
  return {
    voteMs: timed(ctx.config.normal.voteMs, room.extraTime, ctx.config),
    settleMs: timed(ctx.config.normal.settleMs, room.extraTime, ctx.config),
    verdictMs: timed(ctx.config.normal.verdictMs, room.extraTime, ctx.config),
  }
}

function cardOf(cards: readonly NormalCard[], id: string): NormalCard {
  const card = cards.find(item => item.id === id)
  if (!card)
    throw new Error(`Card ${id} is not in the content.`)
  return card
}

export function startNormal(room: Room, players: PlayerId[], ctx: Ctx): Room {
  const { problems, missions } = ctx.content.games.normal
  if (problems.length === 0 || missions.length === 0)
    throw new RoomError('not-now')
  const rolled = roll(room, 'normal')
  const dealt = drawFresh(rolled.room, 'normal-problems', problems.map(card => card.id), ctx.config.normal.rounds, rolled.rng)
  const zeros = Object.fromEntries(players.map(id => [id, 0]))
  const game: NormalState = {
    kind: 'normal',
    players,
    phase: 'intro',
    round: 0,
    rounds: ctx.config.normal.rounds,
    problemIds: dealt.ids,
    problem: null,
    missions: {},
    claimed: [],
    judging: null,
    deadlineAt: ctx.now + timed(ctx.config.room.introMs, room.extraTime, ctx.config),
    summary: null,
    scores: { ...zeros },
    accepted: { ...zeros },
  }
  return { ...dealt.room, status: 'playing', pausedBy: null, game }
}

/** A problem for the room, and a mission each nobody in the room has had yet. */
function openRound(state: NormalState, round: number, room: Room, ctx: Ctx): { state: NormalState, room: Room } {
  const { problems, missions } = ctx.content.games.normal
  const rolled = roll(room, `normal-${round}`)
  const dealt = drawFresh(rolled.room, 'normal-missions', missions.map(card => card.id), state.players.length, rolled.rng)
  return {
    room: dealt.room,
    state: {
      ...state,
      phase: 'discuss',
      round,
      problem: cardOf(problems, state.problemIds[round]),
      missions: Object.fromEntries(state.players.map((id, index) => [id, cardOf(missions, dealt.ids[index])])),
      claimed: [],
      judging: null,
      summary: null,
      deadlineAt: ctx.now + timed(ctx.config.normal.discussMs, room.extraTime, ctx.config),
    },
  }
}

/** Each claimed mission goes to the room, in a random order. With no claims, straight to the round's summary. */
function closeDiscussion(state: NormalState, room: Room, ctx: Ctx): Step {
  const rolled = roll(room, `normal-judge-${state.round}`)
  const order = rolled.rng.shuffle(state.claimed)
  const judging = startJudging(order.map(id => ({ playerId: id, text: state.missions[id]?.text ?? '' })), ctx.now, judgingTimes(room, ctx))
  if (!judging)
    return { state: closeRound(state, null, room, ctx), room: rolled.room }
  return { state: { ...state, phase: 'judge', judging, deadlineAt: judging.deadlineAt }, room: rolled.room }
}

/** Points for every claim: accepted scores, turned down costs. Unclaimed missions score nothing. */
export function scoreClaims(state: Pick<NormalState, 'players'>, judging: Judging | null, ctx: Pick<Ctx, 'config'>): Pick<NormalSummary, 'verdicts' | 'gained'> {
  const verdicts: NormalSummary['verdicts'] = {}
  judging?.items.forEach((item, index) => {
    const verdict = judging.verdicts[index]
    if (verdict)
      verdicts[item.playerId] = verdict
  })
  const gained = Object.fromEntries(state.players.map((id) => {
    const verdict = verdicts[id]
    return [id, !verdict ? 0 : verdict.accepted ? ctx.config.normal.acceptedPoints : -ctx.config.normal.rejectedPoints]
  }))
  return { verdicts, gained }
}

function closeRound(state: NormalState, judging: Judging | null, room: Room, ctx: Ctx): NormalState {
  const { verdicts, gained } = scoreClaims(state, judging, ctx)
  const scores = { ...state.scores }
  const accepted = { ...state.accepted }
  for (const id of state.players) {
    scores[id] = (scores[id] ?? 0) + (gained[id] ?? 0)
    if (verdicts[id]?.accepted)
      accepted[id] = (accepted[id] ?? 0) + 1
  }
  return {
    ...state,
    phase: 'summary',
    judging: null,
    scores,
    accepted,
    summary: { round: state.round, missions: state.missions, claimed: state.claimed, verdicts, gained },
    deadlineAt: ctx.now + timed(ctx.config.normal.summaryMs, room.extraTime, ctx.config),
  }
}

function afterSummary(state: NormalState, room: Room, ctx: Ctx): Step {
  if (state.round + 1 >= state.rounds)
    return { ...state, phase: 'results', deadlineAt: 0 }
  return openRound(state, state.round + 1, room, ctx)
}

/** "I did it", or taking it back. Only while the room is talking. */
export function normalClaim(state: NormalState, playerId: PlayerId, message: { round: number, done: boolean }): NormalState {
  if (state.phase !== 'discuss' || message.round !== state.round || !state.players.includes(playerId))
    throw new RoomError('not-now')
  const claimed = state.claimed.filter(id => id !== playerId)
  return { ...state, claimed: message.done ? [...claimed, playerId] : claimed }
}

export function normalVote(state: NormalState, playerId: PlayerId, message: { round: number, index: number, yes: boolean }): NormalState {
  if (state.phase !== 'judge' || !state.judging || message.round !== state.round)
    throw new RoomError('not-now')
  return { ...state, judging: judgeVote(state.judging, state.players, playerId, message) }
}

/** Judging moved on. Once it is over, the round is scored from the judging as it last stood, every verdict in. */
function afterJudging(state: NormalState, judging: Judging | null, room: Room, ctx: Ctx): NormalState {
  if (judging === state.judging)
    return state
  if (judging)
    return { ...state, judging, deadlineAt: judging.deadlineAt }
  return closeRound(state, state.judging, room, ctx)
}

export function normalTick(state: NormalState, room: Room, ctx: Ctx): Step {
  if (state.phase === 'intro' && ctx.now >= state.deadlineAt)
    return openRound(state, 0, room, ctx)
  if (state.phase === 'discuss' && ctx.now >= state.deadlineAt)
    return closeDiscussion(state, room, ctx)
  if (state.phase === 'judge' && state.judging) {
    const next = judgeTick(state.judging, activeOf(room, state.players), ctx.now, judgingTimes(room, ctx))
    return afterJudging(state, next, room, ctx)
  }
  if (state.phase === 'summary' && ctx.now >= state.deadlineAt)
    return afterSummary(state, room, ctx)
  return state
}

/** The host skips the intro, ends the talking early, closes a vote, or skips the summary. */
export function normalNext(state: NormalState, room: Room, ctx: Ctx): Step {
  if (state.phase === 'intro')
    return openRound(state, 0, room, ctx)
  if (state.phase === 'discuss')
    return closeDiscussion(state, room, ctx)
  if (state.phase === 'judge' && state.judging)
    return afterJudging(state, judgeNext(state.judging, ctx.now, judgingTimes(room, ctx)), room, ctx)
  if (state.phase === 'summary')
    return afterSummary(state, room, ctx)
  throw new RoomError('not-now')
}

export function normalRestartTimers(state: NormalState, room: Room, ctx: Ctx): NormalState {
  const { config, now } = ctx
  if (state.phase === 'judge' && state.judging) {
    const judging = judgeRestart(state.judging, now, judgingTimes(room, ctx))
    return { ...state, judging, deadlineAt: judging.deadlineAt }
  }
  const base = { intro: config.room.introMs, discuss: config.normal.discussMs, judge: config.normal.voteMs, summary: config.normal.summaryMs, results: 0 }[state.phase]
  return base === 0 ? state : { ...state, deadlineAt: now + timed(base, room.extraTime, config) }
}

/** Most points first, then most missions the room accepted. */
export function normalRanking(state: NormalState): NormalRank[] {
  const rows = state.players.map(playerId => ({ playerId, score: state.scores[playerId] ?? 0, accepted: state.accepted[playerId] ?? 0 }))
  return rankBy(rows, row => [row.score, row.accepted])
}
