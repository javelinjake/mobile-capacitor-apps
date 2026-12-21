import type { PlayerId } from '../../types'
import { RoomError } from '../../context'

/**
 * The room judges each claim in turn: a secret mission someone says they pulled off, or a brief in a photo. Everyone
 * but its owner votes yes or no. A tie, or nobody voting, goes the owner's way: it is a party game.
 */

export interface ClaimItem {
  playerId: PlayerId
  /** The mission or brief, shown to the room now. */
  text: string
}

export interface Verdict {
  yes: PlayerId[]
  no: PlayerId[]
  accepted: boolean
}

export interface Judging {
  items: ClaimItem[]
  index: number
  /** Vote: the current claim is open. Verdict: its result is on screen for a moment. */
  stage: 'vote' | 'verdict'
  /** Votes on the current claim. Secret until its verdict: only who has voted is shown. */
  votes: Record<PlayerId, boolean>
  /** One for each claim judged so far, in order. */
  verdicts: Verdict[]
  deadlineAt: number
}

/** The times for judging, already lengthened for Extra time. */
export interface JudgingTimes {
  voteMs: number
  /** Once everyone still here has voted, the vote closes this soon. */
  settleMs: number
  verdictMs: number
}

export interface JudgingView {
  index: number
  count: number
  item: ClaimItem
  stage: Judging['stage']
  /** Who has voted on this claim, not how. */
  voted: PlayerId[]
  yourVote: boolean | null
  /** This claim's result, once the vote has closed. */
  verdict: Verdict | null
  deadlineAt: number
}

export const votersFor = (players: readonly PlayerId[], item: ClaimItem): PlayerId[] => players.filter(id => id !== item.playerId)

export function verdictOf(votes: Record<PlayerId, boolean>): Verdict {
  const yes = Object.keys(votes).filter(id => votes[id])
  const no = Object.keys(votes).filter(id => !votes[id])
  return { yes, no, accepted: yes.length >= no.length }
}

/** Null when there is nothing to judge. */
export function startJudging(items: ClaimItem[], now: number, times: JudgingTimes): Judging | null {
  if (items.length === 0)
    return null
  return { items, index: 0, stage: 'vote', votes: {}, verdicts: [], deadlineAt: now + times.voteMs }
}

/** A vote, or a change of mind, on the claim that is open. */
export function judgeVote(judging: Judging, players: readonly PlayerId[], playerId: PlayerId, message: { index: number, yes: boolean }): Judging {
  if (judging.stage !== 'vote' || message.index !== judging.index)
    throw new RoomError('not-now')
  if (!votersFor(players, judging.items[judging.index]).includes(playerId))
    throw new RoomError('bad-message')
  if (judging.votes[playerId] === message.yes)
    return judging
  return { ...judging, votes: { ...judging.votes, [playerId]: message.yes } }
}

function closeVote(judging: Judging, now: number, times: JudgingTimes): Judging {
  return { ...judging, stage: 'verdict', verdicts: [...judging.verdicts, verdictOf(judging.votes)], deadlineAt: now + times.verdictMs }
}

/** The next claim, or null when every claim has been judged. */
function nextClaim(judging: Judging, now: number, times: JudgingTimes): Judging | null {
  if (judging.index + 1 >= judging.items.length)
    return null
  return { ...judging, index: judging.index + 1, stage: 'vote', votes: {}, deadlineAt: now + times.voteMs }
}

/**
 * Time passed. `active` is who is still here: once they have all voted the vote closes shortly. Null when judging is
 * over.
 */
export function judgeTick(judging: Judging, active: readonly PlayerId[], now: number, times: JudgingTimes): Judging | null {
  if (judging.stage === 'vote') {
    const voters = votersFor(active, judging.items[judging.index])
    const sooner = now + times.settleMs
    // The same judging back when nothing moved, so a tick that changes nothing is not sent or saved.
    const settled = voters.every(id => judging.votes[id] !== undefined) && sooner < judging.deadlineAt
      ? { ...judging, deadlineAt: sooner }
      : judging
    return now >= settled.deadlineAt ? closeVote(settled, now, times) : settled
  }
  return now >= judging.deadlineAt ? nextClaim(judging, now, times) : judging
}

/** The host moves it on: closes the vote now, or goes to the next claim. Null when judging is over. */
export function judgeNext(judging: Judging, now: number, times: JudgingTimes): Judging | null {
  return judging.stage === 'vote' ? closeVote(judging, now, times) : nextClaim(judging, now, times)
}

export function judgeRestart(judging: Judging, now: number, times: JudgingTimes): Judging {
  return { ...judging, deadlineAt: now + (judging.stage === 'vote' ? times.voteMs : times.verdictMs) }
}

export function judgingView(judging: Judging, viewerId: PlayerId | null): JudgingView {
  return {
    index: judging.index,
    count: judging.items.length,
    item: judging.items[judging.index],
    stage: judging.stage,
    voted: Object.keys(judging.votes),
    yourVote: viewerId ? judging.votes[viewerId] ?? null : null,
    verdict: judging.stage === 'verdict' ? judging.verdicts[judging.index] ?? null : null,
    deadlineAt: judging.deadlineAt,
  }
}
