import type { RoomSummary, ServerMessage } from '@ld/roomsnug-core'
import type { RoomObject } from '../../src/room-object'
import { DEFAULT_CONFIG } from '@ld/roomsnug-core'
import { createExecutionContext, evictDurableObject, runDurableObjectAlarm, runInDurableObject } from 'cloudflare:test'
import { env, exports } from 'cloudflare:workers'
import { describe, expect, it, vi } from 'vitest'
import { CLOSE, SERVER } from '../../src/config'
import worker from '../../src/index'

const BASE = 'https://room.test'
let addresses = 0
/** A fresh address for each test, so one test's failed lookups never count against another. */
const freshIp = () => `198.51.100.${++addresses}`

function call(path: string, init: RequestInit = {}, ip = freshIp()) {
  const headers = new Headers(init.headers)
  headers.set('CF-Connecting-IP', ip)
  return exports.default.fetch(new Request(`${BASE}${path}`, { ...init, headers }))
}

async function createRoom() {
  const response = await call('/rooms', { method: 'POST' })
  expect(response.status).toBe(201)
  return await response.json() as { code: string, joinToken: string }
}

/** Opens a socket to a room and keeps what it is sent. */
async function connect(code: string, joinToken: string) {
  const response = await call(`/rooms/${code}/ws?t=${joinToken}`, { headers: { Upgrade: 'websocket' } })
  expect(response.status).toBe(101)
  const socket = response.webSocket!
  const frames: string[] = []
  const closes: number[] = []
  socket.addEventListener('message', (event) => {
    frames.push(String(event.data))
  })
  socket.addEventListener('close', (event) => {
    closes.push(event.code)
  })
  socket.accept()
  const messages = () => frames.filter(frame => frame.startsWith('{')).map(frame => JSON.parse(frame) as ServerMessage)
  const states = () => messages().filter(message => message.t === 'state')
  return { socket, frames, closes, messages, states, send: (message: unknown) => socket.send(JSON.stringify(message)) }
}

const hello = (index: number, name: string) => ({ t: 'hello', name, counter: index, color: index, agreed: true, deviceId: `device-000${index}` })

describe('making and finding a room', () => {
  it('makes a room with a five-consonant code and a 128-bit join token', async () => {
    const room = await createRoom()
    expect(room.code).toMatch(/^[BCDFGHJ-NP-TVWXZ]{5}$/)
    expect(room.joinToken).toMatch(/^[0-9a-f]{32}$/)
  })

  it('answers a lookup with the summary, in any case', async () => {
    const room = await createRoom()
    const response = await call(`/rooms/${room.code.toLowerCase()}`)
    expect(response.status).toBe(200)
    expect(await response.json() as RoomSummary).toMatchObject({ code: room.code, joinToken: room.joinToken, ended: false, players: 0, full: false, hostName: null })
  })

  it('says no-room for a code nobody has, and leaves nothing behind', async () => {
    const response = await call('/rooms/ZZZZZ')
    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({ error: 'no-room' })
    const stored = await runInDurableObject(env.ROOMS.getByName('ZZZZZ'), async (_, state) => ({
      keys: [...state.storage.kv.list()].length,
      alarm: await state.storage.getAlarm(),
    }))
    expect(stored).toEqual({ keys: 0, alarm: null })
    expect((await call('/rooms/not-a-code')).status).toBe(404)
  })

  it('slows down an address that keeps guessing, and nobody else', async () => {
    const room = await createRoom()
    const guesser = freshIp()
    for (let index = 0; index < 10; index++)
      expect((await call('/rooms/ZZZZZ', {}, guesser)).status).toBe(404)
    // The limiter is told about each failure after the answer has gone, so let the last one land.
    await vi.waitFor(async () => expect((await call(`/rooms/${room.code}`, {}, guesser)).status).toBe(429))
    const refused = await call(`/rooms/${room.code}`, {}, guesser)
    expect(await refused.json()).toEqual({ error: 'slow-down' })
    expect(Number(refused.headers.get('Retry-After'))).toBeGreaterThan(0)
    // The WebSocket route is behind the same guard.
    expect((await call(`/rooms/${room.code}/ws?t=${room.joinToken}`, { headers: { Upgrade: 'websocket' } }, guesser)).status).toBe(429)
    expect((await call(`/rooms/${room.code}`)).status).toBe(200)
  })

  it('stops one address making rooms without end, and nobody else', async () => {
    const maker = freshIp()
    for (let index = 0; index < 10; index++)
      expect((await call('/rooms', { method: 'POST' }, maker)).status).toBe(201)
    await vi.waitFor(async () => expect((await call('/rooms', { method: 'POST' }, maker)).status).toBe(429))
    // Making rooms and looking them up are counted apart.
    expect((await call('/rooms/ZZZZZ', {}, maker)).status).toBe(404)
    expect((await call('/rooms', { method: 'POST' })).status).toBe(201)
  })

  it('answers allowed web pages with CORS headers and refuses the rest', async () => {
    const allowed = await call('/rooms', { method: 'POST', headers: { Origin: 'https://roomsnug.example' } })
    expect(allowed.status).toBe(201)
    expect(allowed.headers.get('Access-Control-Allow-Origin')).toBe('https://roomsnug.example')
    const preflight = await call('/rooms', { method: 'OPTIONS', headers: { Origin: 'capacitor://localhost' } })
    expect(preflight.status).toBe(204)
    expect(preflight.headers.get('Access-Control-Allow-Methods')).toContain('POST')
    const refused = await call('/rooms', { method: 'POST', headers: { Origin: 'https://evil.example' } })
    expect(refused.status).toBe(403)
  })
})

