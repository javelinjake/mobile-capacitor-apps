import type { Career, FixtureResult, GameConfig, LineupForMatch, MatchReport, OwnedCard, Player } from '../src'
import { describe, expect, it } from 'vitest'
import { buildMatchReport, changeFixture, chooseShirt, creditCareers, DEFAULT_CONFIG, emptyCareer, foldMilestones, FORMATIONS, fullyDeveloped, milestoneWords, newClubState, newLeagueState, playDueFixtures, reportCareerParts, reviseMatchReport, rivalSnapshot, settleCareers, shirtWorn, teamSnapshot, unlockedShirts } from '../src'

const config = DEFAULT_CONFIG
const HOUR = 60 * 60 * 1000
const T0 = Date.UTC(2026, 10, 8, 12)
// In the Box's order: two forwards, two defenders, the keeper.
const IDS = ['p-f1', 'p-f2', 'p-d1', 'p-d2', 'p-gk']
const NAMES = ['Giralda Vance', 'Zafiro Quill', 'Bellavista Rook', 'Thistledown Park', 'Castellan Moor']
const lineup: LineupForMatch = { formation: '2-2', players: FORMATIONS['2-2'].roles.map((role, index) => ({ position: role, rating: 62, nation: index % 4 })), names: NAMES }
const fixtures: FixtureResult[] = playDueFixtures({ league: newLeagueState(T0, config), lineup, clubId: 'club-c', config, now: T0 + 60 * 6 * HOUR }).results
const ours = teamSnapshot({ name: 'Harbour Town', formation: '2-2', slots: NAMES.map((name, index) => ({ name, playerId: IDS[index] })) })
const report = (fixture: FixtureResult, competition: MatchReport['competition'] = 'league'): MatchReport => buildMatchReport({ id: `${competition}:${fixture.no}`, competition, fixture, ours, theirs: rivalSnapshot(fixture), config })
const fresh = (reports: readonly MatchReport[], careers: Record<string, Career> = {}, settings: GameConfig = config) => creditCareers({ careers, reports: reports.map(after => ({ before: null, after })), config: settings })

