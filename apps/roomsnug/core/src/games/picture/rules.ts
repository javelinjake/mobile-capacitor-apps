import type { Ctx } from '../../context'
import type { PlayerId, Room } from '../../types'
import type { StartMessage } from '../module'
import type { Judging, JudgingTimes } from '../shared/claims'
import type { PictureCard, PictureRank, PictureState, PictureSummary, PictureVariant } from './types'
import { timed } from '../../config'
import { roll, RoomError } from '../../context'
import { activeOf } from '../../players'
import { judgeNext, judgeRestart, judgeTick, judgeVote, startJudging } from '../shared/claims'
import { drawFresh } from '../shared/fresh'
import { rankBy } from '../shared/ranking'
import { PICTURE_VARIANTS } from './types'

/**
 * Get in the Picture. Everyone poses for the same photo, each with a secret brief ("get both feet off the floor").
 * Someone takes it with their own camera; the app never sees it. Then each brief goes to the room: pulled off, or
 * not quite.
 */

type Step = PictureState | { state: PictureState, room: Room }

function judgingTimes(room: Room, ctx: Ctx): JudgingTimes {
  return {
    voteMs: timed(ctx.config.picture.voteMs, room.extraTime, ctx.config),
    settleMs: timed(ctx.config.picture.settleMs, room.extraTime, ctx.config),
    verdictMs: timed(ctx.config.picture.verdictMs, room.extraTime, ctx.config),
  }
}

function cardOf(cards: readonly PictureCard[], id: string): PictureCard {
  const card = cards.find(item => item.id === id)
  if (!card)
    throw new Error(`Card ${id} is not in the content.`)
  return card
}

function variantOf(message: StartMessage): PictureVariant {
  return (PICTURE_VARIANTS as readonly string[]).includes(message.variant ?? '') ? message.variant as PictureVariant : 'turns'
}

export function startPicture(room: Room, players: PlayerId[], message: StartMessage, ctx: Ctx): Room {
  const { scenes, briefs } = ctx.content.games.picture
  if (scenes.length === 0 || briefs.length === 0)
    throw new RoomError('not-now')
  const variant = variantOf(message)
  const rolled = roll(room, 'picture')
  const dealt = drawFresh(rolled.room, 'picture-scenes', scenes.map(card => card.id), ctx.config.picture.rounds, rolled.rng)
  const zeros = Object.fromEntries(players.map(id => [id, 0]))
  const game: PictureState = {
    kind: 'picture',
    players,
    variant,
    phase: 'intro',
    round: 0,
    rounds: ctx.config.picture.rounds,
    sceneIds: dealt.ids,
    scene: null,
    photographers: variant === 'turns' ? rolled.rng.shuffle(players) : [],
    photographer: null,
    briefs: {},
    judging: null,
    deadlineAt: ctx.now + timed(ctx.config.room.introMs, room.extraTime, ctx.config),
    summary: null,
    scores: { ...zeros },
    pulledOff: { ...zeros },
  }
  return { ...dealt.room, status: 'playing', pausedBy: null, game }
}

/** The scene, whose turn it is behind the camera, and a fresh brief for everyone in front of it. */
function openRound(state: PictureState, round: number, room: Room, ctx: Ctx): { state: PictureState, room: Room } {
  const { scenes, briefs } = ctx.content.games.picture
  const photographer = state.photographers.length > 0 ? state.photographers[round % state.photographers.length] : null
  const posing = state.players.filter(id => id !== photographer)
  const rolled = roll(room, `picture-${round}`)
  const dealt = drawFresh(rolled.room, 'picture-briefs', briefs.map(card => card.id), posing.length, rolled.rng)
  return {
    room: dealt.room,
    state: {
      ...state,
      phase: 'look',
      round,
      scene: cardOf(scenes, state.sceneIds[round]),
      photographer,
      briefs: Object.fromEntries(posing.map((id, index) => [id, cardOf(briefs, dealt.ids[index])])),
      judging: null,
      summary: null,
      deadlineAt: ctx.now + timed(ctx.config.picture.lookMs, room.extraTime, ctx.config),
    },
  }
}

/** Every brief goes to the room, in a random order. */
function openJudging(state: PictureState, room: Room, ctx: Ctx): Step {
  const rolled = roll(room, `picture-judge-${state.round}`)
  const order = rolled.rng.shuffle(Object.keys(state.briefs))
  const judging = startJudging(order.map(id => ({ playerId: id, text: state.briefs[id].text })), ctx.now, judgingTimes(room, ctx))
  if (!judging)
    return { state: closeRound(state, null, room, ctx), room: rolled.room }
  return { state: { ...state, phase: 'judge', judging, deadlineAt: judging.deadlineAt }, room: rolled.room }
}

