import type { GauntletView } from '@ld/pixel-pitch-core'
import { DEFAULT_CONFIG, foundClub, gauntletTheme, gauntletWeek, generateCatalogue } from '@ld/pixel-pitch-core'
import { beforeEach, describe, expect, it } from 'vitest'
import { readyList, resetSessionProgress, sessionProgress } from '@/features/game/lib/ready-list'

const config = DEFAULT_CONFIG
const T0 = Date.UTC(2026, 10, 9, 12)
const catalogue = generateCatalogue(config, 'pixel-pitch-catalogue')
const founded = foundClub({ clubId: 'ready-list', now: T0, config, catalogue, players: id => catalogue.find(player => player.id === id) })
type State = typeof founded.state

function game(patch: (state: State) => State = state => state) {
  return { now: T0, club: { id: 1, name: 'Ready FC', crest: 0, kitPrimary: '#fff', kitSecondary: '#000', state: patch(founded.state) }, cards: founded.cards, events: [], fixtures: [] } as never
}

function list(patch?: (state: State) => State, extra: Partial<Parameters<typeof readyList>[0]> = {}) {
  return readyList({ game: game(patch), config, catalogue, now: T0, cups: null, toWatch: null, gauntlet: undefined, ...extra })
}
const keys = (lines: ReturnType<typeof readyList>) => lines.map(line => line.key)
const inGauntletLeague = (state: State): State => ({ ...state, league: { ...state.league, tier: config.gauntlet.openTier } })

beforeEach(resetSessionProgress)

describe('the Ready now list', () => {
  it('leaves out what the club screen takes itself, and lists packs and arcade plays', () => {
    const lines = list()
    expect(keys(lines)).toEqual(['packs', 'arcade'])
    expect(lines.every(line => line.to.startsWith('/'))).toBe(true)
  })

  it('lists a match to watch, a cup tie that can be played, and finished work on the grounds', () => {
    const lines = list(state => ({
      ...state,
      grounds: { ...state.grounds, build: { kind: 'ground', id: 'training', level: 2, readyAt: T0 - 1 }, training: [{ cardId: '1', readyAt: T0 - 1 }, { cardId: '2', readyAt: T0 + 60_000 }] },
    }), { toWatch: 14, cups: { level: { ready: true, left: 1 }, allComers: { ready: false, at: T0 + 1 }, ready: 1 } })
    expect(keys(lines).slice(0, 4)).toEqual(['watch:14', 'cup', 'build:training:2', 'training'])
    expect(lines.map(line => line.label)).toEqual(expect.arrayContaining(['Match 15 to watch', 'Cup tie to play', 'Training Ground done', 'Training session done']))
    expect(lines.find(line => line.key === 'cup')!.to).toBe('/league?tab=cups')
    // A tie with a countdown stays in Coming up.
    expect(keys(lines)).not.toContain('all-comers')
  })

  it('names a match by the number every other screen gives it, the first one included', () => {
    const label = (toWatch: number) => list(undefined, { toWatch }).find(line => line.key === `watch:${toWatch}`)!.label
    expect(label(0)).toBe('Match 1 to watch')
    expect(label(21)).toBe('Match 22 to watch')
    expect(label(-3)).toBe('A match to watch')
  })

  it('always has a Gauntlet line once it is open: the new week, then the furthest rung', () => {
    expect(keys(list())).not.toContain('gauntlet')
    const week = gauntletWeek(T0, config)
    const fresh = list(inGauntletLeague).find(line => line.key === 'gauntlet')!
    expect(fresh.label).toBe(`New Gauntlet week: ${gauntletTheme(week, config).name}`)
    const run = (rung: number) => ({ rung, week }) as never
    const view = { week, ladders: [{ ladder: 'mixed', run: run(9) }, { ladder: 'nations', run: run(14) }, { ladder: 'clubs', run: null }] } as unknown as GauntletView
    const climbing = list(inGauntletLeague, { gauntlet: view }).find(line => line.key === 'gauntlet')!
    expect(climbing).toMatchObject({ label: 'Gauntlet: rung 14 on Nations', to: '/gauntlet/nations', standing: true })
  })

  it('does not take last week\'s cached Gauntlet for this week once Monday has come', () => {
    const week = gauntletWeek(T0, config)
    const lastWeek = { week: week - 1, theme: gauntletTheme(week - 1, config), ladders: [{ ladder: 'mixed', run: { rung: 9, week: week - 1 } }] } as unknown as GauntletView
    const line = list(inGauntletLeague, { gauntlet: lastWeek }).find(entry => entry.key === 'gauntlet')!
    expect(line.label).toBe(`New Gauntlet week: ${gauntletTheme(week, config).name}`)
    expect(gauntletTheme(week, config).name).not.toBe(gauntletTheme(week - 1, config).name)
  })

  it('counts what this visit has done, leaving the Gauntlet out', () => {
    const before = list(inGauntletLeague, { toWatch: 3 })
    const visit = { club: 1, now: T0 }
    expect(sessionProgress(before, visit)).toEqual({ done: 0, total: 3 })
    const after = list(state => ({ ...inGauntletLeague(state), idle: { ...state.idle, shelfPacks: 0 }, starPacks: 0, pendingPack: null }))
    expect(keys(after)).not.toContain('packs')
    expect(sessionProgress(after, visit)).toEqual({ done: 2, total: 3 })
  })

  it('counts nothing as done while the list is still loading what it reads', () => {
    expect(sessionProgress(list(undefined, { toWatch: 3 }), { club: 1, now: T0 })).toEqual({ done: 0, total: 3 })
    // The squad has not loaded: packs and the arcade are missing for now, not done.
    expect(sessionProgress([], { club: 1, now: T0 + 1000, loading: true })).toEqual({ done: 0, total: 3 })
    expect(sessionProgress(list(undefined, { toWatch: 3 }), { club: 1, now: T0 + 2000 })).toEqual({ done: 0, total: 3 })
  })

  it('starts again for another club, and on a return after a gap', () => {
    const lines = list(undefined, { toWatch: 3 })
    sessionProgress(lines, { club: 1, now: T0 })
    expect(sessionProgress(list(), { club: 1, now: T0 + 60_000 })).toEqual({ done: 1, total: 3 })
    // Another account's club on the same phone: its own count, nothing done.
    expect(sessionProgress(list(), { club: 2, now: T0 + 60_000 })).toEqual({ done: 0, total: 2 })
    // Back to club 2 an hour later: a new visit.
    expect(sessionProgress(lines, { club: 2, now: T0 + 60 * 60_000 })).toEqual({ done: 0, total: 3 })
  })
})
