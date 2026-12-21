import type { HostDeps, ServerMessage } from '../src'
import { createRng } from '@ld/utils/random/rng'
import { describe, expect, it } from 'vitest'
import { createRoom, DEFAULT_CONFIG, fullTray, kicksOf, makeRoute, rideTray, roadPush, RoomError, RoomHost, stepTray, teaRanking, upgradeRoom } from '../src'
import { content, NAMES, Table } from './helpers'

const config = DEFAULT_CONFIG
const tea = config.tea

function start(count: number) {
  const table = new Table(count)
  table.send(0, { t: 'host.start', game: 'tea' })
  table.wait(config.room.introMs)
  return table
}

/** Everyone holds their tray, and the bus pulls away after the countdown. */
function ride(count: number) {
  const table = start(count)
  for (let index = 0; index < count; index++)
    table.send(index, { t: 'tea.ready' })
  table.wait(tea.countdownMs)
  return table
}

describe('the tea on the tray', () => {
  it('spills nearly all of it if you never lean, and keeps it if you lean with the road', () => {
    const route = makeRoute(createRng('route'), tea)
    const kicks = kicksOf(route, [], 0, tea.bellKick)
    expect(rideTray(route, kicks, () => 0, tea.rideMs, tea).tea).toBeLessThan(tea.fullCup * 0.2)
    expect(rideTray(route, kicks, at => roadPush(route, at, tea.route.easeMs), tea.rideMs, tea).tea).toBeGreaterThan(tea.fullCup * 0.95)
    // Every phone runs the same steps, so the same leaning gives the same tea.
    const lean = (at: number) => Math.sin(at / 900) * 0.6
    expect(rideTray(route, kicks, lean, tea.rideMs, tea)).toEqual(rideTray(route, kicks, lean, tea.rideMs, tea))
  })

  it('lays the same route for the same roll, and leaves the end of the ride clear', () => {
    const route = makeRoute(createRng('same'), tea)
    expect(makeRoute(createRng('same'), tea)).toEqual(route)
    expect(route.length).toBeGreaterThan(8)
    expect(route.every(event => event.atMs + event.ms < tea.rideMs)).toBe(true)
    expect(new Set(route.map(event => event.kind))).toEqual(new Set(['bend', 'pothole', 'brake']))
  })

  it('kicks the tea when a bell lands, alternating sides, and never lets the cup refill', () => {
    const kicks = kicksOf([], [{ by: 'a', at: 11_000 }, { by: 'b', at: 12_000 }], 10_000, tea.bellKick)
    expect(kicks).toEqual([{ atMs: 1_000, force: tea.bellKick }, { atMs: 2_000, force: -tea.bellKick }])
    let tray = fullTray(tea)
    for (let step = 0; step < 120; step++)
      tray = stepTray(tray, step % 2 ? 1 : -1, 0, step === 0 ? 6 : 0, tea.stepMs, tea.tray)
    expect(tray.tea).toBeLessThan(tea.fullCup)
    expect(Math.abs(tray.slosh)).toBeLessThanOrEqual(tea.tray.maxSlosh)
  })
})

