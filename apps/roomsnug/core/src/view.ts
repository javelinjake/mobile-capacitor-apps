import type { GameConfig } from './config'
import type { BootView } from './games/boot/types'
import type { ClaimView } from './games/claim/types'
import type { LostView } from './games/lost/types'
import type { MinuteView } from './games/minute/types'
import type { NormalView } from './games/normal/types'
import type { PictureView } from './games/picture/types'
import type { RoastieView } from './games/roastie/types'
import type { SoundsView } from './games/sounds/types'
import type { TeaView } from './games/tea/types'
import type { WaitView } from './games/wait/types'
import type { PenaltyRank } from './penalties'
import type { QuizRank } from './quiz'
import type { ChainLayer, DoodleState, KickResult, Notice, PackId, PenaltiesState, PlayerId, QuizQuestion, QuizState, Room, ThemeId, Zone } from './types'
import { moduleOf } from './games/registry'
import { reportedBy } from './games/reports'
import { findPlayer, isSeated } from './players'

/**
 * What one phone is sent: the room with everything that viewer must not see yet taken out. The correct answer
 * during a question, other players' choices before a reveal, strokes on chains that are not theirs to draw on, and
 * anything from a player they have blocked or content that has been reported.
 */

export const HIDDEN_NAME = 'Hidden player'

export interface PlayerView {
  id: PlayerId
  name: string
  counter: number
  color: number
  status: 'active' | 'away'
  /** Their name is hidden from this viewer: blocked by them, or reported. */
  hidden: boolean
  /** Seated, but they arrived after the game began. They play from the next lobby. */
  waiting: boolean
}

export interface QuizView {
  kind: 'quiz'
  manual: boolean
  phase: QuizState['phase']
  packId: PackId
  players: PlayerId[]
  index: number
  total: number
  question: QuizQuestion | null
  revealAt: number
  deadlineAt: number
  /** Who has answered. Not what they answered. */
  answered: PlayerId[]
  yourChoice: number | null
  reveal: null | {
    answer: number
    picks: Record<PlayerId, number>
    gained: Record<PlayerId, number>
    noAnswer: { playerId: PlayerId, reason: 'time' | 'away' }[]
    yourElapsedMs: number | null
  }
  ranking: QuizRank[]
}

export interface ChainView {
  id: string
  prompt: string
  starterId: PlayerId
  layers: ChainLayer[]
  /** Reported: the drawing is not shown to this viewer. */
  hidden: boolean
}

export interface DoodleView {
  kind: 'doodle'
  phase: DoodleState['phase']
  players: PlayerId[]
  turn: number
  turns: number
  deadlineAt: number
  /** Who has sent this turn's strokes. */
  submitted: PlayerId[]
  /** The chain this viewer adds to this turn, with the drawing so far. */
  yourChain: ChainView | null
  /** The finished chains this viewer may see: up to the one on show in the reveal, then all of them. */
  chains: ChainView[]
  revealIndex: number
  awardIndex: number
  awards: string[]
  yourVote: string | null
  /** Who has tapped Done on this award. */
  done: PlayerId[]
  voted: PlayerId[]
  winners: string[][]
}

export interface MatchView {
  a: PlayerId
  b: PlayerId
  goals: [number, number]
  saves: [number, number]
  done: boolean
  /** Who has chosen this kick. Not what they chose. */
  chosen: PlayerId[]
  last: KickResult | null
}

export interface PenaltiesView {
  kind: 'penalties'
  /** Past `kicksEach` kicks each: the columns only (high or low no longer matters), and a shorter clock. */
  suddenDeath: boolean
  phase: PenaltiesState['phase']
  players: PlayerId[]
  kick: number
  deadlineAt: number
  bye: PlayerId | null
  matches: MatchView[]
  yourChoice: Zone | null
  ranking: PenaltyRank[]
}

export type GameView = QuizView | DoodleView | PenaltiesView | RoastieView | WaitView | MinuteView | SoundsView | NormalView | PictureView | ClaimView | BootView | TeaView | LostView

export interface RoomView {
  code: string
  joinToken: string
  status: Room['status']
  pausedBy: Room['pausedBy']
  themeId: ThemeId
  extraTime: boolean
  hostId: PlayerId | null
  /** Null for the big screen, which watches and takes no seat. */
  you: PlayerId | null
  players: PlayerView[]
  /** The players this viewer has blocked. */
  blocked: PlayerId[]
  unlocks: Record<PackId, PlayerId>
  notice: Notice | null
  /** Room points for each player, and what the last game gave. */
  scores: Record<PlayerId, number>
  lastGain: Record<PlayerId, number>
  gamesPlayed: number
  game: GameView | null
}

/** The room as `viewerId` may see it. Pass null for the big screen: a player who has made no choices. */
export function viewFor(room: Room, viewerId: PlayerId | null, config: GameConfig): RoomView {
  const viewer = viewerId ? findPlayer(room, viewerId) : undefined
  const blocked = new Set(viewer?.blocked ?? [])
  const inGame = new Set(room.game?.players ?? [])
  const game = room.game
  return {
    code: room.code,
    joinToken: room.joinToken,
    status: room.status,
    pausedBy: room.pausedBy,
    themeId: room.themeId,
    extraTime: room.extraTime,
    hostId: room.hostId,
    you: viewer ? viewer.id : null,
    players: room.players.filter(isSeated).map((player) => {
      const hidden = player.id !== viewerId && (blocked.has(player.id) || reportedBy(room, `name:${player.id}`, viewerId, config))
      return {
        id: player.id,
        name: hidden ? HIDDEN_NAME : player.name,
        counter: player.counter,
        color: player.color,
        status: player.status === 'active' ? 'active' : 'away',
        hidden,
        waiting: game !== null && !inGame.has(player.id),
      }
    }),
    blocked: [...blocked],
    unlocks: room.unlocks,
    notice: room.notice,
    scores: room.scores,
    lastGain: room.lastGain,
    gamesPlayed: room.gamesPlayed,
    game: game ? moduleOf(game.kind).view(game, { room, viewerId, blocked, config }) : null,
  }
}
