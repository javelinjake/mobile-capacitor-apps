import type { ClubState, FlowContext } from '../src'
import { describe, expect, it } from 'vitest'
import { clubHonours, DEFAULT_CONFIG, equipProject, FOOTBALLERS, groundDecor, isGameRuleError, newClubState, nextEdition, projectHonours, projectOf, projectPrice, settleCareers, settleProject, startProject, withTeams } from '../src'

const config = DEFAULT_CONFIG
const catalogue = withTeams(FOOTBALLERS, config)
const byId = new Map(catalogue.map(player => [player.id, player]))
const HOUR = 60 * 60 * 1000
const T0 = Date.UTC(2026, 10, 9, 12)
const fullStands = config.stadium.stands.map(stand => stand.cost.length)

function club(overrides: Partial<ClubState> = {}): ClubState {
  const fresh = newClubState(T0, config)
  return {
    ...fresh,
    coins: 2_000_000,
    idle: { ...fresh.idle, stands: fullStands, stadiumCollectedAt: T0 },
    trophies: [{ tier: 2, at: T0 - 9 * HOUR }, { tier: 4, at: T0 - 5 * HOUR, champion: true }],
    ...overrides,
  }
}
const context = (state: ClubState, now = T0): FlowContext => ({ state, cards: [], catalogue, players: id => byId.get(id), config, clubId: 'club-p', now })
function code(run: () => unknown) {
  try {
    run()
    return 'accepted'
  }
  catch (error) {
    return isGameRuleError(error) ? error.code : `other: ${String(error)}`
  }
}
const banner = projectOf('banner', config)!