describe('joining a room', () => {
  it('refuses a wrong token, a missing room and a page from the wrong origin', async () => {
    const room = await createRoom()
    const upgrade = { Upgrade: 'websocket' }
    expect((await call(`/rooms/${room.code}/ws?t=wrong`, { headers: upgrade })).status).toBe(403)
    expect((await call(`/rooms/${room.code}/ws`, { headers: upgrade })).status).toBe(403)
    expect((await call(`/rooms/ZZZZZ/ws?t=${room.joinToken}`, { headers: upgrade })).status).toBe(404)
    expect((await call(`/rooms/${room.code}/ws?t=${room.joinToken}`, { headers: { ...upgrade, Origin: 'https://evil.example' } })).status).toBe(403)
    expect((await call(`/rooms/${room.code}/ws?t=${room.joinToken}`)).status).toBe(426)
  })

  it('seats two players and sends both the room', async () => {
    const room = await createRoom()
    const sam = await connect(room.code, room.joinToken)
    const priya = await connect(room.code, room.joinToken)
    sam.send(hello(0, 'Sam'))
    await vi.waitFor(() => expect(sam.messages().some(message => message.t === 'welcome')).toBe(true))
    priya.send(hello(1, 'Priya'))
    await vi.waitFor(() => {
      expect(sam.states().at(-1)?.room.players.map(player => player.name)).toEqual(['Sam', 'Priya'])
      expect(priya.states().at(-1)?.room.players.map(player => player.name)).toEqual(['Sam', 'Priya'])
    })
    const welcome = priya.messages().find(message => message.t === 'welcome')
    expect(welcome?.playerId).toMatch(/^[0-9a-f]{32}$/)
    expect(welcome?.reconnectToken).toMatch(/^[0-9a-f]{32}$/)
    expect(priya.states().at(-1)?.room.you).toBe(welcome?.playerId)
    const summary = await (await call(`/rooms/${room.code}`)).json() as RoomSummary
    expect(summary).toMatchObject({ hostName: 'Sam', players: 2, takenCounters: [0, 1] })
  })

  it('keeps only the hash of a device id', async () => {
    const room = await createRoom()
    const sam = await connect(room.code, room.joinToken)
    sam.send(hello(0, 'Sam'))
    await vi.waitFor(() => expect(sam.states()).not.toHaveLength(0))
    const stored = await runInDurableObject(env.ROOMS.getByName(room.code), (_, state) =>
      [...state.storage.kv.list<unknown>()].map(([, value]) => String(value)).join(''))
    expect(stored).toContain('"name":"Sam"')
    expect(stored).not.toContain('device-0000')
    expect(stored).toMatch(/"deviceHash":"[0-9a-f]{64}"/)
  })

  it('answers the keepalive, drops bad JSON and refuses an oversized frame', async () => {
    const room = await createRoom()
    const sam = await connect(room.code, room.joinToken)
    sam.socket.send('ka')
    await vi.waitFor(() => expect(sam.frames).toContain('ka'))
    sam.socket.send('{not json')
    sam.socket.send(JSON.stringify({ t: 'ping', t0: 'x'.repeat(40_000) }))
    await vi.waitFor(() => expect(sam.messages().at(-1)).toMatchObject({ t: 'error', code: 'bad-message' }))
    sam.send({ t: 'ping', t0: 7 })
    await vi.waitFor(() => expect(sam.messages().at(-1)).toMatchObject({ t: 'pong', t0: 7 }))
    expect(sam.messages()).toHaveLength(2)
  })

  it('remembers who every socket is after the object has slept', async () => {
    const room = await createRoom()
    const sam = await connect(room.code, room.joinToken)
    const priya = await connect(room.code, room.joinToken)
    sam.send(hello(0, 'Sam'))
    await vi.waitFor(() => expect(sam.states()).not.toHaveLength(0))
    priya.send(hello(1, 'Priya'))
    await vi.waitFor(() => expect(priya.states().at(-1)?.room.players).toHaveLength(2))

    // Throws away the object's memory and keeps its sockets, as the platform does when a room goes quiet.
    const stub = env.ROOMS.getByName(room.code)
    const marked = (instance: RoomObject) => (instance as unknown as { marked?: boolean }).marked === true
    await runInDurableObject(stub, (instance: RoomObject) => {
      (instance as unknown as { marked?: boolean }).marked = true
    })
    expect(await runInDurableObject(stub, marked)).toBe(true)
    await evictDurableObject(stub)
    expect(await runInDurableObject(stub, marked)).toBe(false)

    // Only the host may change a setting, so this works only if the woken room still knows this socket is Sam.
    sam.send({ t: 'host.settings', extraTime: true })
    await vi.waitFor(() => {
      expect(sam.states().at(-1)?.room.extraTime).toBe(true)
      expect(priya.states().at(-1)?.room.extraTime).toBe(true)
    })
    expect(priya.states().at(-1)?.room.you).toBe(priya.messages().find(message => message.t === 'welcome')?.playerId)
    expect(sam.messages().some(message => message.t === 'error')).toBe(false)
  })

  it('marks a player away when their socket closes, and keeps the seat', async () => {
    const room = await createRoom()
    const sam = await connect(room.code, room.joinToken)
    const priya = await connect(room.code, room.joinToken)
    sam.send(hello(0, 'Sam'))
    await vi.waitFor(() => expect(sam.states()).not.toHaveLength(0))
    priya.send(hello(1, 'Priya'))
    await vi.waitFor(() => expect(sam.states().at(-1)?.room.players).toHaveLength(2))
    priya.socket.close(1000, 'bye')
    await vi.waitFor(() => expect(sam.states().at(-1)?.room.players.map(player => player.status)).toEqual(['active', 'away']))
  })
})

