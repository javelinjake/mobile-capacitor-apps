import type { Ctx } from '../context'
import type { GameMessage } from '../protocol'
import type { GameKind, GameState, PlayerId, Room } from '../types'
import type { GameView } from '../view'
import type { GameModule } from './module'
import { GAME_KINDS } from '../types'
import { bootModule } from './boot/module'
import { claimModule } from './claim/module'
import { doodleModule } from './doodle'
import { lostModule } from './lost/module'
import { minuteModule } from './minute/module'
import { applyStep } from './module'
import { normalModule } from './normal/module'
import { penaltiesModule } from './penalties'
import { pictureModule } from './picture/module'
import { quizModule } from './quiz'
import { roastieModule } from './roastie/module'
import { soundsModule } from './sounds/module'
import { teaModule } from './tea/module'
import { waitModule } from './wait/module'

/**
 * Every game, by kind. The one place that knows which games exist: the room rules call the functions below and never
 * look inside a game. A new game is a module here, its state in the `GameState` union and its view in `GameView`.
 */
const GAME_MODULES: { [K in GameKind]: GameModule<Extract<GameState, { kind: K }>, Extract<GameView, { kind: K }>> } = {
  quiz: quizModule,
  doodle: doodleModule,
  penalties: penaltiesModule,
  roastie: roastieModule,
  wait: waitModule,
  minute: minuteModule,
  sounds: soundsModule,
  normal: normalModule,
  picture: pictureModule,
  claim: claimModule,
  boot: bootModule,
  tea: teaModule,
  lost: lostModule,
}

/** The module for a kind, typed for any game. */
export function moduleOf(kind: GameKind): GameModule<GameState, GameView> {
  return GAME_MODULES[kind] as unknown as GameModule<GameState, GameView>
}

export const isGameKind = (kind: unknown): kind is GameKind => typeof kind === 'string' && (GAME_KINDS as readonly string[]).includes(kind)

export function gameTick(room: Room, ctx: Ctx): Room {
  const game = room.game
  return game ? applyStep(room, moduleOf(game.kind).tick(game, room, ctx)) : room
}

export function gameNext(room: Room & { game: GameState }, ctx: Ctx): Room {
  return applyStep(room, moduleOf(room.game.kind).next(room.game, room, ctx))
}

export function gameRestartTimers(game: GameState, room: Room, ctx: Ctx): GameState {
  return moduleOf(game.kind).restartTimers(game, room, ctx)
}

/** A player's move. A move for a game that is not the one running is refused by that game. */
export function gameAction(room: Room & { game: GameState }, playerId: PlayerId, message: GameMessage, ctx: Ctx): Room {
  return applyStep(room, moduleOf(room.game.kind).act(room.game, room, playerId, message, ctx))
}

export function gameWakeAt(game: GameState, ctx: Ctx): number {
  const module = moduleOf(game.kind)
  return module.wakeAt ? module.wakeAt(game, ctx) : game.deadlineAt
}

/**
 * A room saved by an older build gets what newer builds added, so an update during a game does not break it. A game
 * this build does not know (saved by a newer one) cannot go on: the room goes back to the lobby.
 */
export function upgradeRoom(saved: Room): Room {
  const room = saved as Room & Partial<Pick<Room, 'scores' | 'lastGain' | 'gamesPlayed' | 'used'>>
  const upgraded: Room = {
    ...room,
    scores: room.scores ?? {},
    lastGain: room.lastGain ?? {},
    gamesPlayed: room.gamesPlayed ?? 0,
    used: room.used ?? {},
    players: room.players.map(player => ({ ...player, color: player.color ?? 0 })),
  }
  const game = upgraded.game
  if (!game)
    return upgraded
  if (!isGameKind(game.kind))
    return { ...upgraded, status: upgraded.status === 'ended' ? 'ended' : 'lobby', pausedBy: null, game: null }
  const module = moduleOf(game.kind)
  return module.upgrade ? { ...upgraded, game: module.upgrade(game) } : upgraded
}
