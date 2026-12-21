import type { Ctx } from './context'
import type { GameMessage } from './protocol'
import type { GameKind, GameState, PackId, Player, PlayerId, Room, ThemeId } from './types'
import { hasBlockedWord } from '@ld/utils/string/word-filter'
import { RoomError } from './context'
import { gameAction, gameNext, gameRestartTimers, gameTick, gameWakeAt, moduleOf } from './games/registry'
import { awardRoomPoints } from './leaderboard'
import { activeOf, activePlayers, findPlayer, isSeated, seatedPlayers, updatePlayer } from './players'

/** What happened to a room, from outside it. The room server turns sockets, messages and alarms into these. */
export type RoomEvent
  = | { t: 'join', playerId: PlayerId, name: string, counter: number, color: number, agreed: boolean, deviceHash: string }
    /** A socket came back with a valid reconnect token. */
    | { t: 'rejoin', playerId: PlayerId }
    /** A ping arrived: the player is still there. (Any message the room takes says so too.) */
    | { t: 'seen', playerId: PlayerId }
    /** The socket closed. */
    | { t: 'gone', playerId: PlayerId }
    /** Time passed. Deadlines, away players and the room's own end are worked out from the clock. */
    | { t: 'tick' }
    /** The server checked what this buyer owns: these packs are theirs. */
    | { t: 'unlock', playerId: PlayerId, packIds: PackId[] }
    | { t: 'message', playerId: PlayerId, message: GameMessage }

/** Things for the room server to do besides sending the new state. */
export type Effect
  = | { t: 'kicked', playerId: PlayerId }
    | { t: 'report', kind: 'name' | 'drawing', reporterHash: string, targetHash: string, snapshot: unknown }
    | { t: 'event', name: 'player_joined' | 'game_started' | 'game_finished' | 'report_sent', props: Record<string, string | number | boolean> }

export interface Reduced {
  room: Room
  effects: Effect[]
}

export function createRoom(input: { code: string, joinToken: string, themeId: ThemeId, seed: string, now: number }): Room {
  return {
    code: input.code,
    joinToken: input.joinToken,
    hostId: null,
    status: 'lobby',
    pausedBy: null,
    themeId: input.themeId,
    extraTime: false,
    players: [],
    unlocks: {},
    game: null,
    playedQuestionIds: [],
    used: {},
    reports: {},
    kickedDevices: [],
    notice: null,
    seed: input.seed,
    rolls: 0,
    gamesStarted: 0,
    scores: {},
    lastGain: {},
    gamesPlayed: 0,
    createdAt: input.now,
    lastActiveAt: input.now,
  }
}

/** A name as kept: trimmed, with runs of spaces closed up. Null when it cannot be used. */
export function cleanName(input: string, ctx: Ctx): string | null {
  const name = input.normalize('NFC').trim().replace(/\s+/g, ' ')
  if (name.length < 1 || [...name].length > ctx.config.room.nameMaxLength)
    return null
  if (!/^[\p{L}\p{N} ]+$/u.test(name) || hasBlockedWord(name))
    return null
  return name
}

export const minPlayersFor = (kind: GameKind, ctx: Ctx) => moduleOf(kind).minPlayers(ctx.config)

function notice(room: Room, kind: NonNullable<Room['notice']>['kind'], playerId: PlayerId, now: number, packId?: PackId, packs?: number): Room {
  return { ...room, notice: { id: (room.notice?.id ?? 0) + 1, kind, playerId, at: now, ...(packId ? { packId, packs: packs ?? 1 } : {}) } }
}

function join(room: Room, event: Extract<RoomEvent, { t: 'join' }>, ctx: Ctx): Reduced {
  if (room.kickedDevices.includes(event.deviceHash))
    throw new RoomError('kicked')
  if (!event.agreed)
    throw new RoomError('must-agree')
  const name = cleanName(event.name, ctx)
  if (!name)
    throw new RoomError('bad-name')
  const seated = seatedPlayers(room)
  if (seated.length >= ctx.config.room.maxPlayers)
    throw new RoomError('room-full')
  if (!Number.isInteger(event.counter) || event.counter < 0 || event.counter >= ctx.config.room.icons)
    throw new RoomError('bad-message')
  if (!Number.isInteger(event.color) || event.color < 0 || event.color >= ctx.config.room.colors)
    throw new RoomError('bad-message')
  if (seated.some(player => player.counter === event.counter))
    throw new RoomError('counter-taken')
  const player: Player = {
    id: event.playerId,
    name,
    counter: event.counter,
    color: event.color,
    status: 'active',
    agreedAt: ctx.now,
    joinedAt: ctx.now,
    lastSeenAt: ctx.now,
    connectedAt: ctx.now,
    awaySince: null,
    blocked: [],
    deviceHash: event.deviceHash,
  }
  return {
    room: { ...room, players: [...room.players.filter(other => other.id !== player.id), player] },
    effects: [{ t: 'event', name: 'player_joined', props: { players: seated.length + 1 } }],
  }
}

