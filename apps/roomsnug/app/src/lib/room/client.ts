import type { ClientMessage, ClockSample, GameMessage, ServerMessage } from '@ld/roomsnug-core'
import type { RoomLink } from './types'
import type { GoneReason } from '@/stores/room.store'
import { addClockSample, clockOffset, clockSample, DEFAULT_CONFIG } from '@ld/roomsnug-core'
import { appConfig } from '@/config/app.config'
import { initialRoomState, useRoomStore } from '@/stores/room.store'
import { roomService } from './room-service'
import { deviceId, forgetSeat, loadSeat, saveName, saveSeat } from './seat'

/**
 * This phone's line to one room. It finds the room, joins or takes back a held seat, keeps the clock in step with the
 * server's, and reconnects when the line drops. It never decides anything about the game: it sends choices and stores
 * what the server says.
 *
 * Every line gets its own handlers, and anything that arrives on a line that is no longer this session's current one
 * (an old socket closing late, a message already in flight) is ignored. After every wait (storage, the server) it
 * checks again that the session and its line are still the ones it started with, so leaving and joining quickly
 * cannot mark a new session in, or end it.
 */
const { limits } = DEFAULT_CONFIG
const set = useRoomStore.setState
const get = useRoomStore.getState

/** How many quick pings open a connection, so the clock is right before the first timer shows. */
const OPENING_PINGS = 4
const OPENING_PING_GAP_MS = 250

interface Session {
  code: string
  joinToken: string
  link: RoomLink | null
  /** What to say when the line opens: a new player's details, or nothing (use the held seat). */
  joining: { name: string, counter: number, color: number } | null
  samples: ClockSample[]
  lastPongAt: number
  /** Tries to get back in since the last welcome. */
  attempts: number
  timers: ReturnType<typeof setTimeout>[]
  pinger: ReturnType<typeof setInterval> | null
  closed: boolean
}

let session: Session | null = null
let problems = 0

/** Whether a session is still the one on screen. */
const live = (current: Session) => !current.closed && session === current
/** ...and this line is still its line. */
const on = (current: Session, link: RoomLink) => live(current) && current.link === link
/** In the room, or getting back in: the room was there a moment ago. */
const seated = () => get().phase === 'in' || get().phase === 'reconnecting'

function stop(current: Session) {
  current.closed = true
  current.timers.forEach(clearTimeout)
  if (current.pinger)
    clearInterval(current.pinger)
  current.link?.close()
  current.link = null
}

/** Ends this session for a reason. Does nothing to a newer session that has taken its place. */
function leaveWith(current: Session, gone: GoneReason) {
  stop(current)
  if (session !== current)
    return
  session = null
  set({ phase: 'gone', gone, room: null })
}

/** Lets go of the line without ending the session: a dead line's late events are then ignored. */
function dropLink(current: Session) {
  if (current.pinger)
    clearInterval(current.pinger)
  current.pinger = null
  const dead = current.link
  current.link = null
  dead?.close()
}

/**
 * Checks the line. While a game is on this is a real ping, which also keeps the clock right and tells the room this
 * player is still here. In the lobby it is the cheap check the server answers without waking the room.
 */
function ping(current: Session, sync = false) {
  const room = get().room
  if (sync || room?.game)
    current.link?.send({ t: 'ping', t0: Date.now() })
  else
    current.link?.check()
}

