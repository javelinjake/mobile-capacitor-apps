import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG, nextWakeAt, RoomError, viewFor } from '../src'
import { Table } from './helpers'

const config = DEFAULT_CONFIG

describe('joining', () => {
  it('makes the first player the host and seats up to twelve', () => {
    const table = new Table(12)
    expect(table.room.hostId).toBe('p0')
    expect(() => table.apply({ t: 'join', playerId: 'p12', name: 'Late', counter: 0, color: 0, agreed: true, deviceHash: 'd12' })).toThrow(/room is full/)
  })

  it('needs the box ticked, a clean name and a free counter', () => {
    const table = new Table(1)
    expect(() => table.join(1, { agreed: false })).toThrow(/Tick the box/)
    expect(() => table.join(1, { name: '   ' })).toThrow(/different name/)
    expect(() => table.join(1, { name: 'Thirteen chars' })).toThrow(/different name/)
    expect(() => table.join(1, { name: '<b>Sam</b>' })).toThrow(/different name/)
    expect(() => table.join(1, { name: 'sh1t' })).toThrow(/different name/)
    expect(() => table.join(1, { counter: 0 })).toThrow(/counter was just taken/)
    expect(() => table.join(1, { counter: 12 })).toThrow(RoomError)
    expect(() => table.join(1, { color: 12 })).toThrow(RoomError)
    table.join(1, { name: '  Zoë   B  ' })
    expect(table.room.players[1].name).toBe('Zoë B')
    expect(table.room.players[1].agreedAt).toBe(table.now)
  })

  it('changes nothing for a ping in the lobby, so a quiet room has nothing to save', () => {
    const table = new Table(2)
    const before = table.room
    table.now += 5_000
    table.apply({ t: 'seen', playerId: 'p0' })
    expect(table.room).toBe(before)
    table.send(0, { t: 'host.start', game: 'quiz' })
    const playing = table.room
    table.now += 1_000
    table.apply({ t: 'seen', playerId: 'p0' })
    expect(table.room).not.toBe(playing)
    expect(table.room.players[0].lastSeenAt).toBe(table.now)
  })

  it('seats someone who arrives mid-game at the next lobby', () => {
    const table = new Table(2)
    table.send(0, { t: 'host.start', game: 'quiz' })
    table.join(2)
    expect(table.quiz.players).toEqual(['p0', 'p1'])
    expect(viewFor(table.room, 'p2', config).players.find(player => player.id === 'p2')?.waiting).toBe(true)
    table.send(0, { t: 'host.end' })
    expect(table.room.status).toBe('lobby')
    table.send(0, { t: 'host.start', game: 'quiz' })
    expect(table.quiz.players).toEqual(['p0', 'p1', 'p2'])
  })
})