function rejoin(room: Room, playerId: PlayerId, ctx: Ctx): Room {
  const player = findPlayer(room, playerId)
  if (!player)
    throw new RoomError('not-in-room')
  if (player.status === 'kicked')
    throw new RoomError('kicked')
  if (player.status === 'left') {
    const seated = seatedPlayers(room)
    if (seated.length >= ctx.config.room.maxPlayers)
      throw new RoomError('room-full')
    if (seated.some(other => other.counter === player.counter))
      throw new RoomError('counter-taken')
  }
  return updatePlayer(room, playerId, {
    status: 'active',
    lastSeenAt: ctx.now,
    connectedAt: player.status === 'active' && player.connectedAt !== null ? player.connectedAt : ctx.now,
    awaySince: null,
  })
}

function markAway(room: Room, playerId: PlayerId, now: number): Room {
  return findPlayer(room, playerId)?.status === 'active' ? updatePlayer(room, playerId, { status: 'away', awaySince: now, connectedAt: null }) : room
}

/** A game is running and its clock is too: the only time a silent player is counted as away. */
const inPlay = (room: Room): room is Room & { game: GameState } => room.status === 'playing' && room.game !== null && room.game.phase !== 'results'

/** A ping: still here. A player who had only gone quiet (a locked phone, a tunnel) is back without a new hello. */
function seen(room: Room, playerId: PlayerId, now: number): Room {
  const player = findPlayer(room, playerId)
  // Silence only counts during play, so outside it there is nothing to write down (and nothing for the server to save).
  if (player?.status === 'active')
    return inPlay(room) ? updatePlayer(room, playerId, { lastSeenAt: now }) : room
  if (player?.status === 'away')
    return updatePlayer(room, playerId, { status: 'active', lastSeenAt: now, connectedAt: now, awaySince: null })
  return room
}

/**
 * Pings only count while a game is running (in the lobby a closed socket is enough, and the server can sleep), so
 * the silence check starts from now whenever play starts or resumes.
 */
function freshlySeen(room: Room, now: number): Room {
  return { ...room, players: room.players.map(player => (player.status === 'active' ? { ...player, lastSeenAt: now } : player)) }
}

function requireHost(room: Room, playerId: PlayerId) {
  if (room.hostId !== playerId)
    throw new RoomError('not-host')
}

const toLobby = (room: Room): Room => ({ ...room, status: 'lobby', pausedBy: null, game: null })

function startGame(room: Room, message: Extract<GameMessage, { t: 'host.start' }>, ctx: Ctx): Reduced {
  const fromResults = room.status === 'playing' && room.game?.phase === 'results'
  if (room.status !== 'lobby' && !fromResults)
    throw new RoomError('not-now')
  const players = activePlayers(room).map(player => player.id)
  if (players.length < minPlayersFor(message.game, ctx))
    throw new RoomError('need-players')
  const base = freshlySeen({ ...room, gamesStarted: room.gamesStarted + 1, extraTime: message.extraTime ?? room.extraTime }, ctx.now)
  const started = moduleOf(message.game).start(base, players, message, ctx)
  return { room: started, effects: [{ t: 'event', name: 'game_started', props: { game: message.game, players: players.length } }] }
}

function report(room: Room, reporterId: PlayerId, message: Extract<GameMessage, { t: 'report' }>): Reduced {
  const reporter = findPlayer(room, reporterId)!
  const target = findPlayer(room, message.targetPlayerId)
  if (!target || target.id === reporterId)
    throw new RoomError('unknown-player')
  // A drawing is found by the game that holds it. The message calls it a chain, after the first game to have one.
  const game = room.game
  const drawing = message.chainId && game ? moduleOf(game.kind).reportable?.(game, room, message.chainId) ?? null : null
  if (message.chainId && !drawing)
    throw new RoomError('not-now')
  const key = drawing ? drawing.key : `name:${target.id}`
  const already = room.reports[key] ?? []
  if (already.includes(reporterId))
    return { room, effects: [] }
  const snapshot = drawing ? drawing.snapshot : { name: target.name }
  return {
    room: { ...room, reports: { ...room.reports, [key]: [...already, reporterId] } },
    effects: [
      { t: 'report', kind: drawing ? 'drawing' : 'name', reporterHash: reporter.deviceHash, targetHash: target.deviceHash, snapshot },
      { t: 'event', name: 'report_sent', props: { kind: drawing ? 'drawing' : 'name' } },
    ],
  }
}

