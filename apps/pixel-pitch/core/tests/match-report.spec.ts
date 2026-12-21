import type { FixtureChange, FixtureResult, LineupForMatch, MatchReport, OwnedCard, Player, recentReplays, ReplayFamily, ReplayVariation } from '../src'
import { describe, expect, it } from 'vitest'
import { addHighlights, buildMatchReport, changeFixture, clubRecords, clubSnapshot, commentarySeed, commentate, DEFAULT_CONFIG, eventIds, FAMILY_IDS, fittingVariations, FORMATIONS, freshVariations, LINE_FITS, newLeagueState, pickGoal, planReplay, playDueFixtures, REPLAY_FAMILIES, reportMoments, reviseMatchReport, rivalSnapshot, shirtNumbers, teamSnapshot, VARIATIONS } from '../src'
import { GOALS, MISSES, OWN_GOAL, SAVES } from '../src/commentary-lines'

const config = DEFAULT_CONFIG
const HOUR = 60 * 60 * 1000
const T0 = Date.UTC(2026, 10, 8, 12)
const NAMES = ['Giralda Vance', 'Zafiro Quill', 'Bellavista Rook', 'Thistledown Park', 'Castellan Moor']
const lineup: LineupForMatch = { formation: '2-2', players: FORMATIONS['2-2'].roles.map((role, index) => ({ position: role, rating: 62, nation: index % 4 })), names: NAMES }
const fixtures: FixtureResult[] = playDueFixtures({ league: newLeagueState(T0, config), lineup, clubId: 'club-r', config, now: T0 + 60 * 6 * HOUR }).results

const ours = teamSnapshot({ name: 'Harbour Town', crest: 3, kit: { primary: '#123456', secondary: '#ffffff' }, formation: '2-2', slots: NAMES.map(name => ({ name })) })
const report = (fixture: FixtureResult): MatchReport => buildMatchReport({ id: `league:${fixture.no}`, competition: 'league', fixture, ours, theirs: rivalSnapshot(fixture), config })

const POOLS: Record<ReplayFamily, { setup: readonly string[], outcome: readonly string[] }> = { ...GOALS, ownGoal: OWN_GOAL, ...SAVES, ...MISSES }

describe('replay families', () => {
  it('names 27 families of three variations, each told by a commentary pool', () => {
    expect(FAMILY_IDS).toHaveLength(27)
    for (const family of FAMILY_IDS) {
      expect(Object.keys(REPLAY_FAMILIES[family].variations)).toEqual(VARIATIONS)
      expect(POOLS[family].setup.length).toBeGreaterThan(0)
    }
  })

  it('writes every fit against a line that exists, every pair of lines fits a variation, and every variation is reached', () => {
    const unreached: string[] = []
    for (const family of FAMILY_IDS) {
      const pool = POOLS[family]
      for (const index of Object.keys(LINE_FITS[family].setup ?? {}))
        expect(Number(index)).toBeLessThan(pool.setup.length)
      for (const index of Object.keys(LINE_FITS[family].outcome ?? {}))
        expect(Number(index)).toBeLessThan(pool.outcome.length)
      const reached = new Set<ReplayVariation>()
      pool.setup.forEach((_, setup) => pool.outcome.forEach((_, outcome) => {
        const fits = fittingVariations(family, setup, outcome)
        expect(fits.length).toBeGreaterThan(0)
        fits.forEach(variation => reached.add(variation))
      }))
      unreached.push(...VARIATIONS.filter(variation => !reached.has(variation)).map(variation => `${family} ${variation}`))
    }
    expect(unreached).toEqual([])
  })
})

describe('commentary plays', () => {
  it('gives every chance a family that matches its kind, its lines and who was involved', () => {
    for (const fixture of fixtures) {
      for (const moment of commentate({ clubName: 'Harbour Town', fixture, config, seed: fixture.no })) {
        if (!['goal', 'save', 'miss'].includes(moment.kind)) {
          expect(moment.play).toBeUndefined()
          continue
        }
        const { play, cast } = moment
        expect(REPLAY_FAMILIES[play!.family].finish).toBe(moment.kind)
        const pool = POOLS[play!.family]
        if (play!.setup !== null)
          expect(moment.setup).toContain(pool.setup[play!.setup].split('{')[0])
        expect(FORMATIONS[fixture.formation].roles[moment.side === 'for' ? cast!.p : cast!.gk]).not.toBe(moment.side === 'for' ? 'GK' : undefined)
      }
    }
  })

  it('gives each moment an id no other moment in the match has', () => {
    for (const fixture of fixtures) {
      const ids = commentate({ clubName: 'Harbour Town', fixture, config, seed: fixture.no }).map(moment => moment.id)
      expect(new Set(ids).size).toBe(ids.length)
    }
  })
})

