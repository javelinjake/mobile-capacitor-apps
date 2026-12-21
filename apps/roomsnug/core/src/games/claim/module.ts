import type { PlayerId } from '../../types'
import type { GameModule } from '../module'
import type { ClaimDrawing, ClaimDrawingView, ClaimState, ClaimView } from './types'
import { RoomError } from '../../context'
import { findPlayer } from '../../players'
import { reportedBy } from '../reports'
import { claimDone, claimNext, claimRanking, claimRestartTimers, claimSubmit, claimTick, claimVote, claimWakeAt, startClaim } from './rules'

const reportKey = (drawingId: string) => `claim:${drawingId}`

export const claimModule: GameModule<ClaimState, ClaimView> = {
  kind: 'claim',
  minPlayers: config => config.claim.minPlayers,
  start: (room, players, _message, ctx) => startClaim(room, players, ctx),
  act(state, room, playerId, message, ctx) {
    if (message.t === 'claim.submit')
      return claimSubmit(state, room, playerId, message, ctx)
    if (message.t === 'claim.vote')
      return claimVote(state, room, playerId, message)
    if (message.t === 'claim.done')
      return claimDone(state, room, playerId, message, ctx)
    throw new RoomError('not-now')
  },
  tick: claimTick,
  next: claimNext,
  restartTimers: claimRestartTimers,
  wakeAt: claimWakeAt,
  view(state, { room, viewerId, blocked, config }) {
    const drawingView = (drawing: ClaimDrawing): ClaimDrawingView => {
      const hidden = reportedBy(room, reportKey(drawing.id), viewerId, config)
      // A blocked player's strokes are left out, for the blocker only.
      return { ...drawing, hidden, strokes: hidden || blocked.has(drawing.playerId) ? [] : drawing.strokes }
    }
    const shown = state.phase === 'gallery' || state.phase === 'vote' || state.phase === 'roundup' || state.phase === 'results'
    const votes = state.votes[state.awardIndex] ?? {}
    return {
      kind: 'claim',
      phase: state.phase,
      players: state.players,
      round: state.round,
      rounds: state.rounds,
      evidence: state.phase === 'intro' ? null : state.evidence,
      deadlineAt: state.deadlineAt,
      submitted: state.submitted,
      drawings: shown ? state.drawings.map(drawingView) : [],
      galleryIndex: state.galleryIndex,
      awardIndex: state.awardIndex,
      awards: config.claim.awards,
      yourVote: state.phase === 'vote' && viewerId ? votes[viewerId] ?? null : null,
      done: state.phase === 'vote' ? state.voteDone : [],
      roundup: state.phase === 'roundup' || state.phase === 'results' ? state.roundup : null,
      scores: state.scores,
      ranking: claimRanking(state),
    }
  },
  places: state => claimRanking(state).map(({ playerId, rank }) => ({ playerId, rank })),
  reportable(state, room, id) {
    const drawing = state.drawings.find(item => item.id === id)
    if (!drawing)
      return null
    const hashOf = (playerId: PlayerId) => findPlayer(room, playerId)?.deviceHash ?? ''
    return {
      key: reportKey(drawing.id),
      snapshot: { evidence: state.evidence?.title ?? '', deviceHash: hashOf(drawing.playerId), name: findPlayer(room, drawing.playerId)?.name ?? '', strokes: drawing.strokes },
    }
  },
}
