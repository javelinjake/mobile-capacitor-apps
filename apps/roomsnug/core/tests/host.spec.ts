import type { HostDeps, ServerMessage } from '../src'
import { describe, expect, it } from 'vitest'
import { createRoom, DEFAULT_CONFIG, RoomHost } from '../src'
import { content, NAMES } from './helpers'

function setup() {
  let now = 5_000_000
  let ids = 0
  const sent: Record<string, ServerMessage[]> = {}
  const closed: string[] = []
  const claims: string[] = []
  const deps: HostDeps = {
    config: DEFAULT_CONFIG,
    content,
    now: () => now,
    randomId: () => `id${ids++}`,
    send: (id, message) => (sent[id] ??= []).push(message),
    close: id => closed.push(id),
    onUnlockClaim: (playerId, session) => claims.push(`${playerId}:${session}`),
  }
  const host = new RoomHost({ room: createRoom({ code: 'BKTRM', joinToken: 'tok', themeId: 'christmas', seed: 's', now }), tokens: {} }, deps)
  const join = (index: number) => {
    host.connect(`c${index}`)
    host.hello(`c${index}`, { t: 'hello', name: NAMES[index], counter: index, agreed: true, deviceId: `device-${index}` }, { deviceHash: `h${index}`, banned: false })
    return (sent[`c${index}`].find(message => message.t === 'welcome') as Extract<ServerMessage, { t: 'welcome' }>)
  }
  const last = (id: string) => sent[id]?.at(-1)
  return { host, sent, closed, claims, join, last, advance: (ms: number) => (now += ms) }
}