describe('away players, reconnection and the host', () => {
  it('keeps the seat of a player whose socket closed, and brings them back on rejoin', () => {
    const table = new Table(3)
    table.apply({ t: 'gone', playerId: 'p1' })
    expect(table.room.players[1]).toMatchObject({ status: 'away', counter: 1 })
    expect(() => table.join(3, { counter: 1 })).toThrow(/counter was just taken/)
    table.apply({ t: 'rejoin', playerId: 'p1' })
    expect(table.room.players[1].status).toBe('active')
    expect(() => table.apply({ t: 'rejoin', playerId: 'nobody' })).toThrow(/not in this room/)
  })

  it('marks a player away after 15 seconds without a ping during a game', () => {
    const table = new Table(3)
    table.send(0, { t: 'host.start', game: 'quiz' })
    expect(nextWakeAt(table.room, table.ctx)).toBe(table.now + config.room.introMs)
    table.send(0, { t: 'host.pause' })
    table.now += 10_000
    table.apply({ t: 'seen', playerId: 'p0' })
    table.apply({ t: 'seen', playerId: 'p1' })
    table.now += 5_000
    table.apply({ t: 'tick' })
    // Paused: nobody is marked away for silence, and resuming starts the count again.
    expect(table.room.players.map(player => player.status)).toEqual(['active', 'active', 'active'])
    table.send(0, { t: 'host.resume' })
    table.now += 10_000
    table.apply({ t: 'seen', playerId: 'p0' })
    table.apply({ t: 'seen', playerId: 'p1' })
    table.now += 5_000
    table.apply({ t: 'tick' })
    expect(table.room.players.map(player => player.status)).toEqual(['active', 'active', 'away'])
    // A ping from a player who had only gone quiet brings them back.
    table.apply({ t: 'seen', playerId: 'p2' })
    expect(table.room.players[2].status).toBe('active')
  })

  it('counts any message the room takes as a sign of life, not only a ping', () => {
    const table = new Table(3)
    table.send(0, { t: 'host.start', game: 'tea' })
    table.send(0, { t: 'host.next' })
    table.send(0, { t: 'host.next' })
    expect(table.tea.phase).toBe('ride')
    // p1's pings are lost, but its tea levels keep arriving.
    for (let second = 0; second < 2 * config.room.awayAfterMs / 1000; second++) {
      table.now += 1_000
      table.apply({ t: 'seen', playerId: 'p0' })
      table.apply({ t: 'seen', playerId: 'p2' })
      if (second % 2 === 0)
        table.send(1, { t: 'tea.level', level: 90 })
      table.apply({ t: 'tick' })
    }
    expect(table.room.players[1].status).toBe('active')
    // Gone quiet altogether, then back: the next message taken brings them back, as a ping would.
    table.now += config.room.awayAfterMs
    table.apply({ t: 'seen', playerId: 'p0' })
    table.apply({ t: 'seen', playerId: 'p2' })
    table.apply({ t: 'tick' })
    expect(table.room.players[1].status).toBe('away')
    table.send(1, { t: 'tea.level', level: 80 })
    expect(table.room.players[1].status).toBe('active')
  })

  it('does not count silence in the lobby, where a closed socket is enough', () => {
    const table = new Table(3)
    table.now += 60 * 60 * 1000
    table.apply({ t: 'tick' })
    expect(table.room.players.every(player => player.status === 'active')).toBe(true)
    table.send(0, { t: 'host.start', game: 'quiz' })
    table.apply({ t: 'tick' })
    expect(table.room.status).toBe('playing')
  })

  it('promotes the player connected longest when the host is away for 30 seconds', () => {
    const table = new Table(1)
    table.now += 1_000
    table.join(1)
    table.now += 1_000
    table.join(2)
    table.apply({ t: 'gone', playerId: 'p1' })
    table.now += 1_000
    table.apply({ t: 'rejoin', playerId: 'p1' })
    table.apply({ t: 'gone', playerId: 'p0' })
    expect(nextWakeAt(table.room, table.ctx)).toBe(table.now + config.room.hostPromoteAfterMs)
    table.now += config.room.hostPromoteAfterMs - 1
    table.apply({ t: 'tick' })
    expect(table.room.hostId).toBe('p0')
    table.now += 1
    table.apply({ t: 'tick' })
    // p1 reconnected after p2 joined, so p2 has been connected longest.
    expect(table.room.hostId).toBe('p2')
    expect(table.room.notice).toMatchObject({ kind: 'host', playerId: 'p2' })
  })

  it('moves host rights at once when the host leaves, and by hand from the lobby', () => {
    const table = new Table(3)
    table.send(0, { t: 'host.transfer', playerId: 'p2' })
    expect(table.room.hostId).toBe('p2')
    expect(() => table.send(0, { t: 'host.transfer', playerId: 'p1' })).toThrow(/Only the host/)
    table.send(2, { t: 'leave' })
    expect(table.room.hostId).toBe('p0')
    expect(table.room.players[2].status).toBe('left')
  })

  it('removes a kicked player and keeps their device out of the room', () => {
    const table = new Table(3)
    const effects = table.send(0, { t: 'host.kick', playerId: 'p1' })
    expect(effects).toEqual([{ t: 'kicked', playerId: 'p1' }])
    expect(viewFor(table.room, 'p0', config).players.map(player => player.id)).toEqual(['p0', 'p2'])
    expect(() => table.apply({ t: 'rejoin', playerId: 'p1' })).toThrow(/removed you/)
    expect(() => table.apply({ t: 'join', playerId: 'new', name: 'Fresh', counter: 5, color: 5, agreed: true, deviceHash: 'd1' })).toThrow(/removed you/)
    expect(() => table.send(1, { t: 'host.kick', playerId: 'p2' })).toThrow(RoomError)
  })
})