describe('player careers', () => {
  it('credits each starter an appearance, goals to the scorer\'s slot, saves to the keeper and clean sheets on a shut-out', () => {
    const { careers } = fresh(fixtures.map(fixture => report(fixture)))
    const total = (pick: (career: Career) => number) => IDS.reduce((sum, id) => sum + pick(careers[id] ?? emptyCareer()), 0)
    expect(IDS.every(id => careers[id]!.stats.apps === fixtures.length)).toBe(true)
    const ownGoals = fixtures.map(fixture => report(fixture)).flatMap(saved => saved.moments.filter(moment => moment.kind === 'goal' && moment.side === 'for' && moment.play?.family === 'ownGoal')).length
    expect(total(career => career.stats.goals)).toBe(fixtures.reduce((sum, fixture) => sum + fixture.goalsFor, 0) - ownGoals)
    expect(careers['p-gk']!.stats.saves).toBe(fixtures.reduce((sum, fixture) => sum + fixture.events.filter(event => event.side === 'against' && event.kind === 'save').length, 0))
    expect(careers['p-d1']!.stats.saves).toBe(0)
    expect(careers['p-d1']!.stats.cleanSheets).toBe(fixtures.filter(fixture => fixture.goalsAgainst === 0).length)
    expect(careers['p-d1']!.stats.wins).toBe(fixtures.filter(fixture => fixture.result === 'win').length)
    expect(careers['p-d1']!.first).toBe(Math.min(...fixtures.map(fixture => fixture.kickoffAt)))
  })

  it('keeps friendlies apart from what counts, and credits nobody for an empty slot', () => {
    const friendly = report(fixtures[0]!, 'friendly')
    const parts = reportCareerParts(friendly)
    expect(parts.get('p-f1')).toMatchObject({ stats: { apps: 0, goals: 0 }, friendly: { apps: 1 } })
    const gap = buildMatchReport({ id: 'league:0', competition: 'league', fixture: fixtures[0]!, ours: teamSnapshot({ name: 'Harbour Town', formation: '2-2', slots: [null, ...NAMES.slice(1).map((name, index) => ({ name, playerId: IDS[index + 1] }))] }), theirs: rivalSnapshot(fixtures[0]!), config })
    expect([...reportCareerParts(gap).keys()].sort()).toEqual(IDS.slice(1).sort())
  })

  it('takes a revision\'s earlier version back, keeping one appearance and counting a late goal once', () => {
    const first = report(fixtures[0]!)
    const once = fresh([first])
    const base = fixtures[0]!
    const changed = changeFixture(base, { no: base.no, kind: 'penalty', minute: 61, goalsFor: base.goalsFor + 1, goalsAgainst: base.goalsAgainst, result: base.goalsFor + 1 > base.goalsAgainst ? 'win' : 'draw', points: base.points, coins: base.coins, promotedTo: base.promotedTo })
    const revised = reviseMatchReport(first, changed, config)
    const again = creditCareers({ careers: once.careers, reports: [{ before: first, after: revised }], config })
    const goals = (careers: Record<string, Career>) => IDS.reduce((sum, id) => sum + (careers[id]?.stats.goals ?? 0), 0)
    expect(IDS.every(id => again.careers[id]!.stats.apps === 1)).toBe(true)
    expect(goals(again.careers) - goals(once.careers)).toBe(changed.goalsFor - fixtures[0]!.goalsFor - (revised.moments.filter(moment => moment.play?.family === 'ownGoal' && moment.side === 'for').length - first.moments.filter(moment => moment.play?.family === 'ownGoal' && moment.side === 'for').length))
    // Revising the same version again changes nothing.
    expect(creditCareers({ careers: again.careers, reports: [{ before: revised, after: revised }], config }).careers).toEqual(again.careers)
  })

  it('marks a milestone once, on the match that reached it, and never again', () => {
    const settings: GameConfig = { ...config, matchday: { ...config.matchday, milestones: { ...config.matchday.milestones, apps: [2] } } }
    const reports = fixtures.slice(0, 3).map(fixture => report(fixture))
    const credited = fresh(reports, {}, settings)
    const apps = credited.milestones.filter(milestone => milestone.stat === 'apps')
    expect(apps).toHaveLength(5)
    expect(apps.every(milestone => milestone.count === 2 && milestone.reportId === reports[1]!.id)).toBe(true)
    // Taken back below and brought up again: not news twice.
    const back = creditCareers({ careers: credited.careers, reports: [{ before: reports[2]!, after: reports[2]! }], config: settings })
    expect(back.milestones.filter(milestone => milestone.stat === 'apps')).toEqual([])
  })

  it('folds a catch-up\'s milestones to the highest of each, and says them in words', () => {
    const base = { playerId: 'p', name: 'P', reportId: null }
    expect(foldMilestones([{ ...base, stat: 'goals', count: 10 }, { ...base, stat: 'goals', count: 25 }, { ...base, stat: 'apps', count: 10 }])).toEqual([{ ...base, stat: 'goals', count: 25 }, { ...base, stat: 'apps', count: 10 }])
    expect(milestoneWords({ stat: 'goals', count: 50 })).toBe('50th goal')
    expect(milestoneWords({ stat: 'goals', count: 1 })).toBe('1st goal')
    expect(milestoneWords({ stat: 'apps', count: 1000 })).toBe('1,000 appearances')
    expect(milestoneWords({ stat: 'trophies', count: 1 })).toBe('First trophy')
  })

  it('credits a title to the side that won it, and records milestones on the report and in the news for missed matches', () => {
    const state = { ...newClubState(T0, config), trophies: [{ tier: 2, at: T0, champion: true }], news: { at: T0, since: T0, matches: null, promotions: [], seasonEnd: [], cup: null, comeback: null, chances: 0 } }
    const reports = fixtures.slice(0, 2).map(fixture => report(fixture))
    const settled = settleCareers({ state, trophiesBefore: [], reports: reports.map(after => ({ before: null, after })), missed: new Set([reports[1]!.id]), config })
    expect(IDS.every(id => settled.state.careers[id]!.stats.titles === 1)).toBe(true)
    const trophy = settled.milestones.filter(milestone => milestone.stat === 'trophies')
    expect(trophy.every(milestone => milestone.reportId === reports[1]!.id)).toBe(true)
    expect(settled.reports[1]!.milestones?.length).toBe(trophy.length)
    expect(settled.state.news?.milestones?.filter(milestone => milestone.stat === 'trophies')).toHaveLength(5)
    // Off, nothing is credited.
    const off = settleCareers({ state, trophiesBefore: [], reports: reports.map(after => ({ before: null, after })), missed: new Set(), config: { ...config, matchday: { ...config.matchday, switches: { ...config.matchday.switches, careers: false } } } })
    expect(off.state).toBe(state)
  })
})

describe('fully developed footballers and their shirts', () => {
  const player = { id: 'p-f1', name: 'Thistledown Park', rating: 70, rarity: 'pro', position: 'FWD' } as Player
  const top = (trained: number): OwnedCard => ({ id: 'c1', playerId: 'p-f1', stars: config.cards.maxStars, trained, copies: 0 })
  const cap = config.cards.trainingCap.pro

  it('is fully developed at the top star with no training left, even rated below 99', () => {
    expect(fullyDeveloped(top(cap), player, config)).toBe(true)
    expect(fullyDeveloped(top(cap - 1), player, config)).toBe(false)
    expect(fullyDeveloped({ ...top(cap), stars: config.cards.maxStars - 1 }, player, config)).toBe(false)
  })

  it('unlocks shirts from the career and lets only an earned one be worn', () => {
    const career: Career = { ...emptyCareer(), stats: { ...emptyCareer().stats, apps: 120, goals: 10, titles: 1 } }
    expect(unlockedShirts(top(cap), player, career, config)).toEqual(['gold', 'century', 'champions'])
    expect(unlockedShirts(top(cap - 1), player, career, config)).toEqual([])
    const state = { ...newClubState(T0, config), careers: { 'p-f1': career } }
    const ctx = { state, cards: [top(cap)], catalogue: [player], players: (id: string) => (id === 'p-f1' ? player : undefined), config, clubId: 'c', now: T0 }
    const worn = chooseShirt(ctx, 'p-f1', 'century')
    expect(worn.state.careers['p-f1']!.shirt).toBe('century')
    expect(worn.state.careers['p-f1']!.stats).toEqual(career.stats)
    expect(() => chooseShirt(ctx, 'p-f1', 'legend')).toThrow('not earned')
    expect(() => chooseShirt(ctx, 'p-nobody', 'gold')).toThrow('not in your squad')
    // Sold and signed again at one star, the shirt waits until it is earned again.
    expect(shirtWorn({ ...top(cap), stars: 1 }, player, worn.state.careers['p-f1'], config)).toBeNull()
  })
})