describe('club projects', () => {
  it('open only when every stand is built in full, and the switch is on', () => {
    const half = club({ idle: { ...club().idle, stands: fullStands.map(level => level - 1) } })
    expect(code(() => startProject(context(half), { projectId: 'banner', honour: 'club:founded', cost: banner.coins }))).toBe('locked')
    const off = { ...config, matchday: { ...config.matchday, switches: { ...config.matchday.switches, projects: false } } }
    expect(code(() => startProject({ ...context(club()), config: off }, { projectId: 'banner', honour: 'club:founded', cost: banner.coins }))).toBe('projects-off')
  })

  it('lists what the club could commemorate: its founding, anniversaries, promotions, titles, cups and long-serving footballers', () => {
    const player = catalogue[0]!
    const state = club({
      league: { ...club().league, fixtureNo: 260 },
      trophies: [...club().trophies, { tier: 4, at: T0 - HOUR, cup: config.cups.levels[0]!.id }],
      careers: { [player.id]: { stats: { apps: 60, goals: 0, saves: 0, cleanSheets: 0, wins: 0, cupApps: 0, gauntletApps: 0, titles: 0, cups: 0 }, friendly: { apps: 0, goals: 0 }, first: T0, last: T0, reached: [] } },
    })
    const refs = clubHonours(state, id => byId.get(id), config).map(honour => honour.ref)
    expect(refs).toEqual(['club:founded', 'club:100', 'club:250', 'promotion:2', 'promotion:4', 'title:4', `cup:${config.cups.levels[0]!.id}:${T0 - HOUR}`, `player:${player.id}`])
    expect(projectHonours(state, projectOf('monument', config)!, id => byId.get(id), config).map(honour => honour.ref)).toEqual(['title:4'])
  })

  it('takes the price shown, builds in its own slot by the server clock, and goes on show when done', () => {
    const started = startProject(context(club()), { projectId: 'banner', honour: 'title:4', cost: banner.coins })
    expect(started.state.coins).toBe(2_000_000 - banner.coins)
    expect(started.state.projects.build).toMatchObject({ projectId: 'banner', edition: 1, readyAt: T0 + banner.hours * HOUR })
    expect(started.state.grounds.build).toBeNull()
    expect(started.ledger).toEqual([{ currency: 'coins', amount: -banner.coins, reason: 'project', ref: 'banner:1' }])
    // One project at a time; a stand or building could still be built beside it.
    expect(code(() => startProject(context(started.state), { projectId: 'plaque', honour: 'title:4', cost: projectOf('plaque', config)!.coins }))).toBe('building')
    expect(settleProject(started.state, T0 + HOUR).finished).toBeNull()
    const done = settleProject(started.state, T0 + banner.hours * HOUR)
    expect(done.finished).toMatchObject({ id: 'banner:1', doneAt: T0 + banner.hours * HOUR })
    expect(done.state.projects.equipped.banner).toBe('banner:1')
    const title = clubHonours(club(), id => byId.get(id), config).find(honour => honour.ref === 'title:4')!.label
    expect(title).toMatch(/champions$/)
    expect(groundDecor(done.state, config)).toEqual([{ projectId: 'banner', edition: 1, label: title }])
  })

  it('refuses a changed price, an honour already commemorated, and too few coins', () => {
    expect(code(() => startProject(context(club()), { projectId: 'banner', honour: 'title:4', cost: 1 }))).toBe('price-changed')
    expect(code(() => startProject(context(club()), { projectId: 'banner', honour: 'nothing', cost: banner.coins }))).toBe('honour')
    expect(code(() => startProject(context(club({ coins: 0 })), { projectId: 'banner', honour: 'title:4', cost: banner.coins }))).toBe('coins')
    const done = settleProject(startProject(context(club()), { projectId: 'banner', honour: 'title:4', cost: banner.coins }).state, T0 + 10 * HOUR).state
    expect(code(() => startProject(context(done, T0 + 10 * HOUR), { projectId: 'banner', honour: 'title:4', cost: projectPrice(banner, 2, config) }))).toBe('honour')
  })

  it('makes each further edition dearer, up to the cap, and puts any built edition back on show for nothing', () => {
    expect([1, 2, 3, 4, 5, 9].map(edition => projectPrice(banner, edition, config))).toEqual([25_000, 37_500, 56_300, 84_400, 100_000, 100_000])
    let state = club()
    let now = T0
    for (const honour of ['club:founded', 'promotion:2']) {
      const edition = nextEdition(state, 'banner')
      state = settleProject(startProject(context(state, now), { projectId: 'banner', honour, cost: projectPrice(banner, edition, config) }).state, now + 3 * HOUR).state
      now += 3 * HOUR
    }
    expect(state.projects.done.map(entry => entry.id)).toEqual(['banner:1', 'banner:2'])
    expect(state.projects.equipped.banner).toBe('banner:2')
    const back = equipProject(context(state, now), { projectId: 'banner', doneId: 'banner:1' })
    expect(back.state.projects.equipped.banner).toBe('banner:1')
    expect(back.state.coins).toBe(state.coins)
    expect(back.ledger).toBeUndefined()
    expect(equipProject(context(state, now), { projectId: 'banner', doneId: null }).state.projects.equipped.banner).toBeUndefined()
    expect(code(() => equipProject(context(state, now), { projectId: 'plaque', doneId: 'banner:1' }))).toBe('not-built')
  })

  it('keeps on a saved report what was on show the day it was first saved, through its revisions', () => {
    const done = settleProject(startProject(context(club()), { projectId: 'banner', honour: 'title:4', cost: banner.coins }).state, T0 + 3 * HOUR).state
    const report = { id: 'league:1' } as never
    // Careers off, so only the decorations are at work on these bare reports.
    const config = { ...DEFAULT_CONFIG, matchday: { ...DEFAULT_CONFIG.matchday, switches: { ...DEFAULT_CONFIG.matchday.switches, careers: false } } }
    const first = settleCareers({ state: done, trophiesBefore: done.trophies, reports: [{ before: null, after: report }], missed: new Set(), config }).reports[0]!
    expect(first.decor).toEqual(groundDecor(done, config))
    const bare = equipProject(context(done), { projectId: 'banner', doneId: null }).state
    const revised = settleCareers({ state: bare, trophiesBefore: bare.trophies, reports: [{ before: first, after: { id: 'league:1' } as never }], missed: new Set(), config }).reports[0]!
    expect(revised.decor).toEqual(first.decor)
  })
})