describe('pausing, timers and the room\'s life', () => {
  it('pauses for the host and restarts the current timer on resume', () => {
    const table = new Table(2)
    table.send(0, { t: 'host.start', game: 'quiz' })
    table.wait(config.room.introMs)
    table.now += 10_000
    table.send(0, { t: 'host.pause' })
    expect(table.room).toMatchObject({ status: 'paused', pausedBy: 'host' })
    expect(() => table.send(1, { t: 'quiz.answer', index: 0, choice: 0, elapsedMs: 0 })).toThrow(RoomError)
    table.now += 60 * 60 * 1000
    table.apply({ t: 'rejoin', playerId: 'p0' })
    table.apply({ t: 'rejoin', playerId: 'p1' })
    expect(table.quiz.phase).toBe('question')
    table.send(0, { t: 'host.resume' })
    expect(table.room.status).toBe('playing')
    expect(table.quiz.deadlineAt).toBe(table.now + config.room.leadMs + config.quiz.answerMs)
  })

  it('pauses itself when fewer than two players are here, and resumes when a second returns', () => {
    const table = new Table(2)
    table.send(0, { t: 'host.start', game: 'quiz' })
    table.apply({ t: 'gone', playerId: 'p1' })
    expect(table.room).toMatchObject({ status: 'paused', pausedBy: 'auto' })
    table.now += 5_000
    table.apply({ t: 'rejoin', playerId: 'p1' })
    expect(table.room.status).toBe('playing')
    expect(table.quiz.deadlineAt).toBe(table.now + config.room.introMs)
  })

  it('multiplies every timer by 1.5 with Extra time', () => {
    const table = new Table(2)
    expect(() => table.send(1, { t: 'host.settings', extraTime: true })).toThrow(/Only the host/)
    table.send(0, { t: 'host.settings', extraTime: true })
    table.send(0, { t: 'host.start', game: 'quiz' })
    expect(table.quiz.deadlineAt - table.now).toBe(config.room.introMs * 1.5)
    table.send(0, { t: 'host.next' })
    expect(table.quiz.deadlineAt - table.quiz.revealAt).toBe(config.quiz.answerMs * 1.5)
  })

  it('goes back to the lobby from results, or plays the same game again', () => {
    const table = new Table(2)
    table.send(0, { t: 'host.start', game: 'penalties' })
    expect(() => table.send(0, { t: 'host.start', game: 'quiz' })).toThrow(RoomError)
    table.wait(10 * 60 * 1000)
    expect(table.penalties.phase).toBe('results')
    table.send(0, { t: 'host.start', game: 'penalties' })
    expect(table.penalties.phase).toBe('intro')
    table.wait(10 * 60 * 1000)
    table.send(0, { t: 'host.next' })
    expect(table.room).toMatchObject({ status: 'lobby', game: null })
  })

  it('ends two hours after its last activity, and 24 hours after it was made at the latest', () => {
    const table = new Table(2)
    expect(nextWakeAt(table.room, table.ctx)).toBe(table.now + config.room.idleEndMs)
    table.now += config.room.idleEndMs - 1
    table.apply({ t: 'tick' })
    expect(table.room.status).toBe('lobby')
    table.now += 1
    table.apply({ t: 'tick' })
    expect(table.room.status).toBe('ended')
    expect(nextWakeAt(table.room, table.ctx)).toBeNull()
    expect(() => table.join(2)).toThrow(/room has ended/)

    const busy = new Table(2)
    for (let hour = 0; hour < 23; hour++) {
      busy.now += 60 * 60 * 1000
      busy.send(0, { t: 'host.settings', extraTime: hour % 2 === 0 })
    }
    expect(busy.room.status).toBe('lobby')
    busy.now += 60 * 60 * 1000
    busy.apply({ t: 'tick' })
    expect(busy.room.status).toBe('ended')
  })
})

describe('packs', () => {
  it('refuses a locked pack on the server, and unlocks it for the room when a buyer claims it', () => {
    const table = new Table(3)
    expect(() => table.send(0, { t: 'host.start', game: 'quiz', packId: 'football' })).toThrow(/pack is locked/)
    table.apply({ t: 'unlock', playerId: 'p1', packIds: ['football', 'starter', 'made-up'] })
    expect(table.room.unlocks).toEqual({ football: 'p1' })
    expect(table.room.notice).toMatchObject({ kind: 'unlock', playerId: 'p1', packId: 'football' })
    // A second buyer keeps their own purchase, but the first claim keeps the credit.
    table.apply({ t: 'unlock', playerId: 'p2', packIds: ['football'] })
    expect(table.room.unlocks).toEqual({ football: 'p1' })
    // The unlock outlives the buyer and a change of host.
    table.send(1, { t: 'leave' })
    table.send(0, { t: 'host.transfer', playerId: 'p2' })
    table.send(2, { t: 'host.start', game: 'quiz', packId: 'football' })
    expect(table.quiz.packId).toBe('football')
  })
})