describe('eventIds', () => {
  const fixture = fixtures.find(entry => entry.events.some(event => event.side === 'against' && event.kind === 'goal'))!
  const change = (kind: FixtureChange['kind'], minute: number): FixtureChange => ({ no: fixture.no, kind, minute, goalsFor: fixture.goalsFor + (kind === 'save' ? 0 : 1), goalsAgainst: fixture.goalsAgainst - (kind === 'save' ? 1 : 0), result: 'win', points: 3, coins: fixture.coins, promotedTo: null } as FixtureChange)

  it('keeps every event its id when a conceded goal is saved or a goal is added', () => {
    const before = [...eventIds(fixture.events).values()]
    const conceded = fixture.events.find(event => event.side === 'against' && event.kind === 'goal')!
    expect([...eventIds(changeFixture(fixture, change('save', conceded.minute)).events).values()]).toEqual(before)
    const added = [...eventIds(changeFixture(fixture, change('penalty', 44)).events).values()]
    expect(added).toEqual(expect.arrayContaining(before))
    expect(added).toHaveLength(before.length + 1)
  })
})

describe('planReplay', () => {
  it('plans a replay for every chance that fits its lines, the same every time', () => {
    for (const fixture of fixtures) {
      const moments = commentate({ clubName: 'Harbour Town', fixture, config, seed: commentarySeed(fixture) })
      for (const moment of moments) {
        const replay = planReplay(moment, commentarySeed(fixture))
        if (!moment.play) {
          expect(replay).toBeNull()
          continue
        }
        expect(replay).toEqual(planReplay(moment, commentarySeed(fixture)))
        expect(replay).toMatchObject({ family: moment.play.family, finish: moment.kind, attacking: moment.side, cast: moment.cast })
        expect(fittingVariations(moment.play.family, moment.play.setup, moment.play.outcome)).toContain(replay!.variation)
        for (const value of Object.values(replay!.params))
          expect(Math.abs(value)).toBeLessThanOrEqual(1)
      }
    }
  })

  it('shows a chance the manager played the way their own words tell it', () => {
    const moment = { id: 'for:30:4:goal:chance', minute: 30, kind: 'goal' as const, side: 'for' as const, setup: '', outcome: '', score: [1, 0] as [number, number], play: { family: 'penalty' as const, setup: null, outcome: null, played: 'penalty' as const }, cast: { p: 4, q: 3, d: 1, gk: 0 } }
    expect(planReplay(moment, 's')).toMatchObject({ family: 'penalty', variation: 'A', played: 'penalty' })
  })
})

describe('match reports', () => {
  it('saves the report the app tells, with a replay for every chance', () => {
    for (const fixture of fixtures.slice(0, 20)) {
      const saved = report(fixture)
      const told = commentate({ clubName: 'Harbour Town', fixture, config, seed: commentarySeed(fixture) })
      expect(saved.moments.map(({ replay: _replay, ...moment }) => moment)).toEqual(told)
      expect(saved).toMatchObject({ id: `league:${fixture.no}`, revision: 1, score: [fixture.goalsFor, fixture.goalsAgainst], result: fixture.result })
      expect(saved.moments.filter(moment => moment.play).every(moment => moment.replay)).toBe(true)
    }
  })

  it('marks the chances added to fill a quiet report', () => {
    const quiet = { ...fixtures[0], events: [], goalsFor: 0, goalsAgainst: 0, result: 'draw' as const }
    const fillers = report(quiet).moments.filter(moment => moment.filler)
    expect(fillers.length).toBeGreaterThanOrEqual(config.match.report.minChances)
    expect(fillers.every(moment => moment.id.startsWith('fill:'))).toBe(true)
  })

  it('raises the revision when a played chance changes the result and keeps the replays it left alone', () => {
    const fixture = fixtures.find(entry => entry.events.filter(event => event.side === 'against' && event.kind === 'goal').length > 0 && entry.events.length >= 3)!
    const first = report(fixture)
    const conceded = fixture.events.find(event => event.side === 'against' && event.kind === 'goal')!
    const change: FixtureChange = { no: fixture.no, kind: 'save', minute: conceded.minute, goalsFor: fixture.goalsFor, goalsAgainst: fixture.goalsAgainst - 1, result: fixture.goalsFor > fixture.goalsAgainst - 1 ? 'win' : fixture.goalsFor === fixture.goalsAgainst - 1 ? 'draw' : 'loss', points: 1, coins: fixture.coins, promotedTo: null } as FixtureChange
    const second = reviseMatchReport(first, changeFixture(fixture, change), config)
    expect(second).toMatchObject({ id: first.id, revision: 2, score: [fixture.goalsFor, fixture.goalsAgainst - 1] })
    const saved = second.moments.find(moment => moment.play?.played === 'save')!
    expect(saved.replay).toMatchObject({ finish: 'save', family: 'smother' })
    for (const moment of second.moments) {
      const old = first.moments.find(entry => entry.id === moment.id)
      if (moment.replay && old?.replay && old.replay.family === moment.replay.family && old.replay.finish === moment.replay.finish && fittingVariations(moment.play!.family, moment.play!.setup, moment.play!.outcome).includes(old.replay.variation))
        expect(moment.replay).toEqual(old.replay)
    }
  })
})

