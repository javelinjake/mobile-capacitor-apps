import type { GameConfig } from '../../config'
import type { Ctx } from '../../context'
import type { PlayerId, Room } from '../../types'
import type { MinuteQuestion, MinuteRank, MinuteReveal, MinuteState } from './types'
import { timed } from '../../config'
import { roll, RoomError } from '../../context'
import { activeOf } from '../../players'
import { drawFresh } from '../shared/fresh'
import { rankBy } from '../shared/ranking'

/**
 * Define "In a Minute". Everyone answers a question on a slider, then guesses where the room's middle answer will
 * land. The closest guesses score. The argument afterwards is the game.
 */

/** The middle of the answers: the one in the middle, or halfway between the two middle ones. */
export function middleOf(values: readonly number[]): number | null {
  if (values.length === 0)
    return null
  const sorted = [...values].sort((a, b) => a - b)
  const half = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 1 ? sorted[half] : (sorted[half - 1] + sorted[half]) / 2
}

/** A value the slider could have given: in range, and on a step. */
export function onScale(question: MinuteQuestion, value: number): boolean {
  if (!Number.isFinite(value) || value < question.min || value > question.max)
    return false
  const steps = (value - question.min) / question.step
  return Math.abs(steps - Math.round(steps)) < 1e-6
}

/** The nearest value the slider could give. */
export function snapValue(question: MinuteQuestion, value: number): number {
  const steps = Math.round((value - question.min) / question.step)
  return Math.min(question.max, Math.max(question.min, Number((question.min + steps * question.step).toFixed(6))))
}

/** Points for each guess: the closest few score, level guesses share a place. A player with no guess scores nothing. */
export function scoreGuesses(guesses: Record<PlayerId, number>, middle: number | null, config: GameConfig): Record<PlayerId, number> {
  if (middle === null)
    return {}
  const rows = Object.entries(guesses).map(([playerId, guess]) => ({ playerId, miss: Math.abs(guess - middle) }))
  const points = config.minute.guessPoints
  return Object.fromEntries(rankBy(rows, row => [-row.miss]).map(row => [row.playerId, points[row.rank - 1] ?? 0]))
}

function questionOf(id: string, ctx: Ctx): MinuteQuestion {
  const question = ctx.content.games.minute.questions.find(item => item.id === id)
  if (!question)
    throw new Error(`Question ${id} is not in the content.`)
  return question
}

export function startMinute(room: Room, players: PlayerId[], ctx: Ctx): Room {
  const questions = ctx.content.games.minute.questions
  if (questions.length === 0)
    throw new RoomError('not-now')
  const rolled = roll(room, 'minute')
  const count = Math.min(ctx.config.minute.questions, questions.length)
  const dealt = drawFresh(rolled.room, 'minute-questions', questions.map(question => question.id), count, rolled.rng)
  const zeros = Object.fromEntries(players.map(id => [id, 0]))
  const game: MinuteState = {
    kind: 'minute',
    players,
    phase: 'intro',
    index: 0,
    total: count,
    questionIds: dealt.ids,
    question: null,
    deadlineAt: ctx.now + timed(ctx.config.room.introMs, room.extraTime, ctx.config),
    answers: {},
    guesses: {},
    done: [],
    reveal: null,
    scores: { ...zeros },
    miss: { ...zeros },
  }
  return { ...dealt.room, status: 'playing', pausedBy: null, game }
}

function openQuestion(state: MinuteState, index: number, room: Room, ctx: Ctx): MinuteState {
  return {
    ...state,
    phase: 'answer',
    index,
    question: questionOf(state.questionIds[index], ctx),
    answers: {},
    guesses: {},
    done: [],
    reveal: null,
    deadlineAt: ctx.now + timed(ctx.config.minute.answerMs, room.extraTime, ctx.config),
  }
}

function openGuess(state: MinuteState, room: Room, ctx: Ctx): MinuteState {
  return { ...state, phase: 'guess', done: [], deadlineAt: ctx.now + timed(ctx.config.minute.guessMs, room.extraTime, ctx.config) }
}

