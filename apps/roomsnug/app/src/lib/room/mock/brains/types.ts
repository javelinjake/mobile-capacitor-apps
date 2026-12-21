import type { ClientMessage, GameConfig, GameView, Room, RoomView } from '@ld/roomsnug-core'
import type { Rng } from '@ld/utils/random/rng'

/** A decision a pretend player has made: a key naming it (each is made once), how long to "think", and the message. */
export interface BotMove {
  key: string
  waitMs: readonly [number, number]
  message: () => ClientMessage
}

/** What a pretend player knows when it decides. */
export interface BotSeat<V extends GameView> {
  game: V
  /** The room as this bot's phone sees it. */
  view: RoomView
  me: string
  isHost: boolean
  /** In this game, not waiting for the next one. */
  playing: boolean
  rng: Rng
  config: GameConfig
  /** The room's clock, for the games played against it. */
  now: number
  /**
   * The room as the server holds it, secrets and all. Pretend players cannot talk, so in the games played out loud
   * they peek here to act sensibly some of the time. Never shown to the person playing.
   */
  truth: Room
  /** The right answer to a quiz question, from the content. */
  answerOf: (questionId: string) => number | null
}

/** How one game's pretend players behave. Null when there is nothing for this bot to do right now. */
export type BotBrain<V extends GameView> = (seat: BotSeat<V>) => BotMove | null

/** A random wait from a [min, max] range of milliseconds, as config. */
export type Range = readonly [number, number]