describe('team snapshots', () => {
  const player = (id: string, name: string, position: Player['position']): Player => ({ id, name, nation: 0, position, rarity: 'grassroots', rating: 50, sprite: { skin: 1, hairStyle: 2, hairColour: 3 } })
  const players = new Map([player('p1', 'Kai Keeper', 'GK'), player('p2', 'Dee Back', 'DEF'), player('p3', 'Mo Middle', 'MID'), player('p4', 'Fay Forward', 'FWD')].map(entry => [entry.id, entry]))
  const cards: OwnedCard[] = ['p1', 'p2', 'p3', 'p4'].map((playerId, index) => ({ id: `c${index}`, playerId, stars: 2, trained: 1, copies: 0 }))

  it('keeps who played, their rating and look on the day, and leaves a sold card\'s slot empty', () => {
    const roles = FORMATIONS['2-2'].roles
    const lineupIds = roles.map(role => ({ GK: 'c0', DEF: 'c1', MID: 'c2', FWD: 'c3' } as Record<string, string>)[role] ?? null)
    lineupIds[roles.lastIndexOf('DEF')] = 'sold'
    const snapshot = clubSnapshot({ look: { name: 'Harbour Town', crest: 2, kitPrimary: '#000000', kitSecondary: '#ffffff' }, formation: '2-2', lineup: lineupIds, state: { album: { collected: [], claimed: [] } } as never, cards, players: id => players.get(id), config })
    expect(snapshot.players.map(entry => entry.shirt)).toEqual(shirtNumbers('2-2'))
    expect(snapshot.players[roles.indexOf('GK')]).toMatchObject({ name: 'Kai Keeper', playerId: 'p1', shirt: 1, rating: 50 + config.cards.mergeBonus + 1, sprite: { skin: 1, hairStyle: 2, hairColour: 3 } })
    expect(snapshot.players[roles.lastIndexOf('DEF')]).toMatchObject({ name: 'A trialist', playerId: null, rating: null })
    expect(snapshot.kit).toEqual({ primary: '#000000', secondary: '#ffffff' })
  })

  it('gives a rival\'s invented players the same look every time', () => {
    expect(rivalSnapshot(fixtures[0])).toEqual(rivalSnapshot(fixtures[0]))
    expect(rivalSnapshot(fixtures[0]).players.map(entry => entry.name)).toEqual(fixtures[0].squads.theirs)
  })
})