async function onMessage(current: Session, link: RoomLink, message: ServerMessage) {
  switch (message.t) {
    case 'welcome': {
      const joining = current.joining
      if (message.playerId && message.reconnectToken)
        await saveSeat(current.code, { playerId: message.playerId, reconnectToken: message.reconnectToken, joinToken: current.joinToken })
      if (joining)
        await saveName(joining.name)
      if (!on(current, link))
        return
      current.attempts = 0
      current.joining = null
      // The room's state came before this welcome, so screens that held a message can tell whether it arrived.
      set({ phase: 'in', joinProblem: null, connection: get().connection + 1 })
      return
    }
    case 'state':
      current.lastPongAt = Date.now()
      // A game just began: put the clock right before its first timer shows.
      if (message.room.game && !get().room?.game)
        ping(current, true)
      set({ room: message.room })
      return
    case 'pong':
      current.lastPongAt = Date.now()
      current.samples = addClockSample(current.samples, clockSample(message.t0, message.ts, Date.now()), limits.clockSamples)
      set({ clockOffset: clockOffset(current.samples) })
      return
    case 'kicked':
      // Left at once: the server closes the line next, and that must not read as a drop to reconnect from.
      leaveWith(current, 'kicked')
      void forgetSeat(current.code)
      return
    case 'error': {
      const problem = { id: ++problems, code: message.code, message: message.message }
      if (message.code === 'room-ended') {
        leaveWith(current, 'ended')
        void forgetSeat(current.code)
        return
      }
      if (get().phase === 'in') {
        set({ problem })
        return
      }
      // The join was refused, or the held seat is no longer good. Back to the Join screen with the reason.
      const joining = current.joining
      dropLink(current)
      current.joining = null
      if (!joining)
        await forgetSeat(current.code)
      if (!live(current) || current.link)
        return
      set({ phase: 'join', joinProblem: joining || message.code !== 'not-in-room' ? problem : null })
      void refreshSummary()
    }
  }
}

async function connect(current: Session) {
  const service = await roomService()
  const seat = current.joining ? null : await loadSeat(current.code)
  const device = await deviceId()
  // Closed, replaced, or another try got there first.
  if (!live(current) || current.link)
    return
  if (!current.joining && !seat) {
    set({ phase: 'join' })
    return
  }
  const link: RoomLink = service.open(current.code, current.joinToken, {
    onOpen: () => {
      if (!on(current, link))
        return
      const hello: ClientMessage = current.joining
        ? { t: 'hello', name: current.joining.name, counter: current.joining.counter, color: current.joining.color, agreed: true, deviceId: device }
        : { t: 'hello', playerId: seat!.playerId, reconnectToken: seat!.reconnectToken, deviceId: device }
      link.send(hello)
      current.lastPongAt = Date.now()
      for (let index = 0; index < OPENING_PINGS; index++)
        current.timers.push(setTimeout(() => on(current, link) && ping(current, true), index * OPENING_PING_GAP_MS))
      if (current.pinger)
        clearInterval(current.pinger)
      current.pinger = setInterval(() => {
        if (!on(current, link))
          return
        // No answer for a while: the line is dead even if the phone has not noticed. Drop it and start again.
        if (Date.now() - current.lastPongAt > limits.pingEveryMs * 2.5)
          retry(current)
        else
          ping(current)
      }, limits.pingEveryMs)
    },
    onMessage: (message) => {
      if (on(current, link))
        void onMessage(current, link, message)
    },
    onAlive: () => {
      if (on(current, link))
        current.lastPongAt = Date.now()
    },
    onClose: ({ gone, opened }) => {
      if (!on(current, link))
        return
      if (gone) {
        leaveWith(current, seated() ? 'ended' : 'no-room')
        void forgetSeat(current.code)
      }
      else if (!opened) {
        void refused(current)
      }
      else {
        retry(current)
      }
    },
  })
  current.link = link
}

/**
 * The line closed before it opened. That carries no reason, so ask whether the room is still there before knocking
 * again: a phone that missed the room's end must not keep trying for ever (every refusal counts against the address,
 * and enough of them lock out the whole household for a while).
 */
async function refused(current: Session) {
  const wasSeated = seated()
  dropLink(current)
  const found = await (await roomService()).find(current.code)
  if (!live(current) || current.link)
    return
  // No such room, or a new room has the code now (its link is not ours): ours has ended.
  if ((!found.ok && found.reason === 'no-room') || (found.ok && found.summary.joinToken !== current.joinToken)) {
    leaveWith(current, wasSeated ? 'ended' : 'no-room')
    void forgetSeat(current.code)
    return
  }
  retry(current, !found.ok && found.reason === 'slow-down')
}

