import type { ClientMessage, GameConfig, Room, RoomView } from '@ld/roomsnug-core'
import type { Rng } from '@ld/utils/random/rng'
import type { BotMove } from './brains/types'
import { GAMES_IN_ORDER, minPlayersOf } from '@/config/games'
import { brainOf } from './brains'

/**
 * The pretend players of the practice room. Each looks at the room exactly as a phone would see it and answers after a
 * human-looking pause. They exist so one person can try every screen, and so the tests have a full room. How each
 * game's pretend players play is in `brains/`.
 */
export const BOT_NAMES = ['Sam', 'Priya', 'Olu', 'Nan', 'Tomasz']

/** How the pretend players behave outside a game. Times are in milliseconds. */
export const BOT_CONFIG = {
  joinAfterMs: 500,
  joinEveryMs: 350,
  pingEveryMs: 4000,
  /** A pretend host: how long they wait in the lobby and on the results before moving on. */
  host: { startMs: 6000, nextMs: 9000 },
}

export interface Bot {
  name: string
  connectionId: string
  playerId: string | null
  view: RoomView | null
  /** The decision being waited on, and when to act on it. */
  pending: { key: string, at: number } | null
  /** Decisions already made. */
  done: Set<string>
  nextPingAt: number
  gamesHosted: number
}

/** What the practice room tells its pretend players besides their own view. */
export interface BotWorld {
  truth: Room
  answerOf: (questionId: string) => number | null
  /** The pretend players' seats. A person may take a pretend player's name, so a name says nothing. */
  isBot: (playerId: string) => boolean
}

export function createBot(name: string, connectionId: string): Bot {
  return { name, connectionId, playerId: null, view: null, pending: null, done: new Set(), nextPingAt: 0, gamesHosted: 0 }
}

/** What this bot would do about the room as it stands. Null when there is nothing. */
function decide(bot: Bot, now: number, rng: Rng, config: GameConfig, world: BotWorld, isHost: boolean): BotMove | null {
  const view = bot.view
  const me = bot.playerId
  if (!view || !me || view.status === 'paused' || view.status === 'ended')
    return null
  const game = view.game
  if (!game) {
    const humans = view.players.some(player => !world.isBot(player.id) && player.status === 'active')
    if (!isHost || !humans)
      return null
    // A pretend host takes the games in turn, each one the room is big enough for.
    const here = view.players.filter(player => player.status === 'active').length
    const fits = GAMES_IN_ORDER.filter(kind => minPlayersOf(kind) <= here)
    const kind = fits[bot.gamesHosted % fits.length]
    return kind ? { key: `start:${bot.gamesHosted}`, waitMs: [BOT_CONFIG.host.startMs, BOT_CONFIG.host.startMs], message: () => ({ t: 'host.start', game: kind }) } : null
  }
  if (game.phase === 'results') {
    return isHost
      ? { key: `next:${bot.gamesHosted}`, waitMs: [BOT_CONFIG.host.nextMs, BOT_CONFIG.host.nextMs], message: () => ({ t: 'host.next' }) }
      : null
  }
  if (game.phase === 'intro')
    return null
  return brainOf(game.kind)({ game, view, me, isHost, playing: game.players.includes(me), rng, config, now, truth: world.truth, answerOf: world.answerOf })
}

/** Called often. Returns the messages this bot sends now. */
export function botStep(bot: Bot, now: number, rng: Rng, config: GameConfig, world: BotWorld): ClientMessage[] {
  const out: ClientMessage[] = []
  if (!bot.playerId)
    return out
  if (now >= bot.nextPingAt) {
    bot.nextPingAt = now + BOT_CONFIG.pingEveryMs
    out.push({ t: 'ping', t0: now })
  }
  const isHost = bot.view?.hostId === bot.playerId
  const choice = decide(bot, now, rng, config, world, isHost)
  if (!choice || bot.done.has(choice.key)) {
    bot.pending = null
    return out
  }
  if (bot.pending?.key !== choice.key) {
    bot.pending = { key: choice.key, at: now + rng.int(choice.waitMs[0], choice.waitMs[1]) }
    return out
  }
  if (now >= bot.pending.at) {
    bot.done.add(choice.key)
    bot.pending = null
    const message = choice.message()
    if (message.t === 'host.start')
      bot.gamesHosted++
    out.push(message)
  }
  return out
}
