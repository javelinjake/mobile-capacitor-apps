import type { ClubState, GauntletView } from '@ld/pixel-pitch-core'
import type { TodoInput } from '@/features/game/lib/todo'
import { dayIndex, DEFAULT_CONFIG, foundClub, gauntletTheme, gauntletWeek, generateCatalogue } from '@ld/pixel-pitch-core'
import { describe, expect, it } from 'vitest'
import { newParts } from '@/features/game/lib/new-parts'
import { questNow } from '@/features/game/lib/quests'
import { todoList } from '@/features/game/lib/todo'

const config = DEFAULT_CONFIG
const HOUR = 3_600_000
const T0 = Date.UTC(2026, 10, 9, 12)
const catalogue = generateCatalogue(config, 'pixel-pitch-catalogue')
const founded = foundClub({ clubId: 'todo', now: T0, config, catalogue, players: id => catalogue.find(player => player.id === id) })
const guided = config.quests.steps.slice(0, config.quests.guidedSteps).map(step => step.id)
type Patch = (state: ClubState) => ClubState
const same: Patch = state => state
/** A club past its first day, so every part of the club screen is there. */
const settled: Patch = state => ({ ...state, quests: { claimed: guided, skipped: false }, cups: { ...state.cups, firstDay: 0 } })
const inGauntletLeague: Patch = state => ({ ...settled(state), league: { ...state.league, tier: config.gauntlet.openTier } })

function game(patch: Patch = same) {
  return { now: T0, club: { id: 1, name: 'To Do FC', crest: 0, kitPrimary: '#fff', kitSecondary: '#000', state: patch(founded.state) }, cards: founded.cards, events: [], fixtures: [] } as never
}

function list(patch: Patch = settled, extra: Partial<TodoInput> = {}) {
  return todoList({ game: game(patch), config, catalogue, now: T0, cups: null, crew: { superGo: null, clashGo: null, chest: false }, toWatch: null, gauntlet: undefined, quest: null, gift: false, met: null, ...extra })
}
const keys = (todos: ReturnType<typeof list>) => todos.map(todo => todo.key)

describe('the To do list', () => {
  it('has every job once, each with a way to do it: a claim on the row or a screen to open', () => {
    const todos = list()
    expect(keys(todos)).toEqual(['streak', 'freePack', 'challenge', 'packs', 'arcade'])
    expect(new Set(keys(todos)).size).toBe(todos.length)
    for (const todo of todos)
      expect(Boolean(todo.to) !== Boolean(todo.claim), todo.key).toBe(true)
  })

  it('never lists the stadium\'s coins: the Collect button above it has them', () => {
    const later = todoList({ game: game(settled), config, catalogue, now: T0 + 5 * HOUR, cups: null, crew: { superGo: null, clashGo: null, chest: false }, toWatch: null, gauntlet: undefined, quest: null, gift: false, met: null })
    expect(later.map(todo => `${todo.title} ${todo.detail}`).join(' ')).not.toMatch(/collect/i)
  })

  it('puts a gift and a finished quest first, then what runs out soonest, then what can wait', () => {
    const quest = questNow(game(state => ({ ...state, packsOpened: 1 })), config)
    expect(quest?.done).toBe(true)
    const soon = { cabinet: 'kick', kickoffAt: T0 + 2 * HOUR, markName: 'Mk I' } as never
    const todos = list(settled, { gift: true, quest, crew: { superGo: soon, clashGo: { cabinet: 'dash', closesAt: T0 + 40 * HOUR }, chest: true } })
    expect(keys(todos)).toEqual(['gift', 'quest:open-pack', 'super', 'streak', 'freePack', 'challenge', 'clash', 'crew-chest', 'packs', 'arcade'])
  })

  it('takes the player\'s midnight and the cups\' UK midnight as the same night, so neither jumps the other', () => {
    const cups = { level: { ready: true, left: 1 }, allComers: { ready: false, at: T0 + 1 }, ready: 1 } as never
    const todos = list(settled, { cups })
    expect(keys(todos).slice(0, 4)).toEqual(['streak', 'freePack', 'cup', 'challenge'])
    expect(todos.find(todo => todo.key === 'cup')!.to).toBe('/league?tab=cups')
    // A tie with a countdown stays in Coming up.
    expect(keys(todos)).not.toContain('all-comers')
  })

  it('leaves out what has a card of its own on screen', () => {
    expect(keys(list(settled, { streakCard: true }))).not.toContain('streak')
    expect(keys(list(settled, { quest: null })).some(key => key.startsWith('quest'))).toBe(false)
  })

  it('names a match by the number every other screen gives it, the first one included', () => {
    const title = (no: number) => list(settled, { toWatch: { no, rival: 'Emberland Rovers' } }).find(todo => todo.key === `watch:${no}`)!.title
    expect(title(0)).toBe('Match 1 is in')
    expect(title(21)).toBe('Match 22 is in')
    expect(title(-3)).toBe('A result is in')
  })

  it('lists finished work on the grounds, and only what has finished', () => {
    const todos = list(state => ({
      ...settled(state),
      grounds: { ...state.grounds, build: { kind: 'ground', id: 'training', level: 2, readyAt: T0 - 1 }, training: [{ cardId: '1', readyAt: T0 - 1 }, { cardId: '2', readyAt: T0 + 60_000 }] },
    }))
    expect(todos.find(todo => todo.key === 'build:training:2')).toMatchObject({ title: 'Training Ground finished', to: '/stadium?tab=grounds' })
    expect(todos.find(todo => todo.key === 'training')!.title).toBe('Training session done')
  })

  it('says a broken streak is at risk, with a choice to make and not a claim', () => {
    const today = dayIndex(T0, config)
    const broken = list(state => ({ ...settled(state), calendar: { ...state.calendar, streak: 4, lastClaimDay: today - 2, strictFrom: 0 } }))
    expect(broken.find(todo => todo.key === 'streak')).toMatchObject({ title: '4-day streak at risk', button: 'See' })
    const claimed = list(state => ({ ...settled(state), calendar: { ...state.calendar, streak: 4, lastClaimDay: today } }))
    expect(keys(claimed)).not.toContain('streak')
  })
})

