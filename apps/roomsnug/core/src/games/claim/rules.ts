import type { Ctx } from '../../context'
import type { PlayerId, Room, Stroke } from '../../types'
import type { ClaimRank, ClaimRoundup, ClaimState } from './types'
import { timed } from '../../config'
import { roll, RoomError } from '../../context'
import { activeOf } from '../../players'
import { strokesProblem } from '../../strokes'
import { votesFor, winnersOf } from '../shared/award-vote'
import { drawFresh } from '../shared/fresh'
import { rankBy } from '../shared/ranking'

/**
 * The Insurance Claim. Everyone sees the same aftermath and has 25 seconds to draw what caused it. The drawings go
 * round as a gallery, then the room votes for two awards: one they'd pay out on, and one with further questions.
 */

type Step = ClaimState | { state: ClaimState, room: Room }

const later = (ms: number, room: Room, ctx: Ctx) => ctx.now + timed(ms, room.extraTime, ctx.config)

export function startClaim(room: Room, players: PlayerId[], ctx: Ctx): Room {
  const { evidence } = ctx.content.games.claim
  if (evidence.length === 0)
    throw new RoomError('not-now')
  const rolled = roll(room, 'claim')
  const dealt = drawFresh(rolled.room, 'claim-evidence', evidence.map(item => item.id), ctx.config.claim.rounds, rolled.rng)
  const zeros = Object.fromEntries(players.map(id => [id, 0]))
  const game: ClaimState = {
    kind: 'claim',
    players,
    phase: 'intro',
    round: 0,
    rounds: ctx.config.claim.rounds,
    evidenceIds: dealt.ids,
    evidence: null,
    drawings: [],
    submitted: [],
    galleryIndex: 0,
    awardIndex: 0,
    votes: [],
    voteDone: [],
    deadlineAt: later(ctx.config.room.introMs, room, ctx),
    roundup: null,
    scores: { ...zeros },
    awardsWon: { ...zeros },
  }
  return { ...dealt.room, status: 'playing', pausedBy: null, game }
}

function openEvidence(state: ClaimState, round: number, room: Room, ctx: Ctx): ClaimState {
  const evidence = ctx.content.games.claim.evidence.find(item => item.id === state.evidenceIds[round])
  if (!evidence)
    throw new Error(`Evidence ${state.evidenceIds[round]} is not in the content.`)
  return {
    ...state,
    phase: 'evidence',
    round,
    evidence,
    drawings: [],
    submitted: [],
    galleryIndex: 0,
    awardIndex: 0,
    votes: [],
    voteDone: [],
    roundup: null,
    deadlineAt: later(ctx.config.claim.evidenceMs, room, ctx),
  }
}

function openDraw(state: ClaimState, room: Room, ctx: Ctx): ClaimState {
  return { ...state, phase: 'draw', deadlineAt: later(ctx.config.claim.drawMs, room, ctx) }
}

/** Drawing is over. The drawings go round in a shuffled order, not the order they came in. Each is named. */
function closeDraw(state: ClaimState, room: Room, ctx: Ctx): Step {
  const rolled = roll(room, `claim-gallery-${state.round}`)
  const drawings = rolled.rng.shuffle(state.drawings)
  if (drawings.length === 0)
    return { state: closeRound({ ...state, drawings }, room, ctx), room: rolled.room }
  return { state: { ...state, phase: 'gallery', drawings, galleryIndex: 0, deadlineAt: later(ctx.config.claim.galleryMs, room, ctx) }, room: rolled.room }
}

function openVote(state: ClaimState, awardIndex: number, room: Room, ctx: Ctx): ClaimState {
  return {
    ...state,
    phase: 'vote',
    awardIndex,
    votes: [...state.votes.slice(0, awardIndex), {}],
    voteDone: [],
    deadlineAt: later(ctx.config.claim.voteMs, room, ctx),
  }
}

