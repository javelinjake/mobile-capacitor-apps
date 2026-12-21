import type { GameConfig } from './config'
import type { Ctx } from './context'
import type { PackId, PlayerId, QuizState, Room } from './types'
import { timed } from './config'
import { roll, RoomError } from './context'
import { activeOf } from './players'

/** Points for a correct answer: 100, less 10 for every full 2 seconds, never below 50. 3.2 seconds scores 90. */
export function quizPoints(elapsedMs: number, config: GameConfig): number {
  const { maxPoints, minPoints, pointsStep, stepEveryMs } = config.quiz
  return Math.max(minPoints, maxPoints - pointsStep * Math.floor(Math.max(0, elapsedMs) / stepEveryMs))
}

/**
 * The time an answer took. The phone's own measure is fairer than the arrival time (it leaves out the network), so
 * it is believed when it agrees with what the server saw: at most a slow connection's worth quicker, or a clock
 * error's worth slower. Anything else uses the server's own clock. Each game sets its own allowance: the quiz scores
 * in 2-second bands, so a wide one is worth at most one band; a game scored on the timing itself needs a narrow one.
 */
export function acceptedElapsed(claimedMs: unknown, serverElapsedMs: number, limitMs: number, allowance: { earlyMs: number, lateMs: number }): number {
  const server = Math.max(0, Math.min(limitMs, serverElapsedMs))
  if (typeof claimedMs !== 'number' || !Number.isFinite(claimedMs) || claimedMs < 0 || claimedMs > limitMs)
    return server
  if (claimedMs < server - allowance.earlyMs || claimedMs > server + allowance.lateMs)
    return server
  return Math.round(claimedMs)
}

/** Starts a quiz: questions drawn at random from the pack, none the room has already played. */
export function startQuiz(room: Room, players: PlayerId[], packId: PackId, ctx: Ctx, options: { category?: string, pace?: 'manual' | 'quick' } = {}): Room {
  const category = options.category && options.category !== 'mixed' ? options.category : null
  const pool = ctx.content.questions(packId).filter(question => !category || question.category === category)
  if (pool.length === 0)
    throw new RoomError('not-now')
  const count = Math.min(ctx.config.quiz.questionsPerGame, pool.length)
  const played = new Set(room.playedQuestionIds)
  let fresh = pool.filter(question => !played.has(question.id))
  let playedIds = room.playedQuestionIds
  if (fresh.length < count) {
    // The room has been through the pack: start it again rather than stop the game.
    const inPack = new Set(pool.map(question => question.id))
    playedIds = playedIds.filter(id => !inPack.has(id))
    fresh = pool
  }
  const rolled = roll(room, 'quiz')
  const questionIds = rolled.rng.shuffle(fresh).slice(0, count).map(question => question.id)
  const zeros = Object.fromEntries(players.map(id => [id, 0]))
  const game: QuizState = {
    kind: 'quiz',
    pace: options.pace ?? 'quick',
    packId,
    players,
    questionIds,
    index: 0,
    phase: 'intro',
    question: null,
    revealAt: 0,
    deadlineAt: ctx.now + timed(ctx.config.room.introMs, room.extraTime, ctx.config),
    answers: {},
    reveal: null,
    scores: { ...zeros },
    correct: { ...zeros },
    timeMs: { ...zeros },
  }
  return { ...rolled.room, status: 'playing', pausedBy: null, game, playedQuestionIds: [...playedIds, ...questionIds] }
}

function findQuestion(state: QuizState, ctx: Ctx) {
  const question = ctx.content.questions(state.packId).find(item => item.id === state.questionIds[state.index])
  if (!question)
    throw new Error(`Question ${state.questionIds[state.index]} is not in pack ${state.packId}.`)
  return question
}

function openQuestion(state: QuizState, index: number, room: Room, ctx: Ctx): QuizState {
  const next = { ...state, index }
  const { id, text, options } = findQuestion(next, ctx)
  const revealAt = ctx.now + ctx.config.room.leadMs
  return {
    ...next,
    phase: 'question',
    question: { id, text, options },
    revealAt,
    deadlineAt: revealAt + timed(ctx.config.quiz.answerMs, room.extraTime, ctx.config),
    answers: {},
    reveal: null,
  }
}

/** How long a reveal waits: a short while on quick pace, and for the host (or a long idle) on manual. */
function revealFor(state: QuizState, room: Room, ctx: Ctx): number {
  return timed(state.pace === 'manual' ? ctx.config.quiz.manualIdleMs : ctx.config.quiz.revealMs, room.extraTime, ctx.config)
}