function closeQuestion(state: MinuteState, room: Room, ctx: Ctx): MinuteState {
  const middle = middleOf(Object.values(state.answers))
  const gained = scoreGuesses(state.guesses, middle, ctx.config)
  const range = state.question ? state.question.max - state.question.min || 1 : 1
  const scores = { ...state.scores }
  const miss = { ...state.miss }
  for (const id of state.players) {
    scores[id] = (scores[id] ?? 0) + (gained[id] ?? 0)
    const guess = state.guesses[id]
    miss[id] = (miss[id] ?? 0) + (middle === null || guess === undefined ? 1 : Math.abs(guess - middle) / range)
  }
  const reveal: MinuteReveal = { middle, answers: { ...state.answers }, guesses: { ...state.guesses }, gained }
  return { ...state, phase: 'reveal', reveal, scores, miss, done: [], deadlineAt: ctx.now + timed(ctx.config.minute.revealIdleMs, room.extraTime, ctx.config) }
}

function afterReveal(state: MinuteState, room: Room, ctx: Ctx): MinuteState {
  if (state.index + 1 >= state.total)
    return { ...state, phase: 'results', deadlineAt: 0 }
  return openQuestion(state, state.index + 1, room, ctx)
}

/** Everyone still here has tapped Done: the stage closes shortly, unless its time is up sooner. */
function settled(state: MinuteState, room: Room, ctx: Ctx): MinuteState {
  const active = activeOf(room, state.players)
  if (active.length === 0 || !active.every(id => state.done.includes(id)))
    return state
  const sooner = ctx.now + timed(ctx.config.minute.settleMs, room.extraTime, ctx.config)
  return sooner < state.deadlineAt ? { ...state, deadlineAt: sooner } : state
}

/** A slider moved, or Done tapped. The latest value counts. Done locks it in. */
export function minuteSet(state: MinuteState, room: Room, playerId: PlayerId, message: { index: number, stage: 'answer' | 'guess', value: number, done?: boolean }, ctx: Ctx): MinuteState {
  if ((state.phase !== 'answer' && state.phase !== 'guess') || message.stage !== state.phase || message.index !== state.index || !state.players.includes(playerId))
    throw new RoomError('not-now')
  if (!state.question || !onScale(state.question, message.value))
    throw new RoomError('bad-message')
  if (state.done.includes(playerId))
    return state
  const key = state.phase === 'answer' ? 'answers' : 'guesses'
  const next: MinuteState = { ...state, [key]: { ...state[key], [playerId]: message.value }, done: message.done ? [...state.done, playerId] : state.done }
  return settled(next, room, ctx)
}

export function minuteTick(state: MinuteState, room: Room, ctx: Ctx): MinuteState {
  if (state.phase === 'intro' && ctx.now >= state.deadlineAt)
    return openQuestion(state, 0, room, ctx)
  if (state.phase === 'answer' || state.phase === 'guess') {
    const next = settled(state, room, ctx)
    if (ctx.now < next.deadlineAt)
      return next
    return next.phase === 'answer' ? openGuess(next, room, ctx) : closeQuestion(next, room, ctx)
  }
  if (state.phase === 'reveal' && ctx.now >= state.deadlineAt)
    return afterReveal(state, room, ctx)
  return state
}

/** The host skips the intro card, or moves on from a reveal when the room has finished arguing. */
export function minuteNext(state: MinuteState, room: Room, ctx: Ctx): MinuteState {
  if (state.phase === 'intro')
    return openQuestion(state, 0, room, ctx)
  if (state.phase === 'reveal')
    return afterReveal(state, room, ctx)
  throw new RoomError('not-now')
}

export function minuteRestartTimers(state: MinuteState, room: Room, ctx: Ctx): MinuteState {
  const { config, now } = ctx
  const base = { intro: config.room.introMs, answer: config.minute.answerMs, guess: config.minute.guessMs, reveal: config.minute.revealIdleMs, results: 0 }[state.phase]
  return base === 0 ? state : { ...state, deadlineAt: now + timed(base, room.extraTime, config) }
}

/** Most points first, then the guesses that were nearest over the whole game. */
export function minuteRanking(state: MinuteState): MinuteRank[] {
  const rows = state.players.map(playerId => ({ playerId, score: state.scores[playerId] ?? 0, miss: state.miss[playerId] ?? 0 }))
  return rankBy(rows, row => [row.score, -Math.round(row.miss * 1000)]).map(({ playerId, rank, score }) => ({ playerId, rank, score }))
}
