import type { GameKind, GameMessage, GameState } from '../src'
import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG, DRAWING_MESSAGES, GAME_KINDS, gameTick, gameWakeAt, minPlayersFor, moduleOf, RoomError, upgradeRoom, viewFor } from '../src'
import { content, line, Table } from './helpers'

/**
 * What every game must do, whatever its rules. A new game is added to `GAME_KINDS` and these run for it with no
 * extra test code: it starts, it finishes on the clock alone with nobody touching anything, the server always has a
 * future time to wake, a tick that changes nothing returns the very same game (so the room is not sent or saved for
 * nothing), a pause does not lose a phase, it survives being saved, a watcher sees no more than a player who arrived
 * late, and a drawing reported in one game never hides one in the next.
 */

const config = DEFAULT_CONFIG
const ctx = { now: 0, config, content }

function begin(kind: GameKind, players: number) {
  const table = new Table(players)
  table.send(0, { t: 'host.start', game: kind })
  return table
}

/** Runs a game on the clock alone, checking as it goes. Returns the table at the results. */
function runToResults(table: Table, check: (table: Table) => void = () => {}) {
  for (let step = 0; step < 4_000 && table.room.game?.phase !== 'results'; step++) {
    table.wait(1_000)
    check(table)
  }
  return table
}

/** Every string anywhere in a game, so the test can ask the game which of them name a drawing. */
function stringsIn(value: unknown, found = new Set<string>()): Set<string> {
  if (typeof value === 'string')
    found.add(value)
  else if (Array.isArray(value))
    value.forEach(item => stringsIn(item, found))
  else if (value && typeof value === 'object')
    Object.values(value).forEach(item => stringsIn(item, found))
  return found
}

/** The keys every drawing in the game would be reported under. */
function reportKeys(table: Table): string[] {
  const game = table.room.game
  const reportable = game && moduleOf(game.kind).reportable
  if (!game || !reportable)
    return []
  return [...stringsIn(game)].flatMap(id => reportable(game, table.room, id)?.key ?? [])
}

/** Every player hands in whatever drawing is asked of them now. A game that is not asking refuses, which is fine. */
function drawWhatIsAsked(table: Table) {
  const game = table.room.game as (GameState & { round?: number }) | null
  if (!game)
    return
  for (const playerId of game.players) {
    const view = viewFor(table.room, playerId, config).game
    const chainId = view && 'yourChain' in view ? view.yourChain?.id : undefined
    for (const t of DRAWING_MESSAGES) {
      try {
        table.send(playerId, { t, round: game.round ?? 0, chainId: chainId ?? 'none', strokes: line() } as GameMessage)
      }
      catch (error) {
        if (!(error instanceof RoomError))
          throw error
      }
    }
  }
}

describe.each(GAME_KINDS.map(kind => [kind]))('every game: %s', (kind) => {
  const min = minPlayersFor(kind, { ...ctx, now: 0 })

  it('refuses to start below its minimum, and starts at it and at a full room', () => {
    if (min > 2)
      expect(() => begin(kind, min - 1)).toThrow(/needs more players/)
    expect(begin(kind, min).room.game?.kind).toBe(kind)
    expect(begin(kind, config.room.maxPlayers).room.game?.players).toHaveLength(config.room.maxPlayers)
  })

  it('reaches its results on the clock alone, always with a future time to wake', () => {
    const table = runToResults(begin(kind, Math.max(min, 4)), (current) => {
      const game = current.room.game!
      if (game.phase !== 'results')
        expect(gameWakeAt(game, current.ctx)).toBeGreaterThan(current.now)
    })
    expect(table.room.game?.phase).toBe('results')
    expect(table.room.gamesPlayed).toBe(1)
  })

  it('returns the identical game from a tick at the same now', () => {
    runToResults(begin(kind, Math.max(min, 4)), (current) => {
      if (current.room.status !== 'playing')
        return
      const ticked = gameTick(current.room, current.ctx)
      expect(ticked.game).toBe(current.room.game)
      expect(ticked).toBe(current.room)
    })
  })

  it.runIf(moduleOf(kind).reportable)('never reuses a report key from one game in the next', () => {
    const table = begin(kind, Math.max(min, 3))
    const first = new Set<string>()
    runToResults(table, (current) => {
      drawWhatIsAsked(current)
      reportKeys(current).forEach(key => first.add(key))
    })
    expect(first.size).toBeGreaterThan(0)
    table.send(0, { t: 'host.start', game: kind })
    const second = new Set<string>()
    runToResults(table, (current) => {
      drawWhatIsAsked(current)
      reportKeys(current).forEach(key => second.add(key))
    })
    expect(second.size).toBeGreaterThan(0)
    expect([...second].filter(key => first.has(key))).toEqual([])
  })

  it('gives the phase on screen its time again after a pause', () => {
    const table = begin(kind, Math.max(min, 3))
    table.wait(config.room.introMs)
    table.send(0, { t: 'host.pause' })
    table.wait(10 * 60_000)
    expect(table.room.status).toBe('paused')
    table.send(0, { t: 'host.resume' })
    expect(gameWakeAt(table.room.game!, table.ctx)).toBeGreaterThan(table.now)
    expect(runToResults(table).room.game?.phase).toBe('results')
  })

  it('survives being saved and loaded at any point', () => {
    const table = begin(kind, Math.max(min, 3))
    runToResults(table, (current) => {
      const copy = upgradeRoom(JSON.parse(JSON.stringify(current.room)))
      expect(copy).toEqual(current.room)
    })
  })

  it('shows a watcher nothing a late arrival cannot see', () => {
    const table = begin(kind, Math.max(min, 3))
    table.join(config.room.maxPlayers - 1)
    const late = `p${config.room.maxPlayers - 1}`
    runToResults(table, (current) => {
      const watcher = viewFor(current.room, null, config).game
      const arrival = viewFor(current.room, late, config).game
      expect(arrival).toEqual(watcher)
    })
  })
})

describe('a saved game this build does not know', () => {
  it('sends the room back to the lobby', () => {
    const table = begin('quiz', 3)
    const saved = { ...table.room, game: { ...table.room.game!, kind: 'from-the-future' } } as unknown as typeof table.room
    const loaded = upgradeRoom(saved)
    expect(loaded).toMatchObject({ status: 'lobby', game: null })
  })
})