function closeQuestion(state: QuizState, room: Room, ctx: Ctx): QuizState {
  const { answer } = findQuestion(state, ctx)
  const limit = state.deadlineAt - state.revealAt
  const active = new Set(activeOf(room, state.players))
  const scores = { ...state.scores }
  const correct = { ...state.correct }
  const timeMs = { ...state.timeMs }
  const gained: Record<PlayerId, number> = {}
  const noAnswer: { playerId: PlayerId, reason: 'time' | 'away' }[] = []
  for (const id of state.players) {
    const given = state.answers[id]
    if (!given) {
      noAnswer.push({ playerId: id, reason: active.has(id) ? 'time' : 'away' })
      timeMs[id] += limit
      gained[id] = 0
      continue
    }
    timeMs[id] += given.elapsedMs
    gained[id] = given.choice === answer ? quizPoints(given.elapsedMs, ctx.config) : 0
    scores[id] += gained[id]
    if (given.choice === answer)
      correct[id] += 1
  }
  return {
    ...state,
    phase: 'reveal',
    deadlineAt: ctx.now + revealFor(state, room, ctx),
    reveal: { answer, gained, noAnswer },
    scores,
    correct,
    timeMs,
  }
}

function afterReveal(state: QuizState, room: Room, ctx: Ctx): QuizState {
  if (state.index + 1 < state.questionIds.length)
    return openQuestion(state, state.index + 1, room, ctx)
  return { ...state, phase: 'results', deadlineAt: 0 }
}

function everyoneAnswered(state: QuizState, room: Room) {
  const active = activeOf(room, state.players)
  return active.length > 0 && active.every(id => state.answers[id])
}

/** A player's first tap locks in their answer. A second tap changes nothing. */
export function quizAnswer(state: QuizState, room: Room, playerId: PlayerId, message: { index: number, choice: number, elapsedMs: number }, ctx: Ctx): QuizState {
  if (state.phase !== 'question' || message.index !== state.index || !state.question)
    throw new RoomError('not-now')
  if (!activeOf(room, state.players).includes(playerId))
    throw new RoomError('not-now')
  if (state.answers[playerId])
    return state
  if (!Number.isInteger(message.choice) || message.choice < 0 || message.choice >= state.question.options.length)
    throw new RoomError('bad-message')
  if (ctx.now > state.deadlineAt)
    throw new RoomError('not-now')
  const limit = state.deadlineAt - state.revealAt
  const elapsedMs = acceptedElapsed(message.elapsedMs, ctx.now - state.revealAt, limit, { earlyMs: ctx.config.quiz.clientEarlyAllowanceMs, lateMs: ctx.config.quiz.clientLateAllowanceMs })
  const answered = { ...state, answers: { ...state.answers, [playerId]: { choice: message.choice, elapsedMs } } }
  return everyoneAnswered(answered, room) ? closeQuestion(answered, room, ctx) : answered
}

/** Moves the quiz on when a deadline has passed, or when everyone still here has answered. */
export function quizTick(state: QuizState, room: Room, ctx: Ctx): QuizState {
  if (state.phase === 'intro' && ctx.now >= state.deadlineAt)
    return openQuestion(state, 0, room, ctx)
  if (state.phase === 'question' && (ctx.now >= state.deadlineAt || everyoneAnswered(state, room)))
    return closeQuestion(state, room, ctx)
  if (state.phase === 'reveal' && ctx.now >= state.deadlineAt)
    return afterReveal(state, room, ctx)
  return state
}

/** The host skips the intro card or the reveal. */
export function quizNext(state: QuizState, room: Room, ctx: Ctx): QuizState {
  if (state.phase === 'intro')
    return openQuestion(state, 0, room, ctx)
  if (state.phase === 'reveal')
    return afterReveal(state, room, ctx)
  throw new RoomError('not-now')
}

/** After a pause the current step's timer starts again from the top. */
export function quizRestartTimers(state: QuizState, room: Room, ctx: Ctx): QuizState {
  const { config, now } = ctx
  if (state.phase === 'intro')
    return { ...state, deadlineAt: now + timed(config.room.introMs, room.extraTime, config) }
  if (state.phase === 'question') {
    const revealAt = now + config.room.leadMs
    return { ...state, revealAt, deadlineAt: revealAt + timed(config.quiz.answerMs, room.extraTime, config) }
  }
  if (state.phase === 'reveal')
    return { ...state, deadlineAt: now + revealFor(state, room, ctx) }
  return state
}

export interface QuizRank {
  playerId: PlayerId
  /** Players level on score, correct answers and time share a place. */
  rank: number
  score: number
  correct: number
}

/** Highest score first. Ties break on more correct answers, then on less total answer time, then the place is shared. */
export function quizRanking(state: Pick<QuizState, 'players' | 'scores' | 'correct' | 'timeMs'>, config: GameConfig): QuizRank[] {
  const key = (id: PlayerId) => [-state.scores[id], -state.correct[id], Math.round(state.timeMs[id] / config.quiz.tieTimeRoundMs)]
  const compare = (a: PlayerId, b: PlayerId) => {
    const left = key(a)
    const right = key(b)
    return left[0] - right[0] || left[1] - right[1] || left[2] - right[2]
  }
  const sorted = [...state.players].sort(compare)
  return sorted.map((playerId, index) => {
    const first = sorted.findIndex(other => compare(other, playerId) === 0)
    return { playerId, rank: (first === -1 ? index : first) + 1, score: state.scores[playerId], correct: state.correct[playerId] }
  })
}