/** Drops the line and tries again after a wait: longer each time, much longer when the server asked to slow down. */
function retry(current: Session, slowDown = false) {
  if (!live(current))
    return
  dropLink(current)
  if (current.joining) {
    // The very first try never got through. Say so on the Join screen and let the person press again.
    current.joining = null
    set({ phase: 'join', joinProblem: { id: ++problems, code: slowDown ? 'slow-down' : 'not-now', message: slowDown ? 'Too many tries. Wait a minute, then try again.' : 'Could not reach the room. Check your connection and try again.' } })
    return
  }
  if (current.attempts >= appConfig.reconnect.attempts) {
    // Kept trying for minutes. Stop, and say why; the seat is kept, so opening the room again takes it back.
    leaveWith(current, slowDown ? 'slow-down' : 'offline')
    return
  }
  set({ phase: get().room ? 'reconnecting' : 'connecting' })
  const waits = appConfig.reconnect.waitsMs
  const wait = slowDown ? appConfig.reconnect.slowDownMs : waits[Math.min(current.attempts, waits.length - 1)]
  current.attempts++
  current.timers.push(setTimeout(() => void connect(current), wait))
}

/** Asks again who is in the room, for the Join screen (which counters are free, whether there is space). */
export async function refreshSummary() {
  const current = session
  if (!current || get().phase !== 'join')
    return
  const found = await (await roomService()).find(current.code)
  if (!live(current) || get().phase !== 'join')
    return
  if (found.ok)
    set({ summary: found.summary })
  else if (found.reason === 'no-room')
    leaveWith(current, 'no-room')
}

/** Starts a room and returns its code. The caller goes to it. */
export async function createRoom(): Promise<string> {
  const { code } = await (await roomService()).create()
  return code
}

/** Looks a room up without entering it, for the code box on Home. */
export async function findRoom(code: string) {
  return (await roomService()).find(code)
}

/** Opens a room by its code: back into a held seat if this phone has one, else to the Join screen. */
export async function enterRoom(code: string) {
  if (session?.code === code && !session.closed)
    return
  if (session)
    stop(session)
  const current: Session = { code, joinToken: '', link: null, joining: null, samples: [], lastPongAt: 0, attempts: 0, timers: [], pinger: null, closed: false }
  session = current
  set({ ...initialRoomState, code, phase: 'finding' })
  const found = await (await roomService()).find(code)
  if (!live(current))
    return
  if (!found.ok) {
    leaveWith(current, found.reason)
    return
  }
  current.joinToken = found.summary.joinToken
  set({ summary: found.summary, phase: 'connecting' })
  await connect(current)
}

/** Sits down: sends the name, the counter's icon and its colour. The answer arrives as `phase: 'in'` or a `joinProblem`. */
export function joinRoom(name: string, counter: number, color: number) {
  if (!session || get().phase !== 'join')
    return
  session.joining = { name, counter, color }
  set({ phase: 'connecting', joinProblem: null })
  void connect(session)
}

/**
 * Sends a message to the room. False when it did not go: the line is down or still being set up. Nothing sends it
 * later by itself; a screen that must not lose it holds it with `useRoomSend`.
 */
export function sendToRoom(message: GameMessage | Extract<ClientMessage, { t: 'unlock.claim' }>): boolean {
  const current = session
  if (!current || !live(current) || !current.link || get().phase !== 'in')
    return false
  return current.link.send(message)
}

/** Gives the seat up and goes. */
export async function leaveRoom() {
  const current = session
  if (!current)
    return
  current.link?.send({ t: 'leave' })
  await forgetSeat(current.code)
  leaveWith(current, 'left')
}

/** Lets go of the room without giving the seat up (the screen closed). Coming back takes the seat again. */
export function closeRoom() {
  if (session)
    stop(session)
  session = null
  set(initialRoomState)
}

/** The phone woke or the app came back to the front: check the line now, not at the next ping. */
export function wakeRoom() {
  const current = session
  if (!current || !live(current) || !current.link)
    return
  if (Date.now() - current.lastPongAt > limits.pingEveryMs * 1.5)
    retry(current)
  else
    ping(current)
}