describe('sockets that never say hello', () => {
  it('closes one once its time to say hello is up, from the alarm, and keeps everyone else', async () => {
    const room = await createRoom()
    const stub = env.ROOMS.getByName(room.code)
    const sam = await connect(room.code, room.joinToken)
    sam.send(hello(0, 'Sam'))
    await vi.waitFor(() => expect(sam.states()).not.toHaveLength(0))
    const silent = await connect(room.code, room.joinToken)
    // The room itself would sleep for hours; the silent socket's deadline is much sooner.
    const alarm = await runInDurableObject(stub, (_, state) => state.storage.getAlarm())
    expect(alarm).toBeLessThanOrEqual(Date.now() + SERVER.room.helloDeadlineMs)

    // Makes the silent socket as old as its deadline, then lets the object sleep and wake on its alarm.
    await runInDurableObject(stub, (_, state) => {
      for (const socket of state.getWebSockets()) {
        const attachment = socket.deserializeAttachment() as { playerId: string | null, spectator: boolean, openedAt: number }
        if (attachment.playerId === null && !attachment.spectator)
          socket.serializeAttachment({ ...attachment, openedAt: attachment.openedAt - SERVER.room.helloDeadlineMs })
      }
    })
    await evictDurableObject(stub)
    expect(await runDurableObjectAlarm(stub)).toBe(true)

    await vi.waitFor(() => expect(silent.closes).toEqual([CLOSE.noHello]))
    expect(sam.closes).toEqual([])
    sam.send({ t: 'host.settings', extraTime: true })
    await vi.waitFor(() => expect(sam.states().at(-1)?.room.extraTime).toBe(true))
  })

  it('lets only so many wait at once, closing the one that has waited longest', async () => {
    const room = await createRoom()
    const silent: Awaited<ReturnType<typeof connect>>[] = []
    for (let index = 0; index < SERVER.room.maxUnnamedSockets; index++)
      silent.push(await connect(room.code, room.joinToken))
    const sam = await connect(room.code, room.joinToken)
    await vi.waitFor(() => expect(silent[0]!.closes).toEqual([CLOSE.noHello]))
    expect(silent.slice(1).flatMap(socket => socket.closes)).toEqual([])
    sam.send(hello(0, 'Sam'))
    await vi.waitFor(() => expect(sam.states().at(-1)?.room.players.map(player => player.name)).toEqual(['Sam']))
    // Sam has said hello, so has stopped waiting: one more silent socket closes nobody.
    await connect(room.code, room.joinToken)
    await new Promise(resolve => setTimeout(resolve, 50))
    expect([...silent.slice(1), sam].flatMap(socket => socket.closes)).toEqual([])
  })

  it('shows the room to only so many big screens', async () => {
    const room = await createRoom()
    const screen = (index: number) => ({ t: 'hello', spectator: true, deviceId: `screen-000${index}` })
    for (let index = 0; index < SERVER.room.maxSpectatorSockets; index++) {
      const watcher = await connect(room.code, room.joinToken)
      watcher.send(screen(index))
      await vi.waitFor(() => expect(watcher.states()).not.toHaveLength(0))
    }
    const extra = await connect(room.code, room.joinToken)
    extra.send(screen(9))
    await vi.waitFor(() => expect(extra.messages().at(-1)).toMatchObject({ t: 'error', code: 'room-full' }))
    expect(extra.states()).toEqual([])
    // Players are not big screens: the room still seats them.
    const sam = await connect(room.code, room.joinToken)
    sam.send(hello(0, 'Sam'))
    await vi.waitFor(() => expect(sam.states()).not.toHaveLength(0))
  })
})

