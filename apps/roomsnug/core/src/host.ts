import type { GameConfig } from './config'
import type { Content, Ctx, ErrorCode } from './context'
import type { HelloMessage, ServerMessage } from './protocol'
import type { Effect, RoomEvent } from './room'
import type { PackId, PlayerId, Room } from './types'
import { ERRORS, RoomError } from './context'
import { moduleOf } from './games/registry'
import { findPlayer } from './players'
import { DRAWING_MESSAGES, parseClientMessage } from './protocol'
import { nextWakeAt, reduce } from './room'
import { viewFor } from './view'

/**
 * One room's connections and messages, with no platform in it. The room server (a Durable Object) and the app's
 * practice room (the same rules in the browser, with pretend players) both run this, so they behave the same. The
 * clock, ids and sockets are handed in; nothing here reads the time or makes a random number itself.
 */

/** What is saved so a room survives a restart: the room, and each player's reconnect token. */
export interface HostState {
  room: Room
  tokens: Record<PlayerId, string>
}

export interface HostDeps {
  config: GameConfig
  content: Content
  now: () => number
  /** 128 random bits from the platform's crypto, as text. */
  randomId: () => string
  send: (connectionId: string, message: ServerMessage) => void
  close: (connectionId: string) => void
  /** Called after every change, so the state can be saved and the next wake-up set. */
  onChange?: (state: HostState) => void
  /** Reports to store, analytics to record. */
  onEffect?: (effect: Effect, room: Room) => void
  /** A player asked to unlock what they own. The server checks the purchase, then calls `unlock`. */
  onUnlockClaim?: (playerId: PlayerId, buyerSession: string) => void
}

export interface Connection {
  playerId: PlayerId | null
  spectator: boolean
}

interface Live extends Connection {
  /** Message times within the last second, for the rate limit. */
  recent: number[]
}

export class RoomHost {
  state: HostState
  private readonly deps: HostDeps
  private readonly connections = new Map<string, Live>()
  /**
   * A quiet message changed the game since every phone was last sent the room. It starts true: a host rebuilt from
   * storage cannot know whether its last beat went out, and one spare broadcast on the first tick costs nothing.
   */
  private held = true

  constructor(state: HostState, deps: HostDeps) {
    this.state = state
    this.deps = deps
  }

  private get ctx(): Ctx {
    return { now: this.deps.now(), config: this.deps.config, content: this.deps.content }
  }

  private fail(connectionId: string, code: ErrorCode) {
    this.deps.send(connectionId, { t: 'error', code, message: ERRORS[code] })
  }

  private sendState(connectionId: string, connection: Connection) {
    this.deps.send(connectionId, { t: 'state', room: viewFor(this.state.room, connection.playerId, this.deps.config) })
  }

  private broadcast() {
    this.held = false
    for (const [connectionId, connection] of this.connections) {
      if (connection.playerId || connection.spectator)
        this.sendState(connectionId, connection)
    }
  }

  private connectionsOf(playerId: PlayerId) {
    return [...this.connections].filter(([, connection]) => connection.playerId === playerId).map(([id]) => id)
  }

  /**
   * Applies an event. Returns false (and tells the sender why) when the rules refuse it. `quiet` sends the room out
   * only if something a phone shows has moved; `held` (a game's quiet message) keeps a game change for the next beat.
   */
  private apply(event: RoomEvent, connectionId: string | null, mode: 'loud' | 'quiet' | 'held' = 'loud'): boolean {
    const before = this.state.room
    let result
    try {
      result = reduce(before, event, this.ctx)
    }
    catch (error) {
      if (!(error instanceof RoomError))
        throw error
      // A quiet message is a report the phone sends by itself (a level, just after the bell): refused, it is dropped
      // without telling a player who did nothing.
      if (connectionId && mode !== 'held')
        this.fail(connectionId, error.code)
      return false
    }
    const after = result.room
    this.state = { ...this.state, room: after }
    for (const effect of result.effects) {
      if (effect.t === 'kicked') {
        for (const id of this.connectionsOf(effect.playerId)) {
          this.deps.send(id, { t: 'kicked' })
          this.connections.delete(id)
          this.deps.close(id)
        }
      }
      else {
        this.deps.onEffect?.(effect, after)
      }
    }
    // A ping or a tick that moved nothing a phone can see is not worth a message to every phone. A quiet message that
    // moves the game on (the last report ends the ride) goes at once: the next phase may have no beat to carry it.
    const visible = mode === 'loud'
      || (mode === 'quiet' && after.game !== before.game)
      || after.game?.kind !== before.game?.kind
      || after.game?.phase !== before.game?.phase
      || after.status !== before.status
      || after.hostId !== before.hostId
      || after.notice !== before.notice
      || after.players.some((player, index) => player.status !== before.players[index]?.status)
    if (visible)
      this.broadcast()
    else if (mode === 'held' && after.game !== before.game)
      this.held = true
    if (after !== before)
      this.deps.onChange?.(this.state)
    return true
  }

  /** A socket opened. It can do nothing until it says hello. */
  connect(connectionId: string) {
    this.connections.set(connectionId, { playerId: null, spectator: false, recent: [] })
  }

  /** After the server woke from sleep: this socket was already a player (or the big screen). */
  restore(connectionId: string, connection: Connection) {
    this.connections.set(connectionId, { ...connection, recent: [] })
  }

  connectionOf(connectionId: string): Connection | undefined {
    return this.connections.get(connectionId)
  }