/** A brief pulled off scores for its owner, and a little for whoever took the photo. */
export function scoreBriefs(state: Pick<PictureState, 'players' | 'photographer'>, judging: Judging | null, ctx: Pick<Ctx, 'config'>): Pick<PictureSummary, 'verdicts' | 'gained'> {
  const verdicts: PictureSummary['verdicts'] = {}
  judging?.items.forEach((item, index) => {
    const verdict = judging.verdicts[index]
    if (verdict)
      verdicts[item.playerId] = verdict
  })
  const pulled = Object.values(verdicts).filter(verdict => verdict.accepted).length
  const gained = Object.fromEntries(state.players.map((id) => {
    if (id === state.photographer)
      return [id, pulled * ctx.config.picture.photographerPoints]
    return [id, verdicts[id]?.accepted ? ctx.config.picture.briefPoints : 0]
  }))
  return { verdicts, gained }
}

function closeRound(state: PictureState, judging: Judging | null, room: Room, ctx: Ctx): PictureState {
  const { verdicts, gained } = scoreBriefs(state, judging, ctx)
  const scores = { ...state.scores }
  const pulledOff = { ...state.pulledOff }
  for (const id of state.players) {
    scores[id] = (scores[id] ?? 0) + (gained[id] ?? 0)
    if (verdicts[id]?.accepted)
      pulledOff[id] = (pulledOff[id] ?? 0) + 1
  }
  return {
    ...state,
    phase: 'summary',
    judging: null,
    scores,
    pulledOff,
    summary: { round: state.round, photographer: state.photographer, briefs: state.briefs, verdicts, gained },
    deadlineAt: ctx.now + timed(ctx.config.picture.summaryMs, room.extraTime, ctx.config),
  }
}

function afterSummary(state: PictureState, room: Room, ctx: Ctx): Step {
  if (state.round + 1 >= state.rounds)
    return { ...state, phase: 'results', deadlineAt: 0 }
  return openRound(state, state.round + 1, room, ctx)
}

/** Judging moved on. Once it is over, the round is scored from the judging as it last stood, every verdict in. */
function afterJudging(state: PictureState, judging: Judging | null, room: Room, ctx: Ctx): PictureState {
  if (judging === state.judging)
    return state
  if (judging)
    return { ...state, judging, deadlineAt: judging.deadlineAt }
  return closeRound(state, state.judging, room, ctx)
}

export function pictureVote(state: PictureState, playerId: PlayerId, message: { round: number, index: number, yes: boolean }): PictureState {
  if (state.phase !== 'judge' || !state.judging || message.round !== state.round)
    throw new RoomError('not-now')
  return { ...state, judging: judgeVote(state.judging, state.players, playerId, message) }
}

export function pictureTick(state: PictureState, room: Room, ctx: Ctx): Step {
  const due = ctx.now >= state.deadlineAt
  if (state.phase === 'intro' && due)
    return openRound(state, 0, room, ctx)
  if (state.phase === 'look' && due)
    return { ...state, phase: 'pose', deadlineAt: ctx.now + timed(ctx.config.picture.poseMs, room.extraTime, ctx.config) }
  if (state.phase === 'pose' && due)
    return { ...state, phase: 'hold', deadlineAt: ctx.now + timed(ctx.config.picture.holdMs, room.extraTime, ctx.config) }
  if (state.phase === 'hold' && due)
    return openJudging(state, room, ctx)
  if (state.phase === 'judge' && state.judging)
    return afterJudging(state, judgeTick(state.judging, activeOf(room, state.players), ctx.now, judgingTimes(room, ctx)), room, ctx)
  if (state.phase === 'summary' && due)
    return afterSummary(state, room, ctx)
  return state
}

/** The host skips the intro, the reading, a vote or the summary. Posing and the photo always get their time. */
export function pictureNext(state: PictureState, room: Room, ctx: Ctx): Step {
  if (state.phase === 'intro')
    return openRound(state, 0, room, ctx)
  if (state.phase === 'look')
    return { ...state, phase: 'pose', deadlineAt: ctx.now + timed(ctx.config.picture.poseMs, room.extraTime, ctx.config) }
  if (state.phase === 'judge' && state.judging)
    return afterJudging(state, judgeNext(state.judging, ctx.now, judgingTimes(room, ctx)), room, ctx)
  if (state.phase === 'summary')
    return afterSummary(state, room, ctx)
  throw new RoomError('not-now')
}

export function pictureRestartTimers(state: PictureState, room: Room, ctx: Ctx): PictureState {
  const { config, now } = ctx
  if (state.phase === 'judge' && state.judging) {
    const judging = judgeRestart(state.judging, now, judgingTimes(room, ctx))
    return { ...state, judging, deadlineAt: judging.deadlineAt }
  }
  // A pause mid-pose starts the posing again: the build-up is the point.
  const base = { intro: config.room.introMs, look: config.picture.lookMs, pose: config.picture.poseMs, hold: config.picture.holdMs, judge: config.picture.voteMs, summary: config.picture.summaryMs, results: 0 }[state.phase]
  return base === 0 ? state : { ...state, deadlineAt: now + timed(base, room.extraTime, config) }
}

/** Most points first, then most briefs pulled off. */
export function pictureRanking(state: PictureState): PictureRank[] {
  const rows = state.players.map(playerId => ({ playerId, score: state.scores[playerId] ?? 0, pulledOff: state.pulledOff[playerId] ?? 0 }))
  return rankBy(rows, row => [row.score, row.pulledOff])
}