describe('hold my tea', () => {
  it('waits for everyone to hold their tray, then counts the bus away', () => {
    const table = start(3)
    expect(table.tea.phase).toBe('board')
    table.send(0, { t: 'tea.ready' })
    table.send(1, { t: 'tea.ready' })
    expect(table.tea.phase).toBe('board')
    table.send(2, { t: 'tea.ready' })
    expect(table.tea.phase).toBe('ride')
    expect(table.tea.rideStartAt).toBe(table.now + tea.countdownMs)
    expect(table.tea.deadlineAt).toBe(table.tea.rideStartAt + tea.rideMs)
  })

  it('starts without the stragglers when the host says so or the time is up', () => {
    const table = start(3)
    table.send(0, { t: 'host.next' })
    expect(table.tea.phase).toBe('ride')
    const late = start(2)
    late.wait(tea.boardMs)
    expect(late.tea.phase).toBe('ride')
  })

  it('takes tea levels only while riding, and never lets one go back up', () => {
    const table = start(2)
    expect(() => table.send(0, { t: 'tea.level', level: 90 })).toThrow(RoomError)
    table.send(0, { t: 'host.next' })
    table.send(0, { t: 'tea.level', level: 80 })
    table.send(0, { t: 'tea.level', level: 95 })
    expect(table.tea.levels.p0).toBe(80)
    table.send(1, { t: 'tea.level', level: 500 })
    expect(table.tea.levels.p1).toBe(tea.fullCup)
  })

  it('rings each bell once, while the bus is moving, and lands it a moment later', () => {
    const table = start(2)
    table.send(0, { t: 'host.next' })
    expect(() => table.send(0, { t: 'tea.bell' })).toThrow(RoomError)
    table.wait(tea.countdownMs)
    table.send(0, { t: 'tea.bell' })
    expect(table.tea.bells).toEqual([{ by: 'p0', at: table.now + tea.bellDelayMs }])
    expect(() => table.send(0, { t: 'tea.bell' })).toThrow(RoomError)
    table.wait(tea.rideMs - tea.bellCutoffMs + 1_000)
    expect(() => table.send(1, { t: 'tea.bell' })).toThrow(RoomError)
  })

  it('ends after the ride and a moment for the last levels, most tea first, silence counting as spilt', () => {
    const table = ride(3)
    table.send(0, { t: 'tea.level', level: 61.4 })
    table.send(1, { t: 'tea.level', level: 88 })
    table.wait(tea.rideMs)
    expect(table.tea.phase).toBe('ride')
    table.send(0, { t: 'tea.level', level: 55 })
    table.send(1, { t: 'tea.level', level: 88 })
    table.wait(tea.finishGraceMs)
    expect(table.tea.phase).toBe('results')
    expect(table.tea.levels).toEqual({ p0: 55, p1: 88 })
    expect(() => table.send(1, { t: 'tea.level', level: 80 })).toThrow(RoomError)
  })

  it('counts a phone that stopped reporting before the end of the ride as spilt, however full it last said', () => {
    const table = ride(3)
    // p0 says it is full early on, then drops out of the ride.
    table.send(0, { t: 'tea.level', level: tea.fullCup })
    table.wait(tea.rideMs - tea.finishWindowMs - 1_000)
    // p1 and p2 ride to the end, each reporting as it goes (p2's level never changes, and that is fine).
    table.send(1, { t: 'tea.level', level: 40 })
    table.send(2, { t: 'tea.level', level: 30 })
    table.wait(1_000 + tea.finishWindowMs / 2)
    table.send(1, { t: 'tea.level', level: 35 })
    table.send(2, { t: 'tea.level', level: 30 })
    table.wait(tea.finishWindowMs / 2 + tea.finishGraceMs)
    expect(table.tea.phase).toBe('results')
    expect(teaRanking(table.tea)).toEqual([
      { playerId: 'p1', rank: 1, score: 35 },
      { playerId: 'p2', rank: 2, score: 30 },
      { playerId: 'p0', rank: 3, score: 0 },
    ])
  })

  it('keeps every level of a ride saved before report times were kept', () => {
    const table = ride(2)
    table.send(0, { t: 'tea.level', level: 70 })
    const { reportedAt: _, ...old } = table.tea
    const loaded = upgradeRoom({ ...table.room, game: old as typeof table.tea })
    table.room = loaded
    table.wait(tea.rideMs + tea.finishGraceMs)
    expect(teaRanking(table.tea)[0]).toEqual({ playerId: 'p0', rank: 1, score: 70 })
  })

  it('starts the ride again from the stop after a pause, with full cups and every bell unrung', () => {
    const table = ride(2)
    table.send(0, { t: 'tea.level', level: 70 })
    table.send(0, { t: 'tea.bell' })
    table.send(0, { t: 'host.pause' })
    table.wait(20_000)
    table.send(0, { t: 'host.resume' })
    expect(table.tea).toMatchObject({ phase: 'ride', levels: {}, bells: [] })
    expect(table.tea.rideStartAt).toBeGreaterThan(table.now)
  })
})

