import type { Connection, HostState, RoomSummary, ServerMessage } from '@ld/roomsnug-core'
import type { Env } from './env'
import { content } from '@ld/roomsnug-content/packs'
import { createRoom, DEFAULT_CONFIG, ERRORS, parseClientMessage, RoomHost } from '@ld/roomsnug-core'
import { DurableObject } from 'cloudflare:workers'
import { entitlementsFor, isBanned, sendEffect } from './api'
import { CLOSE, KEEPALIVE, SERVER } from './config'
import { deviceHash, randomHex, sameSecret, textBytes } from './hash'
import { json } from './http'
import { deviceSalt, MISSING_SALT } from './salt'
import { loadState, saveState } from './snapshot'
import { helloDeadline, lateSockets, socketToMakeRoomFor } from './sockets'

/** What a new room is made from. The Worker picks these; the room sets its own clock. */
export interface RoomInit {
  code: string
  joinToken: string
  seed: string
  themeId: string
}

/**
 * What each socket carries through the object's sleep: its connection id, when it opened, and who it is once it has
 * said hello. The platform keeps this with the socket, so a woken object can tell its sockets apart and still knows
 * when a silent one's time is up.
 */
interface Attachment extends Connection {
  id: string
  openedAt: number
}

const isNamed = (connection: Connection) => connection.playerId !== null || connection.spectator

const CONFIG = DEFAULT_CONFIG
/** No frame may be larger than the largest message the rules allow (a drawing). Checked before the JSON is read. */
const MAX_FRAME_BYTES = Math.max(CONFIG.limits.messageBytes, CONFIG.limits.drawingBytes)

/**
 * One room. All the rules and the handling of messages are core's `RoomHost`; this class is the platform around it:
 * hibernating WebSockets, storage and the alarm.
 *
 * The object sleeps whenever nothing is happening, and is built again from storage when a message, a new socket or
 * the alarm wakes it. So nothing here may live only in memory: the room is saved after every change, and who each
 * socket is rides on the socket itself.
 */