function afterGallery(state: ClaimState, room: Room, ctx: Ctx): ClaimState {
  if (state.galleryIndex + 1 < state.drawings.length)
    return { ...state, galleryIndex: state.galleryIndex + 1, deadlineAt: later(ctx.config.claim.galleryMs, room, ctx) }
  return openVote(state, 0, room, ctx)
}

/** A point for each vote your drawing got, and more for each award it won. A tie shares an award. */
export function scoreClaimRound(state: Pick<ClaimState, 'round' | 'players' | 'drawings' | 'votes'>, ctx: Pick<Ctx, 'config'>): ClaimRoundup {
  const ownerOf = new Map(state.drawings.map(drawing => [drawing.id, drawing.playerId]))
  const ids = state.drawings.map(drawing => drawing.id)
  const received = votesFor(state.votes)
  const winners = state.votes.map(award => winnersOf(award, ids).map(id => ownerOf.get(id)!))
  const votes = Object.fromEntries(state.players.map(id => [id, 0]))
  for (const [drawingId, count] of received) {
    const owner = ownerOf.get(drawingId)
    if (owner)
      votes[owner] = (votes[owner] ?? 0) + count
  }
  const gained = Object.fromEntries(state.players.map(id => [
    id,
    (votes[id] ?? 0) * ctx.config.claim.votePoints + winners.filter(award => award.includes(id)).length * ctx.config.claim.awardPoints,
  ]))
  return { round: state.round, votes, winners, gained }
}

function closeRound(state: ClaimState, room: Room, ctx: Ctx): ClaimState {
  const roundup = scoreClaimRound(state, ctx)
  const scores = { ...state.scores }
  const awardsWon = { ...state.awardsWon }
  for (const id of state.players) {
    scores[id] = (scores[id] ?? 0) + (roundup.gained[id] ?? 0)
    awardsWon[id] = (awardsWon[id] ?? 0) + roundup.winners.filter(award => award.includes(id)).length
  }
  return { ...state, phase: 'roundup', roundup, scores, awardsWon, voteDone: [], deadlineAt: later(ctx.config.claim.roundupMs, room, ctx) }
}

function closeVote(state: ClaimState, room: Room, ctx: Ctx): ClaimState {
  if (state.awardIndex + 1 < ctx.config.claim.awards.length)
    return openVote(state, state.awardIndex + 1, room, ctx)
  return closeRound(state, room, ctx)
}

function afterRoundup(state: ClaimState, room: Room, ctx: Ctx): ClaimState {
  if (state.round + 1 >= state.rounds)
    return { ...state, phase: 'results', deadlineAt: 0 }
  return openEvidence(state, state.round + 1, room, ctx)
}

function everyoneSubmitted(state: ClaimState, room: Room) {
  const active = activeOf(room, state.players)
  return active.length > 0 && active.every(id => state.submitted.includes(id))
}

function everyoneDone(state: ClaimState, room: Room) {
  const active = activeOf(room, state.players)
  return active.length > 0 && active.every(id => state.voteDone.includes(id))
}

/**
 * A drawing's id: the game, the round and the player. Reports are kept with the room, so the game is in it: a drawing
 * reported in one game must not hide (or block a report of) the same player's drawing in the next.
 */
const drawingId = (room: Room, round: number, playerId: PlayerId) => `${room.gamesStarted}.${round}.${playerId}`

/** A player's drawing: sent on Done, or by the phone itself at the deadline. Once only. */
export function claimSubmit(state: ClaimState, room: Room, playerId: PlayerId, message: { round: number, strokes: unknown }, ctx: Ctx): ClaimState {
  if (state.phase !== 'draw' || message.round !== state.round || !state.players.includes(playerId) || state.submitted.includes(playerId))
    throw new RoomError('not-now')
  if (strokesProblem(message.strokes, ctx.config.claim.drawing))
    throw new RoomError('bad-drawing')
  return {
    ...state,
    submitted: [...state.submitted, playerId],
    drawings: [...state.drawings, { id: drawingId(room, state.round, playerId), playerId, strokes: message.strokes as Stroke[] }],
  }
}