  /**
   * Joins, rejoins or starts watching. `deviceHash` is the hash of the device id (only the hash is ever kept) and
   * `banned` says whether an admin has banned that device from every room.
   */
  hello(connectionId: string, message: HelloMessage, extra: { deviceHash: string, banned: boolean }) {
    const connection = this.connections.get(connectionId)
    if (!connection)
      return
    // One socket is one player (or one big screen). A second hello would take a second seat and leave the first
    // player in the room with no socket behind it, which is how one phone could fill a room.
    if (connection.playerId || connection.spectator)
      return this.fail(connectionId, 'not-now')
    const welcome = (playerId: PlayerId | null, reconnectToken: string | null) =>
      this.deps.send(connectionId, { t: 'welcome', playerId, reconnectToken, serverNow: this.deps.now() })
    if (this.state.room.status === 'ended')
      return this.fail(connectionId, 'room-ended')
    if (message.spectator) {
      connection.spectator = true
      welcome(null, null)
      return this.sendState(connectionId, connection)
    }
    if (extra.banned)
      return this.fail(connectionId, 'banned')
    if (message.playerId && message.reconnectToken) {
      const known = this.state.tokens[message.playerId]
      if (!known || known !== message.reconnectToken || !findPlayer(this.state.room, message.playerId))
        return this.fail(connectionId, 'not-in-room')
      connection.playerId = message.playerId
      if (!this.apply({ t: 'rejoin', playerId: message.playerId }, connectionId)) {
        connection.playerId = null
        return
      }
      return welcome(message.playerId, known)
    }
    const playerId = this.deps.randomId()
    const reconnectToken = this.deps.randomId()
    connection.playerId = playerId
    const joined = this.apply({
      t: 'join',
      playerId,
      name: message.name ?? '',
      counter: message.counter ?? -1,
      color: message.color ?? 0,
      agreed: message.agreed === true,
      deviceHash: extra.deviceHash,
    }, connectionId)
    if (!joined) {
      connection.playerId = null
      return
    }
    this.state = { ...this.state, tokens: { ...this.state.tokens, [playerId]: reconnectToken } }
    this.deps.onChange?.(this.state)
    welcome(playerId, reconnectToken)
  }

  /**
   * A message arrived, already parsed from JSON, with its size as sent. Anything invalid, oversized or too fast is
   * dropped. `hello` is not handled here: the server answers it through `hello`, once it has hashed the device id.
   */
  receive(connectionId: string, raw: unknown, bytes: number) {
    const connection = this.connections.get(connectionId)
    if (!connection)
      return
    const { limits } = this.deps.config
    const now = this.deps.now()
    connection.recent = connection.recent.filter(at => now - at < 1000)
    if (connection.recent.length >= limits.messagesPerSecond)
      return this.fail(connectionId, 'slow-down')
    connection.recent.push(now)
    const type = typeof raw === 'object' && raw !== null ? (raw as { t?: unknown }).t : undefined
    const isDrawing = typeof type === 'string' && DRAWING_MESSAGES.includes(type)
    if (bytes > (isDrawing ? limits.drawingBytes : limits.messageBytes))
      return this.fail(connectionId, isDrawing ? 'bad-drawing' : 'bad-message')
    const message = parseClientMessage(raw)
    if (!message || message.t === 'hello')
      return
    if (message.t === 'ping') {
      this.deps.send(connectionId, { t: 'pong', t0: message.t0, ts: now })
      if (connection.playerId)
        this.apply({ t: 'seen', playerId: connection.playerId }, null, 'quiet')
      return
    }
    // The big screen watches. It sends no game messages and cannot buy anything.
    if (!connection.playerId)
      return this.fail(connectionId, 'not-in-room')
    if (message.t === 'unlock.claim')
      return this.deps.onUnlockClaim?.(connection.playerId, message.buyerSession)
    const game = this.state.room.game
    const quiet = game ? moduleOf(game.kind)?.quiet?.(message) ?? false : false
    this.apply({ t: 'message', playerId: connection.playerId, message }, connectionId, quiet ? 'held' : 'loud')
  }

  /** The socket closed. The player is away once their last socket has gone; the seat is kept. */
  disconnect(connectionId: string) {
    const connection = this.connections.get(connectionId)
    this.connections.delete(connectionId)
    if (connection?.playerId && this.connectionsOf(connection.playerId).length === 0 && this.state.room.status !== 'ended')
      this.apply({ t: 'gone', playerId: connection.playerId }, null)
  }

  /** Time passed: deadlines, away players, the room's own end. */
  tick() {
    this.apply({ t: 'tick' }, null, 'quiet')
    if (this.held)
      this.broadcast()
  }

  /** The purchase check came back: these packs are this player's. */
  unlock(playerId: PlayerId, packIds: PackId[]) {
    if (packIds.length > 0 && this.state.room.status !== 'ended')
      this.apply({ t: 'unlock', playerId, packIds }, this.connectionsOf(playerId)[0] ?? null)
  }

  /** When to call `tick` next. Null once the room has ended. */
  wakeAt(): number | null {
    return nextWakeAt(this.state.room, this.ctx)
  }

  /** What `GET /rooms/<code>` answers, for the Join screen: enough to say whose room it is and whether there is space. */
  summary() {
    const { room } = this.state
    const seated = room.players.filter(player => player.status === 'active' || player.status === 'away')
    return {
      code: room.code,
      joinToken: room.joinToken,
      themeId: room.themeId,
      ended: room.status === 'ended',
      hostName: seated.find(player => player.id === room.hostId)?.name ?? null,
      players: seated.length,
      full: seated.length >= this.deps.config.room.maxPlayers,
      takenCounters: seated.map(player => player.counter),
    }
  }
}

export type RoomSummary = ReturnType<RoomHost['summary']>