describe('the room host', () => {
  it('welcomes a player with an id and a reconnect token, then sends everyone the room', () => {
    const { join, last, host } = setup()
    const first = join(0)
    expect(first).toMatchObject({ t: 'welcome', playerId: 'id0', reconnectToken: 'id1' })
    join(1)
    const state = last('c0')
    expect(state?.t === 'state' && state.room.players.map(player => player.name)).toEqual(['Sam', 'Priya'])
    expect(state?.t === 'state' && state.room.you).toBe('id0')
    expect(host.summary()).toMatchObject({ hostName: 'Sam', players: 2, full: false, takenCounters: [0, 1] })
  })

  it('refuses a banned device, a bad join and a wrong reconnect token, with words to show', () => {
    const { host, last } = setup()
    host.connect('x')
    host.hello('x', { t: 'hello', name: 'Beth', counter: 0, agreed: true, deviceId: 'device-x' }, { deviceHash: 'hx', banned: true })
    expect(last('x')).toMatchObject({ t: 'error', code: 'banned' })
    host.hello('x', { t: 'hello', name: 'Beth', counter: 0, agreed: false, deviceId: 'device-x' }, { deviceHash: 'hx', banned: false })
    expect(last('x')).toMatchObject({ t: 'error', code: 'must-agree' })
    host.hello('x', { t: 'hello', playerId: 'id0', reconnectToken: 'guess', deviceId: 'device-x' }, { deviceHash: 'hx', banned: false })
    expect(last('x')).toMatchObject({ t: 'error', code: 'not-in-room' })
    expect(host.connectionOf('x')?.playerId).toBeNull()
  })

  it('refuses a second hello on a socket that already has a seat or is watching', () => {
    const { host, join, last } = setup()
    join(0)
    host.hello('c0', { t: 'hello', name: 'Ghost', counter: 3, agreed: true, deviceId: 'device-0' }, { deviceHash: 'h0', banned: false })
    expect(last('c0')).toMatchObject({ t: 'error', code: 'not-now' })
    expect(host.state.room.players.map(player => player.name)).toEqual(['Sam'])
    expect(host.connectionOf('c0')?.playerId).toBe('id0')
    host.connect('tv')
    host.hello('tv', { t: 'hello', deviceId: 'device-tv', spectator: true }, { deviceHash: 'tv', banned: false })
    host.hello('tv', { t: 'hello', name: 'Ghost', counter: 3, agreed: true, deviceId: 'device-tv' }, { deviceHash: 'tv', banned: false })
    expect(last('tv')).toMatchObject({ t: 'error', code: 'not-now' })
    expect(host.state.room.players).toHaveLength(1)
  })

  it('marks a player away when their last socket closes and brings them back with their token', () => {
    const { host, join } = setup()
    const welcome = join(0)
    join(1)
    host.connect('second-tab')
    host.hello('second-tab', { t: 'hello', playerId: welcome.playerId!, reconnectToken: welcome.reconnectToken!, deviceId: 'device-0' }, { deviceHash: 'h0', banned: false })
    host.disconnect('c0')
    expect(host.state.room.players[0].status).toBe('active')
    host.disconnect('second-tab')
    expect(host.state.room.players[0].status).toBe('away')
    host.connect('back')
    host.hello('back', { t: 'hello', playerId: welcome.playerId!, reconnectToken: welcome.reconnectToken!, deviceId: 'device-0' }, { deviceHash: 'h0', banned: false })
    expect(host.state.room.players[0].status).toBe('active')
  })

  it('lets the big screen watch, and refuses anything it tries to do', () => {
    const { host, join, last } = setup()
    join(0)
    host.connect('tv')
    host.hello('tv', { t: 'hello', deviceId: 'device-tv', spectator: true }, { deviceHash: 'tv', banned: false })
    const state = last('tv')
    expect(state?.t === 'state' && state.room.you).toBeNull()
    expect(host.state.room.players).toHaveLength(1)
    host.receive('tv', { t: 'host.start', game: 'quiz' }, 40)
    expect(last('tv')).toMatchObject({ t: 'error', code: 'not-in-room' })
    join(1)
    expect(last('tv')?.t).toBe('state')
  })

  it('answers pings with the server time, and does not resend the room for them', () => {
    const { host, join, sent } = setup()
    join(0)
    const before = sent.c0.length
    host.receive('c0', { t: 'ping', t0: 42 }, 20)
    expect(sent.c0.slice(before)).toEqual([{ t: 'pong', t0: 42, ts: 5_000_000 }])
  })

  it('drops invalid and oversized messages and slows a flood', () => {
    const { host, join, last, sent, advance } = setup()
    join(0)
    join(1)
    const before = sent.c0.length
    host.receive('c0', { t: 'nonsense' }, 20)
    host.receive('c0', 'host.start', 20)
    expect(sent.c0.length).toBe(before)
    host.receive('c0', { t: 'host.start', game: 'quiz' }, DEFAULT_CONFIG.limits.messageBytes + 1)
    expect(last('c0')).toMatchObject({ t: 'error', code: 'bad-message' })
    host.receive('c0', { t: 'doodle.submit', chainId: 'c', strokes: [] }, DEFAULT_CONFIG.limits.drawingBytes + 1)
    expect(last('c0')).toMatchObject({ t: 'error', code: 'bad-drawing' })
    advance(2_000)
    for (let index = 0; index < DEFAULT_CONFIG.limits.messagesPerSecond; index++)
      host.receive('c1', { t: 'ping', t0: index }, 20)
    host.receive('c1', { t: 'ping', t0: 99 }, 20)
    expect(last('c1')).toMatchObject({ t: 'error', code: 'slow-down' })
    advance(1_001)
    host.receive('c1', { t: 'ping', t0: 100 }, 20)
    expect(last('c1')).toMatchObject({ t: 'pong', t0: 100 })
  })

  it('tells a kicked player and closes their socket', () => {
    const { host, join, last, closed } = setup()
    join(0)
    const guest = join(1)
    host.receive('c0', { t: 'host.kick', playerId: guest.playerId! }, 60)
    expect(last('c1')).toEqual({ t: 'kicked' })
    expect(closed).toEqual(['c1'])
    host.connect('again')
    host.hello('again', { t: 'hello', name: 'Priya', counter: 4, agreed: true, deviceId: 'device-1' }, { deviceHash: 'h1', banned: false })
    expect(last('again')).toMatchObject({ t: 'error', code: 'kicked' })
  })

  it('passes an unlock claim to the server and applies what it finds', () => {
    const { host, join, claims, last } = setup()
    const buyer = join(0)
    host.receive('c0', { t: 'unlock.claim', buyerSession: 'session-token' }, 60)
    expect(claims).toEqual([`${buyer.playerId}:session-token`])
    host.unlock(buyer.playerId!, ['football'])
    const state = last('c0')
    expect(state?.t === 'state' && state.room.unlocks).toEqual({ football: buyer.playerId })
  })

  it('runs a whole quiz from ticks alone and says when to wake next', () => {
    const { host, join, advance, sent } = setup()
    join(0)
    join(1)
    host.receive('c0', { t: 'host.start', game: 'quiz' }, 40)
    for (let guard = 0; guard < 200 && host.state.room.game?.phase !== 'results'; guard++) {
      expect(host.wakeAt()).not.toBeNull()
      advance(5_000)
      host.receive('c0', { t: 'ping', t0: 0 }, 20)
      host.receive('c1', { t: 'ping', t0: 0 }, 20)
      host.tick()
    }
    expect(host.state.room.game?.phase).toBe('results')
    const state = sent.c1.filter(message => message.t === 'state').at(-1)
    expect(state?.room.game?.kind === 'quiz' && state.room.game.ranking).toHaveLength(2)
  })
})
