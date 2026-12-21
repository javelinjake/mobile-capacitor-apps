import type { HostState } from '@ld/roomsnug-core'
import type { KeyValue } from '../../src/snapshot'
import { createRoom } from '@ld/roomsnug-core'
import { describe, expect, it } from 'vitest'
import { loadState, saveState } from '../../src/snapshot'

/** Storage as a Map, counting writes. */
function memory() {
  const map = new Map<string, unknown>()
  let writes = 0
  const kv: KeyValue = {
    get: <T>(key: string) => map.get(key) as T | undefined,
    put: (key, value) => {
      writes++
      map.set(key, value)
    },
    delete: key => map.delete(key),
  }
  return { kv, map, writes: () => writes }
}

function state(name = 'Sam'): HostState {
  return {
    room: { ...createRoom({ code: 'BKTRM', joinToken: 'token', themeId: 'christmas', seed: 'seed', now: 1_000 }), notice: { id: 1, kind: 'host', playerId: name, at: 1_000 } },
    tokens: { p0: 'secret' },
  }
}

describe('saving a room', () => {
  it('finds nothing where nothing was saved, and writes nothing to find out', () => {
    const store = memory()
    expect(loadState(store.kv)).toBeNull()
    expect(store.map.size).toBe(0)
    expect(store.writes()).toBe(0)
  })

  it('loads back exactly what was saved', () => {
    const store = memory()
    saveState(store.kv, state(), 1_000_000)
    expect(loadState(store.kv)).toEqual(state())
    expect(store.map.size).toBe(2)
  })

  it('splits a large room into parts and puts them back together', () => {
    const store = memory()
    const large = state('é'.repeat(500))
    saveState(store.kv, large, 64)
    expect(store.map.size).toBeGreaterThan(8)
    for (const [key, value] of store.map) {
      if (key !== 'room:parts')
        expect((value as string).length).toBeLessThanOrEqual(64)
    }
    expect(loadState(store.kv)).toEqual(large)
  })

  it('leaves no stale parts behind when the room gets smaller', () => {
    const store = memory()
    saveState(store.kv, state('x'.repeat(500)), 64)
    saveState(store.kv, state(), 64)
    expect(loadState(store.kv)).toEqual(state())
    expect(store.map.size).toBe(Math.ceil(JSON.stringify(state()).length / 64) + 1)
  })

  it('writes only the room when the number of parts has not changed', () => {
    const store = memory()
    saveState(store.kv, state(), 1_000_000)
    const before = store.writes()
    saveState(store.kv, state('Priya'), 1_000_000)
    expect(store.writes() - before).toBe(1)
  })
})

describe('a room saved by an older build', () => {
  it('gets the fields newer builds added, so an update mid-game does not break it', () => {
    const store = memory()
    const old = state() as unknown as { room: Record<string, unknown> }
    const { scores: _scores, lastGain: _lastGain, gamesPlayed: _gamesPlayed, ...rest } = old.room
    old.room = { ...rest, players: [{ id: 'p0', name: 'Sam', counter: 0, status: 'active' }] }
    saveState(store.kv, old as unknown as HostState, 1_000_000)
    const loaded = loadState(store.kv)!
    expect(loaded.room.scores).toEqual({})
    expect(loaded.room.gamesPlayed).toBe(0)
    expect(loaded.room.players[0].color).toBe(0)
  })

  it('gives a Doodle Relay vote saved before Done existed an empty Done list', () => {
    const store = memory()
    const old = state() as unknown as { room: Record<string, unknown> }
    old.room = { ...old.room, game: { kind: 'doodle', phase: 'vote', votes: [{}], awardIndex: 0 } }
    saveState(store.kv, old as unknown as HostState, 1_000_000)
    const game = loadState(store.kv)!.room.game
    expect(game?.kind === 'doodle' && game.voteDone).toEqual([])
  })
})
