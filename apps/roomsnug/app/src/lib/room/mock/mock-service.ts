import type { ClientMessage, HostDeps, HostState, ServerMessage } from '@ld/roomsnug-core'
import type { LinkHandlers, RoomService } from '../types'
import type { Bot } from './bots'
import { offers } from '@ld/roomsnug-content/offers'
import { content } from '@ld/roomsnug-content/packs'
import { themeIdFor } from '@ld/roomsnug-content/themes'
import { createRoom, DEFAULT_CONFIG, generateCode, RoomHost, upgradeRoom } from '@ld/roomsnug-core'
import { createRng } from '@ld/utils/random/rng'
import { BOT_CONFIG, BOT_NAMES, botStep, createBot } from './bots'

/**
 * The practice room: the room server's own rules (`RoomHost`) running in the browser, with pretend players. It is
 * what development, the tests and the offline playtest build talk to. A room is kept for the browser tab's session, so
 * a reload (or the phone dropping the page) comes back to the same game, the way the real server would have it.
 *
 * `DEMO_CODE` is a room that is always there, hosted by a pretend player who starts each game in turn, so the guest's
 * side can be tried too.
 */
export const DEMO_CODE = 'BKTRM'

/** A pretend purchase: `unlock.claim` with this in front of an offer id unlocks that offer's packs. */
export const MOCK_PURCHASE = 'mock-purchase:'

const TICK_MS = 200
const config = DEFAULT_CONFIG

const randomHex = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('')

const answers = new Map(content.packs.flatMap(pack => content.questions(pack.id).map(question => [question.id, question.answer] as const)))

interface MockRoom {
  host: RoomHost
  links: Map<string, LinkHandlers>
  bots: Bot[]
  /** Names still to walk in, once a person has joined (or at once, in the demo room). */
  waiting: string[]
  nextJoinAt: number
  /**
   * When the room next ticks, kept like the live server's alarm: brought forward when the room needs waking sooner,
   * spent when it fires. Comparing the room's own wake-up with the time is not enough: a game's beat is always just
   * ahead of now, so it would never come round.
   */
  alarmAt: number | null
  timer: ReturnType<typeof setInterval>
}

const rooms = new Map<string, MockRoom>()
let connections = 0

/** What is kept so a reload finds the room again: the host's state and which seats are the pretend players'. */
interface Saved {
  state: HostState
  bots: { name: string, playerId: string | null, gamesHosted: number }[]
  waiting: string[]
}

const savedKey = (code: string) => `roomsnug:practice:${code}`

function readSaved(code: string): Saved | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(savedKey(code)) ?? 'null') as Saved | null
    // A practice room saved by an older build, as the room server does for real rooms.
    return saved ? { ...saved, state: { ...saved.state, room: upgradeRoom(saved.state.room) } } : null
  }
  catch {
    return null
  }
}

function writeSaved(code: string, saved: Saved | null) {
  try {
    if (saved)
      sessionStorage.setItem(savedKey(code), JSON.stringify(saved))
    else
      sessionStorage.removeItem(savedKey(code))
  }
  catch {
    // No storage (private browsing): the room lasts until the page goes.
  }
}

