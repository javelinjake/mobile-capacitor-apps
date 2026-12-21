import type { GameConfig } from '../config'
import type { Ctx } from '../context'
import type { GameMessage } from '../protocol'
import type { GameState, PlayerId, Room } from '../types'
import type { GameView } from '../view'

/**
 * What every game is to the room. The room rules (`room.ts`), the views (`view.ts`), the room points
 * (`leaderboard.ts`) and the snapshot upgrade reach a game only through this, so adding a game is a new module in the
 * registry and nothing else in the room changes.
 */

/** A step that may also change the room (a game that rolls dice advances `room.rolls`). */
export type Step<S> = S | { state: S, room: Room }

export type StartMessage = Extract<GameMessage, { t: 'host.start' }>

/** Where each player came in the game that just finished, for the room points. Players level on a place share it. */
export interface Place {
  playerId: PlayerId
  rank: number
}

export interface ViewArgs {
  room: Room
  /** Null for the big screen and anyone else watching. */
  viewerId: PlayerId | null
  /** Players this viewer has blocked: their names and drawings are left out, for the viewer only. */
  blocked: ReadonlySet<PlayerId>
  config: GameConfig
}

/** A drawing a player can report: the key its reports are kept under, and what is sent to the moderators. */
export interface Reportable {
  key: string
  snapshot: unknown
}

export interface GameModule<S extends GameState, V extends GameView> {
  kind: S['kind']
  minPlayers: (config: GameConfig) => number
  /** The room with this game begun. Called with the room already counted (`gamesStarted`) and `extraTime` applied. */
  start: (room: Room, players: PlayerId[], message: StartMessage, ctx: Ctx) => Room
  /** A player's move. Throw `RoomError('not-now')` for a message this game does not take. */
  act: (state: S, room: Room, playerId: PlayerId, message: GameMessage, ctx: Ctx) => Step<S>
  /** Time passed: move on from any phase whose deadline is due, or that everyone has finished. */
  tick: (state: S, room: Room, ctx: Ctx) => Step<S>
  /** The host's Next: skip the intro or a reveal. */
  next: (state: S, room: Room, ctx: Ctx) => Step<S>
  /** After a pause: the phase on screen gets its time again. */
  restartTimers: (state: S, room: Room, ctx: Ctx) => S
  /**
   * When this game next changes by itself. Defaults to `deadlineAt`. A game with quiet messages also wakes on its
   * beat, so what they changed reaches every phone.
   */
  wakeAt?: (state: S, ctx: Ctx) => number
  /**
   * Messages that change the game without anyone needing to see it at once, such as a running score sent every few
   * seconds. The room keeps the change and sends it to every phone on the next wake-up instead of straight away.
   */
  quiet?: (message: GameMessage) => boolean
  view: (state: S, args: ViewArgs) => V
  places: (state: S, room: Room, config: GameConfig) => Place[]
  /** A drawing in this game, by the id a report names. Null when there is none. */
  reportable?: (state: S, room: Room, id: string) => Reportable | null
  /** A game saved by an older build, with what newer builds added filled in. */
  upgrade?: (saved: S) => S
}

/**
 * Applies a step to the room. A step that changed nothing gives back the same room, so the room server neither sends
 * nor saves it: a game returns its own state, untouched, when nothing has moved.
 */
export function applyStep<S extends GameState>(room: Room, step: Step<S>): Room {
  if ('kind' in step)
    return step === room.game ? room : { ...room, game: step }
  return step.state === room.game && step.room === room ? room : { ...step.room, game: step.state }
}