describe('the life of a room', () => {
  it('sets an alarm for when an untouched room should end', async () => {
    const before = Date.now()
    const room = await createRoom()
    const alarm = await runInDurableObject(env.ROOMS.getByName(room.code), (_, state) => state.storage.getAlarm())
    expect(alarm).toBeGreaterThanOrEqual(before + DEFAULT_CONFIG.room.idleEndMs)
    expect(alarm).toBeLessThanOrEqual(Date.now() + DEFAULT_CONFIG.room.idleEndMs)
  })

  it('ends on its alarm once it is too old: tells the players, closes their sockets and deletes everything', async () => {
    const room = await createRoom()
    const stub = env.ROOMS.getByName(room.code)
    const sam = await connect(room.code, room.joinToken)
    sam.send(hello(0, 'Sam'))
    await vi.waitFor(() => expect(sam.states()).not.toHaveLength(0))

    // Ages the saved room past its longest life, then lets the object read it again as it would after sleeping.
    await runInDurableObject(stub, (_, state) => {
      const saved = JSON.parse(state.storage.kv.get<string>('room:0')!) as { room: { createdAt: number } }
      saved.room.createdAt -= DEFAULT_CONFIG.room.maxLifeMs + 1
      state.storage.kv.put('room:0', JSON.stringify(saved))
    })
    await evictDurableObject(stub)
    expect(await runDurableObjectAlarm(stub)).toBe(true)

    await vi.waitFor(() => expect(sam.closes).toEqual([4004]))
    expect(sam.states().at(-1)?.room.status).toBe('ended')
    expect((await call(`/rooms/${room.code}`)).status).toBe(404)
    expect((await call(`/rooms/${room.code}/ws?t=${room.joinToken}`, { headers: { Upgrade: 'websocket' } })).status).toBe(404)
    const left = await runInDurableObject(stub, async (_, state) => ({
      keys: [...state.storage.kv.list()].length,
      alarm: await state.storage.getAlarm(),
    }))
    expect(left).toEqual({ keys: 0, alarm: null })
  })

  it('never gives two rooms the same code', async () => {
    const room = await createRoom()
    const taken = await env.ROOMS.getByName(room.code).create({ code: room.code, joinToken: 'other', seed: 'other', themeId: 'other' })
    expect(taken).toBe(false)
    const summary = await (await call(`/rooms/${room.code}`)).json() as RoomSummary
    expect(summary.joinToken).toBe(room.joinToken)
  })
})

describe('a server with no salt', () => {
  it('refuses every request rather than hash devices with the public development salt', async () => {
    const response = await worker.fetch(new Request(`${BASE}/rooms`, { method: 'POST' }), { ...env, DEVICE_SALT: undefined, ALLOW_DEV_SALT: undefined }, createExecutionContext())
    expect(response.status).toBe(503)
    expect(await response.json()).toEqual({ error: 'not-configured' })
  })

  it('runs on the development salt when `pnpm dev` allows it', async () => {
    const response = await worker.fetch(new Request(`${BASE}/rooms/BCDFG`, { headers: { 'CF-Connecting-IP': freshIp() } }), { ...env, DEVICE_SALT: undefined, ALLOW_DEV_SALT: '1' }, createExecutionContext())
    expect(response.status).toBe(404)
  })
})