function makeRoom(code: string, botNames: string[], botsFirst: boolean, saved: Saved | null = null): MockRoom {
  const rng = createRng(`${code}:${Date.now()}`)
  const links = new Map<string, LinkHandlers>()
  const bots: Bot[] = []
  // A message crosses a network on the real thing: it arrives later, and as a copy.
  const deliver = (connectionId: string, message: ServerMessage) => {
    const bot = bots.find(item => item.connectionId === connectionId)
    if (bot) {
      if (message.t === 'welcome')
        bot.playerId = message.playerId
      if (message.t === 'state')
        bot.view = message.room
      return
    }
    const copy = JSON.parse(JSON.stringify(message)) as ServerMessage
    queueMicrotask(() => links.get(connectionId)?.onMessage(copy))
  }
  // Made first and finished below: the host's callbacks need the room, and the room needs the host.
  const room = {
    links,
    bots,
    waiting: saved ? saved.waiting : [...botNames],
    nextJoinAt: botsFirst || saved ? 0 : Number.POSITIVE_INFINITY,
    alarmAt: null,
  } as MockRoom
  const deps: HostDeps = {
    config,
    content,
    now: () => Date.now(),
    randomId: randomHex,
    send: deliver,
    close: (connectionId) => {
      const handlers = links.get(connectionId)
      links.delete(connectionId)
      queueMicrotask(() => handlers?.onClose({ gone: true, opened: true }))
      release(code)
    },
    onChange: state => writeSaved(code, { state, bots: bots.map(bot => ({ name: bot.name, playerId: bot.playerId, gamesHosted: bot.gamesHosted })), waiting: room.waiting }),
    onUnlockClaim: (playerId, buyerSession) => {
      const offer = offers.find(item => buyerSession === `${MOCK_PURCHASE}${item.id}`)
      if (offer)
        room.host.unlock(playerId, offer.packs === 'all' ? content.packs.filter(pack => !pack.free).map(pack => pack.id) : offer.packs)
    },
  }
  const host = new RoomHost(saved?.state ?? { room: createRoom({ code, joinToken: randomHex(), themeId: themeIdFor(Date.now()), seed: randomHex(), now: Date.now() }), tokens: {} }, deps)

  const addBot = (name: string) => {
    const bot = createBot(name, `bot-${bots.length}`)
    bots.push(bot)
    host.connect(bot.connectionId)
    const taken = new Set(host.summary().takenCounters)
    const counter = Array.from({ length: config.room.maxPlayers }, (_, index) => index).find(index => !taken.has(index)) ?? 0
    host.hello(bot.connectionId, { t: 'hello', name, counter, color: bots.length % config.room.colors, agreed: true, deviceId: `practice-${name}` }, { deviceHash: `practice-${name}`, banned: false })
  }

  room.host = host
  room.timer = setInterval(() => {
    const now = Date.now()
    if (room.waiting.length > 0 && now >= room.nextJoinAt) {
      addBot(room.waiting.shift()!)
      room.nextJoinAt = now + BOT_CONFIG.joinEveryMs
    }
    const world = { truth: host.state.room, answerOf: (id: string) => answers.get(id) ?? null, isBot: (id: string) => bots.some(bot => bot.playerId === id) }
    for (const bot of bots) {
      for (const message of botStep(bot, now, rng, config, world))
        host.receive(bot.connectionId, message, JSON.stringify(message).length)
    }
    const wakeAt = host.wakeAt()
    if (wakeAt === null) {
      clearInterval(room.timer)
      rooms.delete(code)
      writeSaved(code, null)
    }
    else {
      if (room.alarmAt === null || wakeAt < room.alarmAt)
        room.alarmAt = wakeAt
      if (room.alarmAt <= now) {
        room.alarmAt = null
        host.tick()
      }
    }
  }, TICK_MS)
  if (saved) {
    // Back from a reload: the pretend players are still in their seats.
    for (const kept of saved.bots) {
      const bot = createBot(kept.name, `bot-${bots.length}`)
      bot.playerId = kept.playerId
      bot.gamesHosted = kept.gamesHosted
      bots.push(bot)
      host.restore(bot.connectionId, { playerId: kept.playerId, spectator: false })
    }
  }
  else if (botsFirst) {
    while (room.waiting.length > 0)
      addBot(room.waiting.shift()!)
  }
  rooms.set(code, room)
  return room
}

/**
 * The person's last line to the room closed (they left, or the page moved on): stop running it. Its state is saved,
 * so coming back builds it again from there, as a reload does, and the clock catches up on the first tick.
 */
function release(code: string) {
  const room = rooms.get(code)
  if (!room || room.links.size > 0)
    return
  clearInterval(room.timer)
  rooms.delete(code)
}

function roomFor(code: string): MockRoom | null {
  const open = rooms.get(code)
  if (open)
    return open
  const saved = readSaved(code)
  if (saved && saved.state.room.status !== 'ended')
    return makeRoom(code, [], false, saved)
  return code === DEMO_CODE ? makeRoom(code, BOT_NAMES.slice(0, 4), true) : null
}

export const mockRoomService: RoomService = {
  async create() {
    const rng = createRng(randomHex())
    let code = generateCode(rng, config)
    while (rooms.has(code) || code === DEMO_CODE || readSaved(code))
      code = generateCode(rng, config)
    const room = makeRoom(code, BOT_NAMES.slice(0, 3), false)
    return { code, joinToken: room.host.state.room.joinToken }
  },

  async find(code) {
    const room = roomFor(code)
    const summary = room?.host.summary()
    return summary && !summary.ended ? { ok: true, summary } : { ok: false, reason: 'no-room' }
  },

  open(code, joinToken, handlers) {
    const room = roomFor(code)
    if (!room || room.host.state.room.joinToken !== joinToken) {
      // Refused before it opened, as the live server's handshake is: no reason given.
      queueMicrotask(() => handlers.onClose({ gone: false, opened: false }))
      return { send: () => false, check: () => {}, close: () => {} }
    }
    const connectionId = `link-${connections++}`
    room.links.set(connectionId, handlers)
    room.host.connect(connectionId)
    queueMicrotask(handlers.onOpen)
    return {
      send: (message: ClientMessage) => {
        if (!room.links.has(connectionId))
          return false
        if (message.t === 'hello') {
          room.host.hello(connectionId, message, { deviceHash: `device-${message.deviceId}`, banned: false })
          // The pretend players walk in once a person has sat down.
          if (room.host.connectionOf(connectionId)?.playerId && room.nextJoinAt === Number.POSITIVE_INFINITY)
            room.nextJoinAt = Date.now() + BOT_CONFIG.joinAfterMs
        }
        else {
          room.host.receive(connectionId, message, JSON.stringify(message).length)
        }
        return true
      },
      check: () => queueMicrotask(() => room.links.has(connectionId) && handlers.onAlive()),
      close: () => {
        if (!room.links.delete(connectionId))
          return
        room.host.disconnect(connectionId)
        release(code)
      },
    }
  },
}