function message(room: Room, playerId: PlayerId, msg: GameMessage, ctx: Ctx): Reduced {
  const player = findPlayer(room, playerId)
  if (!player || !isSeated(player))
    throw new RoomError('not-in-room')
  const plain = (next: Room): Reduced => ({ room: next, effects: [] })
  switch (msg.t) {
    case 'host.start':
      requireHost(room, playerId)
      return startGame(room, msg, ctx)
    case 'host.next':
      requireHost(room, playerId)
      if (room.status !== 'playing' || !room.game)
        throw new RoomError('not-now')
      return plain(room.game.phase === 'results' ? toLobby(room) : gameNext({ ...room, game: room.game }, ctx))
    case 'host.end':
      requireHost(room, playerId)
      if (!room.game)
        throw new RoomError('not-now')
      return plain(toLobby(room))
    case 'host.pause':
      requireHost(room, playerId)
      if (room.status !== 'playing' || !room.game || room.game.phase === 'results')
        throw new RoomError('not-now')
      return plain({ ...room, status: 'paused', pausedBy: 'host' })
    case 'host.resume':
      requireHost(room, playerId)
      if (room.status !== 'paused' || !room.game)
        throw new RoomError('not-now')
      return plain(freshlySeen({ ...room, status: 'playing', pausedBy: null, game: gameRestartTimers(room.game, room, ctx) }, ctx.now))
    case 'host.kick': {
      requireHost(room, playerId)
      const target = findPlayer(room, msg.playerId)
      if (!target || !isSeated(target) || target.id === playerId)
        throw new RoomError('unknown-player')
      const kicked = updatePlayer(room, target.id, { status: 'kicked', connectedAt: null })
      return {
        room: notice({ ...kicked, kickedDevices: [...new Set([...room.kickedDevices, target.deviceHash])] }, 'kick', target.id, ctx.now),
        effects: [{ t: 'kicked', playerId: target.id }],
      }
    }
    case 'host.transfer': {
      requireHost(room, playerId)
      if (room.status !== 'lobby')
        throw new RoomError('not-now')
      const target = findPlayer(room, msg.playerId)
      if (!target || target.status !== 'active' || target.id === playerId)
        throw new RoomError('unknown-player')
      return plain(notice({ ...room, hostId: target.id }, 'host', target.id, ctx.now))
    }
    case 'host.settings':
      requireHost(room, playerId)
      if (room.status !== 'lobby')
        throw new RoomError('not-now')
      return plain({ ...room, extraTime: msg.extraTime })
    case 'report':
      return report(room, playerId, msg)
    case 'block': {
      const target = findPlayer(room, msg.playerId)
      if (!target || target.id === playerId)
        throw new RoomError('unknown-player')
      return plain(updatePlayer(room, playerId, { blocked: [...new Set([...player.blocked, target.id])] }))
    }
    case 'leave':
      return plain(updatePlayer(room, playerId, { status: 'left', connectedAt: null }))
    default:
      if (room.status !== 'playing' || !room.game)
        throw new RoomError('not-now')
      return plain(gameAction({ ...room, game: room.game }, playerId, msg, ctx))
  }
}

/** The active player who has been connected longest, or null when nobody is here. */
function longestConnected(room: Room, except: PlayerId | null): Player | null {
  const candidates = activePlayers(room).filter(player => player.id !== except)
  return candidates.reduce<Player | null>((best, player) =>
    (!best || (player.connectedAt ?? Infinity) < (best.connectedAt ?? Infinity) ? player : best), null)
}

function settleHost(room: Room, ctx: Ctx): Room {
  const host = room.hostId ? findPlayer(room, room.hostId) : undefined
  if (host?.status === 'active')
    return room
  const waited = host?.status === 'away' && host.awaySince !== null && ctx.now - host.awaySince < ctx.config.room.hostPromoteAfterMs
  if (waited)
    return room
  const next = longestConnected(room, room.hostId)
  if (next)
    return host ? notice({ ...room, hostId: next.id }, 'host', next.id, ctx.now) : { ...room, hostId: next.id }
  // Nobody is here to take over. A host who is only away keeps the room until someone is.
  return host && isSeated(host) ? room : { ...room, hostId: null }
}