describe('the Gauntlet in the list', () => {
  const week = gauntletWeek(T0, config)
  const row = (gauntlet?: GauntletView) => list(inGauntletLeague, { gauntlet }).find(todo => todo.key === 'gauntlet')!

  it('is there once it is open: the new week, then the furthest rung', () => {
    expect(keys(list())).not.toContain('gauntlet')
    expect(row()).toMatchObject({ detail: `New week: ${gauntletTheme(week, config).name}`, button: 'Start' })
    const run = (rung: number) => ({ rung, week }) as never
    const view = { week, ladders: [{ ladder: 'mixed', run: run(9) }, { ladder: 'nations', run: run(14) }, { ladder: 'clubs', run: null }] } as unknown as GauntletView
    expect(row(view)).toMatchObject({ detail: 'Rung 14 on Nations', to: '/gauntlet/nations' })
  })

  it('does not take last week\'s cached Gauntlet for this week once Monday has come', () => {
    const lastWeek = { week: week - 1, theme: gauntletTheme(week - 1, config), ladders: [{ ladder: 'mixed', run: { rung: 9, week: week - 1 } }] } as unknown as GauntletView
    expect(row(lastWeek).detail).toBe(`New week: ${gauntletTheme(week, config).name}`)
    expect(gauntletTheme(week, config).name).not.toBe(gauntletTheme(week - 1, config).name)
  })
})

describe('the new parts of the game', () => {
  const rich: Patch = state => ({ ...state, coins: 1_000_000, quests: { claimed: guided, skipped: false } })
  const parts = (patch: Patch) => newParts({ game: game(patch), config, now: T0 }).map(part => part.id)
  const listed = (patch: Patch, met: string[] | null) => list(patch, { met: met && new Set(met) }).filter(todo => todo.isNew).map(todo => todo.isNew)

  it('waits for the first steps, then shows one at a time, each until it has been opened', () => {
    expect(parts(state => ({ ...state, coins: 1_000_000 }))).toEqual([])
    expect(listed(rich, [])).toEqual(['build-physio'])
    expect(listed(rich, ['build-physio'])).toEqual(['transfers'])
    // Hints are off: nothing new is pointed out.
    expect(listed(rich, null)).toEqual([])
  })

  it('shows them when the first steps were skipped', () => {
    expect(parts(state => ({ ...state, quests: { claimed: [], skipped: true } }))).toContain('transfers')
  })

  it('offers a building only when the club can pay for it and nothing else is being built', () => {
    expect(parts(state => ({ ...rich(state), coins: 0 }))).not.toContain('build-physio')
    expect(parts(state => ({ ...rich(state), grounds: { ...state.grounds, build: { kind: 'ground', id: 'training', level: 1, readyAt: T0 + 1 } } }))).not.toContain('build-physio')
  })

  it('never shows crews or the All-Comers Cup before they open', () => {
    expect(parts(rich)).not.toContain('crews')
    expect(parts(rich)).not.toContain('all-comers')
    const open = parts(state => ({ ...rich(state), league: { ...state.league, tier: config.crews.unlockTier } }))
    expect(open).toContain('crews')
  })
})