describe('choosing a variation', () => {
  const history = (used: Array<[ReplayFamily, ReplayVariation[]]>, recent: Array<[ReplayFamily, ReplayVariation]> = []) => ({ used: new Map(used), recent: recent.map(([family, variation]) => ({ family, variation })) })

  it('prefers one not used yet in the match, then not one of the last two of its family', () => {
    expect(freshVariations(VARIATIONS, 'tapIn', history([['tapIn', ['A']]]))).toEqual(['B', 'C'])
    expect(freshVariations(VARIATIONS, 'tapIn', history([], [['tapIn', 'B'], ['curler', 'A'], ['tapIn', 'C'], ['tapIn', 'A']]))).toEqual(['A'])
    expect(freshVariations(VARIATIONS, 'tapIn', history([['tapIn', ['A']]], [['tapIn', 'B'], ['tapIn', 'C']]))).toEqual(['B', 'C'])
  })

  it('never picks one the words do not fit, even to avoid a repeat', () => {
    expect(freshVariations(['C'], 'curler', history([['curler', ['C']]], [['curler', 'C']]))).toEqual(['C'])
  })

  it('varies a club\'s replays from match to match, and plans the same match the same way every time', () => {
    const plan = (recent: ReturnType<typeof recentReplays>) => fixtures.reduce<{ recent: ReturnType<typeof recentReplays>, picks: string[] }>((acc, fixture) => {
      const moments = reportMoments(fixture, 'Club', DEFAULT_CONFIG, acc.recent)
      const replays = moments.flatMap(moment => (moment.replay && !moment.filler ? [moment.replay] : []))
      return { recent: [...replays.reverse().map(replay => ({ family: replay.family, variation: replay.variation })), ...acc.recent], picks: [...acc.picks, ...replays.map(replay => `${replay.family}${replay.variation}`)] }
    }, { recent, picks: [] }).picks
    expect(plan([])).toEqual(plan([]))
    // Over the matches, a family seen four times or more shows more than one of its variations.
    const seen = new Map<string, Set<string>>()
    for (const pick of plan([]))
      seen.set(pick.slice(0, -1), (seen.get(pick.slice(0, -1)) ?? new Set()).add(pick.slice(-1)))
    const counts = new Map<string, number>()
    for (const pick of plan([]))
      counts.set(pick.slice(0, -1), (counts.get(pick.slice(0, -1)) ?? 0) + 1)
    for (const [family, count] of counts) {
      if (count >= 4)
        expect(seen.get(family)!.size, family).toBeGreaterThan(1)
    }
  })
})

it('keeps unrelated goal credit and every played save even in crowded reports', () => {
  for (const fixture of fixtures) {
    const first = report(fixture)
    const conceded = fixture.events.find(event => event.side === 'against' && event.kind === 'goal')
    for (const kind of ['save', 'penalty'] as const) {
      if (kind === 'save' && !conceded)
        continue
      const goalsFor = fixture.goalsFor + Number(kind === 'penalty')
      const goalsAgainst = fixture.goalsAgainst - Number(kind === 'save')
      const change = { no: fixture.no, kind, minute: kind === 'save' ? conceded!.minute : 39, goalsFor, goalsAgainst, result: goalsFor > goalsAgainst ? 'win' : goalsFor === goalsAgainst ? 'draw' : 'loss', points: 1, coins: fixture.coins, promotedTo: null } as FixtureChange
      const next = reviseMatchReport(first, changeFixture(fixture, change), config)
      expect(next.moments.some(moment => moment.play?.played === kind)).toBe(true)
      for (const old of first.moments.filter(moment => moment.kind === 'goal')) {
        const current = next.moments.find(moment => moment.id === old.id)!
        if (current.play?.played !== 'save')
          expect(current).toMatchObject({ play: old.play, replay: old.replay, setup: old.setup })
      }
    }
  }
})

it('keeps one personal winner per server week and recomputes records on revision', () => {
  const saved = fixtures.map(report).filter(entry => entry.moments.some(m => m.side === 'for' && m.kind === 'goal' && m.replay && m.play?.family !== 'ownGoal'))
  const games = saved.slice(0, 5).map((entry, index) => ({ ...entry, playedAt: T0 + index, score: [2, 1] as [number, number] }))
  const history = addHighlights(undefined, games, config)
  expect(history.nominees).toHaveLength(3)
  expect(clubRecords(history.recent).best).toBe(5)
  const winner = history.nominees[0]!
  const picked = pickGoal(history, winner.id, T0, config)
  expect(picked.winners[0]?.report.moments).toHaveLength(1)
  expect(() => pickGoal(picked, winner.id, T0, config)).toThrow()
  expect(() => pickGoal(history, winner.id, T0 + 7 * 24 * HOUR, config)).toThrow()
  const corrected = addHighlights(picked, [{ ...games[2]!, revision: 2, score: [0, 1] }], config)
  expect(clubRecords(corrected.recent)).toEqual({ best: 2, unbeaten: 2, margin: 1 })
  expect(corrected.winners).toEqual(picked.winners)
})