/** Two phones on a real host, so what each one is sent can be checked. The host has started the ride. */
function hostedRide() {
  const clock = { now: 9_000_000 }
  let ids = 0
  const sent: Record<string, ServerMessage[]> = {}
  const deps: HostDeps = { config, content, now: () => clock.now, randomId: () => `id${ids++}`, send: (id, message) => (sent[id] ??= []).push(message), close: () => {} }
  const host = new RoomHost({ room: createRoom({ code: 'BKTRM', joinToken: 'tok', themeId: 'christmas', seed: 's', now: clock.now }), tokens: {} }, deps)
  for (const index of [0, 1]) {
    host.connect(`c${index}`)
    host.hello(`c${index}`, { t: 'hello', name: NAMES[index], counter: index, agreed: true, deviceId: `device-${index}` }, { deviceHash: `h${index}`, banned: false })
  }
  const send = (index: number, message: unknown) => host.receive(`c${index}`, message, 40)
  send(0, { t: 'host.start', game: 'tea' })
  send(0, { t: 'host.next' })
  send(0, { t: 'host.next' })
  const states = () => sent.c1.filter(message => message.t === 'state')
  return { clock, host, send, sent, states }
}

describe('quiet tea levels', () => {
  it('reach the other phones on the next beat, not on every report', () => {
    const { clock, host, send, states } = hostedRide()
    expect(host.state.room.game?.kind === 'tea' && host.state.room.game.phase).toBe('ride')
    clock.now += tea.countdownMs + 100
    const before = states().length
    send(0, { t: 'tea.level', level: 90 })
    send(0, { t: 'tea.level', level: 85 })
    expect(states().length).toBe(before)
    const beat = host.wakeAt()!
    expect(beat - clock.now).toBeLessThanOrEqual(tea.beatMs)
    clock.now = beat
    host.tick()
    expect(states().length).toBe(before + 1)
    const last = states().at(-1)
    expect(last?.t === 'state' && last.room.game?.kind === 'tea' && last.room.game.levels).toEqual({ [host.state.room.players[0].id]: 85 })
    // A bell is loud: everyone hears it at once.
    send(1, { t: 'tea.bell' })
    expect(states().length).toBe(before + 2)
  })

  it('are sent at once when one ends the ride, since no beat comes after the results', () => {
    const { clock, host, send, states } = hostedRide()
    const game = host.state.room.game
    if (game?.kind !== 'tea')
      throw new Error('no ride')
    while (clock.now < game.deadlineAt + tea.finishGraceMs - 1000) {
      clock.now += 1000
      send(0, { t: 'ping', t0: 0 })
      send(1, { t: 'ping', t0: 0 })
      host.tick()
    }
    // The alarm is a little late, and a last report gets in first and finishes the ride.
    clock.now = game.deadlineAt + tea.finishGraceMs + 20
    send(0, { t: 'tea.level', level: 50 })
    expect(host.state.room.game?.kind === 'tea' && host.state.room.game.phase).toBe('results')
    const last = states().at(-1)
    expect(last?.t === 'state' && last.room.game?.kind === 'tea' && last.room.game.phase).toBe('results')
  })

  it('drop a report that comes too late without telling the player off', () => {
    const { clock, host, send, sent } = hostedRide()
    const game = host.state.room.game
    if (game?.kind !== 'tea')
      throw new Error('no ride')
    while (host.state.room.game?.kind === 'tea' && host.state.room.game.phase === 'ride') {
      clock.now += 1000
      send(0, { t: 'ping', t0: 0 })
      send(1, { t: 'ping', t0: 0 })
      host.tick()
    }
    expect(host.state.room.game?.kind === 'tea' && host.state.room.game.phase).toBe('results')
    send(0, { t: 'tea.level', level: 40 })
    expect(sent.c0.filter(message => message.t === 'error')).toEqual([])
    send(0, { t: 'tea.bell' })
    expect(sent.c0.filter(message => message.t === 'error')).toHaveLength(1)
  })
})