export class RoomObject extends DurableObject<Env> {
  private host: RoomHost | null = null
  private readonly sockets = new Map<string, WebSocket>()
  /** Sockets that have not said hello yet, with when each opened. Built again from the sockets after waking. */
  private readonly waiting = new Map<string, number>()
  /** The room changed and has not been saved yet. */
  private dirty = false
  /** When the alarm is set for. Undefined until it has been read from storage after waking. */
  private alarmAt: number | null | undefined
  /** `hello` messages per socket. In memory only: a socket that sleeps long enough to lose this has earned a reset. */
  private readonly hellos = new Map<string, number>()
  /** Players with a purchase check in flight, so one phone cannot queue up calls to the api. */
  private readonly claiming = new Set<string>()

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    // The platform answers the keepalive itself, without waking the object. That is what lets a quiet lobby sleep.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(KEEPALIVE, KEEPALIVE))
    // Reading is all that happens here. A lookup of a code nobody has must leave nothing behind.
    const saved = loadState(ctx.storage.kv)
    if (saved)
      this.wake(saved)
  }

  /** Builds the host around a room, and hands it back every socket that was open while the object slept. */
  private wake(state: HostState) {
    const host = new RoomHost(state, {
      config: CONFIG,
      content,
      now: () => Date.now(),
      randomId: () => randomHex(),
      send: (id, message) => this.send(id, message),
      // The host only closes a socket for one reason: its player was removed.
      close: id => this.drop(id, CLOSE.kicked, 'kicked'),
      onChange: () => {
        this.dirty = true
      },
      onEffect: (effect, room) => this.ctx.waitUntil(sendEffect(this.env, effect, room.code)),
      onUnlockClaim: (playerId, buyerSession) => this.ctx.waitUntil(this.claim(playerId, buyerSession)),
    })
    for (const socket of this.ctx.getWebSockets()) {
      const attachment = socket.deserializeAttachment() as Attachment | null
      if (!attachment)
        continue
      this.sockets.set(attachment.id, socket)
      host.restore(attachment.id, { playerId: attachment.playerId, spectator: attachment.spectator })
      if (!isNamed(attachment))
        this.waiting.set(attachment.id, attachment.openedAt)
    }
    this.host = host
  }

  private send(id: string, message: ServerMessage) {
    try {
      this.sockets.get(id)?.send(JSON.stringify(message))
    }
    catch {
      // The socket is on its way out. Its close event tidies up.
    }
  }

  private drop(id: string, code: number, reason: string) {
    const socket = this.sockets.get(id)
    this.sockets.delete(id)
    this.waiting.delete(id)
    this.hellos.delete(id)
    try {
      socket?.close(code, reason)
    }
    catch {
      // Already closed.
    }
  }

  /** Closes a socket that has not said hello and is no longer welcome to: out of time, or making room. */
  private dropSilent(id: string) {
    this.host?.disconnect(id)
    this.drop(id, CLOSE.noHello, 'no-hello')
  }

  /**
   * Runs after every event: saves the room if it changed and sets the alarm for the next time the room moves by
   * itself, or a silent socket's time is up. When the room has ended there is nothing to wake for, so it is closed
   * and deleted instead.
   */
  private async settle() {
    const host = this.host
    if (!host)
      return
    const roomWakeAt = host.wakeAt()
    if (roomWakeAt === null)
      return this.end()
    const wakeAt = Math.min(roomWakeAt, helloDeadline(this.waiting, SERVER.room) ?? Number.POSITIVE_INFINITY)
    if (this.dirty) {
      this.ctx.storage.transactionSync(() => saveState(this.ctx.storage.kv, host.state, SERVER.room.snapshotPartChars))
      this.dirty = false
    }
    if (this.alarmAt === undefined)
      this.alarmAt = await this.ctx.storage.getAlarm()
    // Most events only push the wake-up later (the idle timer). An alarm that fires early is harmless: it ticks,
    // nothing moves, and it is set again. So the alarm is only written when it has to come sooner.
    if (this.alarmAt === null || wakeAt < this.alarmAt) {
      this.alarmAt = Math.max(wakeAt, Date.now() + SERVER.room.alarmFloorMs)
      await this.ctx.storage.setAlarm(this.alarmAt)
    }
  }

  /** The room is over: everyone has been sent the ended room already, so close the sockets and delete everything. */
  private async end() {
    for (const socket of this.ctx.getWebSockets()) {
      try {
        socket.close(CLOSE.roomEnded, 'room-ended')
      }
      catch {
        // Already closed.
      }
    }
    this.sockets.clear()
    this.waiting.clear()
    this.hellos.clear()
    this.host = null
    this.dirty = false
    this.alarmAt = null
    await this.ctx.storage.deleteAlarm()
    await this.ctx.storage.deleteAll()
  }

  /** Takes this object's code for a new room. False when a room already has it. */
  async create(init: RoomInit): Promise<boolean> {
    if (this.host)
      return false
    this.wake({ room: createRoom({ ...init, now: Date.now() }), tokens: {} })
    this.dirty = true
    await this.settle()
    return true
  }

  /** What the Join screen needs. Null when there is no room here. */
  summary(): RoomSummary | null {
    return this.host?.summary() ?? null
  }

  /** A WebSocket upgrade, already checked for origin and rate by the Worker. */
  async fetch(request: Request): Promise<Response> {
    const host = this.host
    if (!host)
      return json(404, { error: 'no-room' })
    const token = new URL(request.url).searchParams.get('t') ?? ''
    if (!sameSecret(token, host.state.room.joinToken))
      return json(403, { error: 'bad-token' })
    const crowd = socketToMakeRoomFor(this.waiting, SERVER.room)
    if (crowd)
      this.dropSilent(crowd)
    // Counted from the object's own list: a socket closed a moment ago may still be on the platform's.
    if (this.sockets.size >= SERVER.room.maxSockets)
      return json(503, { error: 'room-busy' })
    const pair = new WebSocketPair()
    const id = randomHex()
    const openedAt = Date.now()
    this.ctx.acceptWebSocket(pair[1])
    pair[1].serializeAttachment({ id, playerId: null, spectator: false, openedAt } satisfies Attachment)
    this.sockets.set(id, pair[1])
    this.waiting.set(id, openedAt)
    host.connect(id)
    // Its deadline to say hello may be sooner than anything the room is waiting for.
    await this.settle()
    return new Response(null, { status: 101, webSocket: pair[0] })
  }

  async webSocketMessage(socket: WebSocket, frame: string | ArrayBuffer) {
    const host = this.host
    const id = (socket.deserializeAttachment() as Attachment | null)?.id
    if (!host || !id) {
      // A message for a room that has ended (its storage is gone). There is nobody to pass it to.
      try {
        socket.close(CLOSE.roomEnded, 'room-ended')
      }
      catch {
        // Already closed.
      }
      return
    }
    // The protocol is JSON text. A binary frame is not part of it.
    if (typeof frame !== 'string')
      return
    const bytes = textBytes(frame, MAX_FRAME_BYTES)
    if (bytes > MAX_FRAME_BYTES)
      return this.send(id, { t: 'error', code: 'bad-message', message: ERRORS['bad-message'] })
    let raw: unknown
    try {
      raw = JSON.parse(frame)
    }
    catch {
      return
    }
    if (typeof raw === 'object' && raw !== null && (raw as { t?: unknown }).t === 'hello')
      await this.hello(id, socket, raw)
    else
      host.receive(id, raw, bytes)
    await this.settle()
  }

  /** `hello` is the one message the host cannot take as it comes: the device id is hashed and checked first. */
  private async hello(id: string, socket: WebSocket, raw: unknown) {
    const message = parseClientMessage(raw)
    if (message?.t !== 'hello')
      return
    const count = (this.hellos.get(id) ?? 0) + 1
    this.hellos.set(id, count)
    if (count > SERVER.room.hellosPerSocket) {
      this.host?.disconnect(id)
      return this.drop(id, CLOSE.tooManyHellos, 'slow-down')
    }
    const hash = await deviceHash(message.deviceId, this.salt())
    // The big screen takes no seat, so a ban has nothing to refuse it.
    const banned = message.spectator ? false : await isBanned(this.env, hash)
    // The room may have ended, or this socket closed, while the api was being asked.
    const host = this.host
    const before = host?.connectionOf(id)
    if (!host || !before)
      return
    // Refused like a full room: the socket stays nobody, so its deadline closes it if the phone does not.
    if (message.spectator && !isNamed(before) && this.spectators() >= SERVER.room.maxSpectatorSockets)
      return this.send(id, { t: 'error', code: 'room-full', message: ERRORS['room-full'] })
    host.hello(id, message, { deviceHash: hash, banned })
    const connection = host.connectionOf(id)
    if (!connection || !isNamed(connection))
      return
    this.waiting.delete(id)
    const openedAt = (socket.deserializeAttachment() as Attachment).openedAt
    socket.serializeAttachment({ id, playerId: connection.playerId, spectator: connection.spectator, openedAt } satisfies Attachment)
  }

  /** Sockets that are a big screen. */
  private spectators(): number {
    let count = 0
    for (const socket of this.sockets.values()) {
      if ((socket.deserializeAttachment() as Attachment | null)?.spectator)
        count++
    }
    return count
  }

  /** The Worker refuses every request without a salt, so this throwing is a second line, never the first. */
  private salt(): string {
    const salt = deviceSalt(this.env)
    if (salt === null)
      throw new Error(MISSING_SALT)
    return salt
  }

  /** Asks the api what this buyer owns, then unlocks it for the room. */
  private async claim(playerId: string, buyerSession: string) {
    if (this.claiming.has(playerId))
      return
    this.claiming.add(playerId)
    try {
      const packIds = await entitlementsFor(this.env, buyerSession)
      this.host?.unlock(playerId, packIds)
      await this.settle()
    }
    finally {
      this.claiming.delete(playerId)
    }
  }

  async webSocketClose(socket: WebSocket) {
    await this.gone(socket)
  }

  async webSocketError(socket: WebSocket) {
    await this.gone(socket)
  }

  private async gone(socket: WebSocket) {
    const id = (socket.deserializeAttachment() as Attachment | null)?.id
    if (id) {
      this.host?.disconnect(id)
      this.drop(id, 1000, 'bye')
    }
    await this.settle()
  }

  async alarm() {
    // The alarm that just fired is spent.
    this.alarmAt = null
    for (const id of lateSockets(this.waiting, Date.now(), SERVER.room))
      this.dropSilent(id)
    this.host?.tick()
    await this.settle()
  }
}
