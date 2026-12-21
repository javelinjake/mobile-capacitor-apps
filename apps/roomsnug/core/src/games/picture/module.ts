import type { GameModule } from '../module'
import type { PictureState, PictureView } from './types'
import { RoomError } from '../../context'
import { judgingView } from '../shared/claims'
import { pictureNext, pictureRanking, pictureRestartTimers, pictureTick, pictureVote, startPicture } from './rules'

export const pictureModule: GameModule<PictureState, PictureView> = {
  kind: 'picture',
  minPlayers: config => config.picture.minPlayers,
  start: startPicture,
  act(state, _room, playerId, message) {
    if (message.t === 'judge.vote')
      return pictureVote(state, playerId, message)
    throw new RoomError('not-now')
  },
  tick: pictureTick,
  next: pictureNext,
  restartTimers: pictureRestartTimers,
  view(state, { viewerId }) {
    const secret = state.phase === 'look' || state.phase === 'pose' || state.phase === 'hold'
    return {
      kind: 'picture',
      phase: state.phase,
      players: state.players,
      variant: state.variant,
      round: state.round,
      rounds: state.rounds,
      scene: state.phase === 'intro' ? null : state.scene,
      photographer: state.phase === 'intro' ? null : state.photographer,
      deadlineAt: state.deadlineAt,
      yourBrief: secret && viewerId ? state.briefs[viewerId] ?? null : null,
      judging: state.phase === 'judge' && state.judging ? judgingView(state.judging, viewerId) : null,
      summary: state.phase === 'summary' || state.phase === 'results' ? state.summary : null,
      scores: state.scores,
      ranking: pictureRanking(state),
    }
  },
  places: state => pictureRanking(state).map(({ playerId, rank }) => ({ playerId, rank })),
}
