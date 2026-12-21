import type { BootState } from './games/boot/types'
import type { ClaimState } from './games/claim/types'
import type { LostState } from './games/lost/types'
import type { MinuteState } from './games/minute/types'
import type { NormalState } from './games/normal/types'
import type { PictureState } from './games/picture/types'
import type { RoastieState } from './games/roastie/types'
import type { SoundsState } from './games/sounds/types'
import type { TeaState } from './games/tea/types'
import type { WaitState } from './games/wait/types'

/** A random 128-bit id, minted by the server. */
export type PlayerId = string
/** Five consonants. */
export type RoomCode = string
/** For example "starter" or "football". */
export type PackId = string
/** For example "christmas" or "sky-orange". */
export type ThemeId = string

/** Every game, in the order the lobby lists them. A new game adds its kind here and its state to `GameState`. */
export const GAME_KINDS = ['quiz', 'roastie', 'wait', 'minute', 'sounds', 'normal', 'picture', 'claim', 'doodle', 'boot', 'tea', 'lost', 'penalties'] as const
export type GameKind = GameState['kind']

export type PlayerStatus = 'active' | 'away' | 'left' | 'kicked'

export interface Player {
  id: PlayerId
  /** 1 to 12 characters, filtered. */
  name: string
  /** The counter's icon: an index into the theme's icons. Unique among the seated players. */
  counter: number
  /** The counter's colour: an index into the theme's swatches. Players may share one. */
  color: number
  status: PlayerStatus
  /** When they ticked "18 or over" and the room rules. */
  agreedAt: number
  joinedAt: number
  lastSeenAt: number
  /** When this run of being connected began. Host promotion goes to whoever has been connected longest. */
  connectedAt: number | null
  awaySince: number | null
  /** Players this player has blocked. */
  blocked: PlayerId[]
  /** Hash of a random device id, for kicks and bans. */
  deviceHash: string
}

/** One line the room shows everyone, such as "Sam unlocked the Football pack for the room". */
export interface Notice {
  id: number
  kind: 'unlock' | 'host' | 'kick'
  playerId: PlayerId
  packId?: PackId
  /** How many packs an unlock opened. More than one is a pass. */
  packs?: number
  at: number
}

export interface Room {
  code: RoomCode
  /** 128 bits, carried in the share link. */
  joinToken: string
  hostId: PlayerId | null
  status: 'lobby' | 'playing' | 'paused' | 'ended'
  /** Who paused it: the host, or the room itself when fewer than two players were active. */
  pausedBy: 'host' | 'auto' | null
  themeId: ThemeId
  /** The host's "Extra time" switch: every timer runs 1.5 times as long. */
  extraTime: boolean
  /** At most twelve who hold a seat. */
  players: Player[]
  /** Pack to the buyer who unlocked it for this room. */
  unlocks: Record<PackId, PlayerId>
  game: GameState | null
  /** No question repeats within a room. */
  playedQuestionIds: string[]
  /** Per deck (menus, cards): what the room has been dealt, so nothing repeats until the deck runs out. */
  used: Record<string, string[]>
  /** `name:<playerId>` or `chain:<chainId>` to the players who reported it. */
  reports: Record<string, PlayerId[]>
  /** Devices the host removed. They cannot rejoin this room. */
  kickedDevices: string[]
  notice: Notice | null
  /** Every roll in the room comes from this seed and a counter, so a room can be replayed. */
  seed: string
  rolls: number
  /** How many games this room has started (chain ids and seeds use it). */
  gamesStarted: number
  /** Room points: what each player has earned over the games played here. */
  scores: Record<PlayerId, number>
  /** Points the last finished game gave each player. */
  lastGain: Record<PlayerId, number>
  /** How many games have finished. */
  gamesPlayed: number
  createdAt: number
  lastActiveAt: number
}

export type GameState = QuizState | DoodleState | PenaltiesState | RoastieState | WaitState | MinuteState | SoundsState | NormalState | PictureState | ClaimState | BootState | TeaState | LostState