/** One vote per award, never for your own drawing. It can be changed until Done. */
export function claimVote(state: ClaimState, room: Room, playerId: PlayerId, message: { round: number, awardIndex: number, drawingId: string }): ClaimState {
  if (state.phase !== 'vote' || message.round !== state.round || message.awardIndex !== state.awardIndex)
    throw new RoomError('not-now')
  if (!activeOf(room, state.players).includes(playerId) || state.voteDone.includes(playerId))
    throw new RoomError('not-now')
  const drawing = state.drawings.find(item => item.id === message.drawingId)
  if (!drawing || drawing.playerId === playerId)
    throw new RoomError('not-now')
  const votes = [...state.votes]
  votes[state.awardIndex] = { ...(state.votes[state.awardIndex] ?? {}), [playerId]: drawing.id }
  return { ...state, votes }
}

export function claimDone(state: ClaimState, room: Room, playerId: PlayerId, message: { round: number, awardIndex: number }, ctx: Ctx): ClaimState {
  if (state.phase !== 'vote' || message.round !== state.round || message.awardIndex !== state.awardIndex)
    throw new RoomError('not-now')
  if (!activeOf(room, state.players).includes(playerId))
    throw new RoomError('not-now')
  if (state.voteDone.includes(playerId))
    return state
  const done = { ...state, voteDone: [...state.voteDone, playerId] }
  return everyoneDone(done, room) ? closeVote(done, room, ctx) : done
}

export function claimTick(state: ClaimState, room: Room, ctx: Ctx): Step {
  const due = ctx.now >= state.deadlineAt
  if (state.phase === 'intro' && due)
    return openEvidence(state, 0, room, ctx)
  if (state.phase === 'evidence' && due)
    return openDraw(state, room, ctx)
  if (state.phase === 'draw' && (ctx.now >= state.deadlineAt + ctx.config.claim.submitGraceMs || everyoneSubmitted(state, room)))
    return closeDraw(state, room, ctx)
  if (state.phase === 'gallery' && due)
    return afterGallery(state, room, ctx)
  if (state.phase === 'vote' && (due || everyoneDone(state, room)))
    return closeVote(state, room, ctx)
  if (state.phase === 'roundup' && due)
    return afterRoundup(state, room, ctx)
  return state
}

/** The host skips the intro, a drawing in the gallery, or the round's scores. Drawing and voting get their time. */
export function claimNext(state: ClaimState, room: Room, ctx: Ctx): Step {
  if (state.phase === 'intro')
    return openEvidence(state, 0, room, ctx)
  if (state.phase === 'evidence')
    return openDraw(state, room, ctx)
  if (state.phase === 'gallery')
    return afterGallery(state, room, ctx)
  if (state.phase === 'roundup')
    return afterRoundup(state, room, ctx)
  throw new RoomError('not-now')
}

export function claimRestartTimers(state: ClaimState, room: Room, ctx: Ctx): ClaimState {
  const { config } = ctx
  const base = { intro: config.room.introMs, evidence: config.claim.evidenceMs, draw: config.claim.drawMs, gallery: config.claim.galleryMs, vote: config.claim.voteMs, roundup: config.claim.roundupMs, results: 0 }[state.phase]
  return base === 0 ? state : { ...state, deadlineAt: later(base, room, ctx) }
}

/** The draw phase moves on after its deadline plus the wait for the phones' automatic submits. */
export function claimWakeAt(state: ClaimState, ctx: Ctx): number {
  return state.phase === 'draw' ? state.deadlineAt + ctx.config.claim.submitGraceMs : state.deadlineAt
}

/** Most points first, then most awards won. */
export function claimRanking(state: ClaimState): ClaimRank[] {
  const rows = state.players.map(playerId => ({ playerId, score: state.scores[playerId] ?? 0, awards: state.awardsWon[playerId] ?? 0 }))
  return rankBy(rows, row => [row.score, row.awards])
}