/** Everything that follows from the clock and from who is here: away players, the host, pauses, deadlines, the end. */
function settle(input: Room, ctx: Ctx): Reduced {
  const { config, now } = ctx
  const effects: Effect[] = []
  let room = input
  if (inPlay(room)) {
    for (const player of room.players) {
      if (player.status === 'active' && now - player.lastSeenAt >= config.room.awayAfterMs)
        room = markAway(room, player.id, now)
    }
  }
  room = settleHost(room, ctx)
  if (room.game && room.game.phase !== 'results') {
    const here = activeOf(room, room.game.players).length
    if (room.status === 'playing' && here < config.room.minPlayers)
      room = { ...room, status: 'paused', pausedBy: 'auto' }
    else if (room.status === 'paused' && room.pausedBy === 'auto' && here >= config.room.minPlayers)
      room = freshlySeen({ ...room, status: 'playing', pausedBy: null, game: gameRestartTimers(room.game, room, ctx) }, now)
  }
  // One event can end several steps at once (the last answer closes the question), so tick until nothing moves.
  for (let step = 0; step < 32 && room.status === 'playing' && room.game; step++) {
    const before = room.game
    room = gameTick(room, ctx)
    if (room.game === before)
      break
  }
  if (now - room.lastActiveAt >= config.room.idleEndMs || now - room.createdAt >= config.room.maxLifeMs)
    room = { ...room, status: 'ended', pausedBy: null, game: null }
  return { room, effects }
}

/**
 * The room after an event. Pure: the same room, event, clock and content always give the same result. A refused
 * action throws a `RoomError` and the room is unchanged.
 */
export function reduce(room: Room, event: RoomEvent, ctx: Ctx): Reduced {
  if (room.status === 'ended') {
    if (event.t === 'tick')
      return { room, effects: [] }
    throw new RoomError('room-ended')
  }
  let applied: Reduced
  switch (event.t) {
    case 'join':
      applied = join(room, event, ctx)
      break
    case 'rejoin':
      applied = { room: rejoin(room, event.playerId, ctx), effects: [] }
      break
    case 'seen':
      applied = { room: seen(room, event.playerId, ctx.now), effects: [] }
      break
    case 'gone':
      applied = { room: markAway(room, event.playerId, ctx.now), effects: [] }
      break
    case 'unlock': {
      const buyer = findPlayer(room, event.playerId)
      if (!buyer || !isSeated(buyer))
        throw new RoomError('not-in-room')
      // The first claim keeps the credit. A pack stays unlocked for the life of the room, whoever leaves.
      const fresh = event.packIds.filter(packId => !room.unlocks[packId] && ctx.content.packs.some(pack => pack.id === packId && !pack.free))
      const unlocks = { ...room.unlocks, ...Object.fromEntries(fresh.map(packId => [packId, buyer.id])) }
      applied = { room: fresh.length > 0 ? notice({ ...room, unlocks }, 'unlock', buyer.id, ctx.now, fresh[0], fresh.length) : room, effects: [] }
      break
    }
    case 'message':
      // A message is as good as a ping: a phone busy sending (tea levels, a slider) is plainly still here, even if a
      // ping went missing. Refused, it counts for nothing, since the room is left as it was.
      applied = message(seen(room, event.playerId, ctx.now), event.playerId, event.message, ctx)
      break
    default:
      applied = { room, effects: [] }
  }
  const active = event.t === 'tick' || event.t === 'seen' || event.t === 'gone' ? applied.room : { ...applied.room, lastActiveAt: ctx.now }
  const settled = settle(active, ctx)
  // A game reaches its results by the clock or by the host's Next. Either way, once: the room points are added and the
  // finish is reported here, from where the room stood before this event.
  const finishing = room.game && room.game.phase !== 'results' && settled.room.game?.phase === 'results' && room.gamesStarted === settled.room.gamesStarted
  if (!finishing)
    return { room: settled.room, effects: [...applied.effects, ...settled.effects] }
  const game = settled.room.game!
  return {
    room: awardRoomPoints(settled.room, ctx.config),
    effects: [...applied.effects, ...settled.effects, { t: 'event', name: 'game_finished', props: { game: game.kind, players: game.players.length } }],
  }
}

/** When the room next changes by itself, so the server can sleep until then. Null once it has ended. */
export function nextWakeAt(room: Room, ctx: Ctx): number | null {
  if (room.status === 'ended')
    return null
  const { config } = ctx
  const times = [room.lastActiveAt + config.room.idleEndMs, room.createdAt + config.room.maxLifeMs]
  const host = room.hostId ? findPlayer(room, room.hostId) : undefined
  if (host?.status === 'away' && host.awaySince !== null)
    times.push(host.awaySince + config.room.hostPromoteAfterMs)
  if (inPlay(room)) {
    times.push(gameWakeAt(room.game, ctx))
    for (const player of activePlayers(room))
      times.push(player.lastSeenAt + config.room.awayAfterMs)
  }
  return Math.min(...times)
}