// ---------------------------------------------------------------------------------------------------------------
// Quick Quiz
// ---------------------------------------------------------------------------------------------------------------

export interface QuizQuestion {
  id: string
  text: string
  options: string[]
}

export interface QuizReveal {
  answer: number
  /** Points each player gained on this question. */
  gained: Record<PlayerId, number>
  noAnswer: { playerId: PlayerId, reason: 'time' | 'away' }[]
}

export interface QuizState {
  kind: 'quiz'
  /** Manual: the host moves on from each reveal. Quick: it moves on by itself. */
  pace: 'manual' | 'quick'
  packId: PackId
  /** Who was seated when the game began. Anyone who joins later waits for the lobby. */
  players: PlayerId[]
  questionIds: string[]
  index: number
  phase: 'intro' | 'question' | 'reveal' | 'results'
  /** The question on screen. Its answer is not here until the reveal. */
  question: QuizQuestion | null
  /** Server time when the question appears. */
  revealAt: number
  deadlineAt: number
  answers: Record<PlayerId, { choice: number, elapsedMs: number }>
  reveal: QuizReveal | null
  scores: Record<PlayerId, number>
  correct: Record<PlayerId, number>
  /** Total answer time, for tie-breaks. A question with no answer counts as the full time. */
  timeMs: Record<PlayerId, number>
}

// ---------------------------------------------------------------------------------------------------------------
// Doodle Relay
// ---------------------------------------------------------------------------------------------------------------

export interface Stroke {
  /** Index into the pens. */
  color: number
  /** Index into the pen widths (small, medium, large). */
  width: number
  /** x0, y0, then dx, dy pairs, on the drawing grid. */
  points: number[]
}

export interface ChainLayer {
  playerId: PlayerId
  strokes: Stroke[]
}

export interface Chain {
  id: string
  prompt: string
  starterId: PlayerId
  layers: ChainLayer[]
}

export interface DoodleState {
  kind: 'doodle'
  players: PlayerId[]
  phase: 'intro' | 'prompt' | 'draw' | 'reveal' | 'vote' | 'results'
  turn: number
  turns: number
  /** Fixed at game start. */
  order: PlayerId[]
  chains: Chain[]
  /** Who has sent this turn's strokes. */
  submitted: PlayerId[]
  deadlineAt: number
  revealIndex: number
  /** 0, 1, 2. */
  awardIndex: number
  /** The three award names; the last comes from the theme. */
  awards: string[]
  /** Per award: voter to chain id. A vote can be changed until the voter taps Done. */
  votes: Record<PlayerId, string>[]
  /** Who has tapped Done on the award being voted on. */
  voteDone: PlayerId[]
  /** Per award, once its vote has closed: the winning chain ids (a tie shares it). */
  winners: string[][]
}

// ---------------------------------------------------------------------------------------------------------------
// Penalties
// ---------------------------------------------------------------------------------------------------------------

/** Row by row: top-left, top-middle, top-right, low-left, low-middle, low-right. */
export type Zone = number

export interface KickResult {
  kick: number
  shooter: PlayerId
  aim: Zone
  dive: Zone
  goal: boolean
}

export interface PenaltyMatch {
  a: PlayerId
  b: PlayerId
  goals: [number, number]
  saves: [number, number]
  choices: Partial<Record<PlayerId, Zone>>
  last: KickResult | null
  /** Decided (or drawn after sudden death). It takes no more kicks. */
  done: boolean
}

export interface PenaltiesState {
  kind: 'penalties'
  players: PlayerId[]
  phase: 'intro' | 'aim' | 'resolve' | 'results'
  /** Every match kicks on the same clock. `a` shoots on even kicks. */
  kick: number
  matches: PenaltyMatch[]
  /** With an odd number, one player watches. */
  bye: PlayerId | null
  deadlineAt: number
}
