import type { FixtureResult, LineupForMatch, MatchReport, OwnedCard, Player, Position, ReportMoment } from '../src'
import { describe, expect, it } from 'vitest'
import { buildMatchReport, DEFAULT_CONFIG, FORMATIONS, fullTime, matchAdvice, newLeagueState, playDueFixtures, rivalSnapshot, snapshotOdds, teamSnapshot } from '../src'

const config = DEFAULT_CONFIG
const END = config.match.minutes
const HOUR = 60 * 60 * 1000
const T0 = Date.UTC(2026, 10, 8, 12)
const NAMES = ['Ada Reyes', 'Bo Quill', 'Cal Rook', 'Dee Park', 'Eli Moor']
const lineup: LineupForMatch = { formation: '2-2', players: FORMATIONS['2-2'].roles.map((role, index) => ({ position: role, rating: 62, nation: index })), names: NAMES }
const fixture: FixtureResult = playDueFixtures({ league: newLeagueState(T0, config), lineup, clubId: 'club-f', config, now: T0 + 6 * HOUR }).results[0]

// Catalogue footballers p0…p4 in the Box's roles, unless a test moves one.
const ROLES = FORMATIONS['2-2'].roles
function catalogue(positions: readonly Position[] = ROLES, nations = [0, 1, 2, 3, 4]) {
  const players = positions.map((position, index) => ({ id: `p${index}`, name: NAMES[index], nation: nations[index], position, rarity: 'common', rating: 60 }) as unknown as Player)
  const byId = new Map(players.map(player => [player.id, player]))
  return (id: string) => byId.get(id)
}

function base(): MatchReport {
  const ours = teamSnapshot({ name: 'Harbour Town', formation: '2-2', slots: NAMES.map((name, index) => ({ name, playerId: `p${index}`, rating: 62 })), att: 60, def: 60 })
  return buildMatchReport({ id: 'league:0', competition: 'league', fixture, ours, theirs: rivalSnapshot(fixture), config })
}

let made = 0
/** A chance with a replay planned, as a report keeps it. */
function chance(minute: number, kind: 'goal' | 'save' | 'miss', side: 'for' | 'against', score: [number, number], extra: Partial<ReportMoment> = {}): ReportMoment {
  made += 1
  return {
    id: `${side}:${minute}:${made}`,
    minute,
    kind,
    side,
    setup: 'A chance.',
    outcome: 'It happened.',
    score,
    play: { family: kind === 'goal' ? 'tapIn' : kind === 'save' ? 'parried' : 'wide', setup: 0, outcome: 0 },
    cast: { p: 0, q: 1, d: 2, gk: 4 },
    replay: { version: 1, family: 'tapIn', variation: 'A', finish: kind, attacking: side, mirrored: false, cast: { p: 0, q: 1, d: 2, gk: 4 }, seed: 's', params: { a: 0, b: 0, c: 0, d: 0 } },
    ...extra,
  } as ReportMoment
}

function match(score: [number, number], moments: ReportMoment[], extra: Partial<MatchReport> = {}): MatchReport {
  const report = base()
  const result = score[0] > score[1] ? 'win' : score[0] === score[1] ? 'draw' : 'loss'
  const whistle = (kind: 'kickoff' | 'halftime' | 'fulltime', minute: number, at: [number, number]): ReportMoment => ({ id: `${kind}:${minute}`, minute, kind, side: null, setup: kind, outcome: null, score: at, replay: null })
  const half = [...moments].reverse().find(moment => moment.minute <= END / 2)?.score ?? [0, 0]
  return {
    ...report,
    score,
    result,
    odds: { win: 0.45, draw: 0.25, loss: 0.3 },
    moments: [whistle('kickoff', 0, [0, 0]), ...moments.filter(moment => moment.minute <= END / 2), whistle('halftime', END / 2, half), ...moments.filter(moment => moment.minute > END / 2), whistle('fulltime', END, score)],
    ...extra,
  }
}

describe('full time', () => {
  it('reports a late winner and features the winning goal', () => {
    const winner = chance(END - 1, 'goal', 'for', [2, 1])
    const report = match([2, 1], [chance(8, 'goal', 'for', [1, 0]), chance(25, 'goal', 'against', [1, 1]), winner])
    const shown = fullTime(report, config)
    expect(shown.headline.kind).toBe('late-winner')
    expect(shown.featured).toBe(winner)
  })

  it('features the goal that put the club ahead for good, not the last goal', () => {
    const winner = chance(12, 'goal', 'for', [2, 0])
    const report = match([3, 1], [chance(5, 'goal', 'for', [1, 0]), winner, chance(30, 'goal', 'against', [2, 1]), chance(36, 'goal', 'for', [3, 1])])
    expect(fullTime(report, config).featured).toBe(winner)
  })

  it('calls a win from two down a comeback', () => {
    const report = match([3, 2], [chance(4, 'goal', 'against', [0, 1]), chance(9, 'goal', 'against', [0, 2]), chance(15, 'goal', 'for', [1, 2]), chance(22, 'goal', 'for', [2, 2]), chance(30, 'goal', 'for', [3, 2])])
    expect(fullTime(report, config).headline).toEqual({ kind: 'comeback', text: 'Back from two down!' })
  })

  it('features our keeper in a goalless draw, and never a filler', () => {
    const save = chance(31, 'save', 'against', [0, 0])
    const filler = chance(38, 'save', 'against', [0, 0], { filler: true })
    const report = match([0, 0], [chance(12, 'miss', 'for', [0, 0]), save, filler])
    const shown = fullTime(report, config)
    expect(shown.headline.kind).toBe('goalless')
    expect(shown.featured).toBe(save)
    expect(shown.reel).not.toContain(filler)
    expect(shown.timeline.map(entry => entry.id)).not.toContain(filler.id)
  })

  it('features a chance the manager played above every goal', () => {
    const played = chance(20, 'goal', 'for', [1, 0], { play: { family: 'penalty', setup: null, outcome: null, played: 'penalty' } })
    const report = match([2, 0], [played, chance(30, 'goal', 'for', [2, 0])])
    expect(fullTime(report, config).featured).toBe(played)
    expect(fullTime(report, config).timeline.find(entry => entry.id === played.id)?.played).toBe(true)
  })

  it('shows our own late chance in a narrow defeat, and says how close it was', () => {
    const near = chance(END - 2, 'save', 'for', [0, 1])
    const report = match([0, 1], [chance(18, 'goal', 'against', [0, 1]), near])
    const shown = fullTime(report, config)
    expect(shown.featured).toBe(near)
    expect(shown.headline.kind).toBe('so-close')
  })

  it('calls a defeat as favourites an upset without blaming anyone', () => {
    const report = match([0, 2], [chance(10, 'goal', 'against', [0, 1]), chance(20, 'goal', 'against', [0, 2])], { odds: { win: 0.7, draw: 0.2, loss: 0.1 } })
    expect(fullTime(report, config).headline.kind).toBe('upset-loss')
  })

  it('puts promotion, a shoot-out and a Gauntlet rung before the score', () => {
    expect(fullTime(match([1, 0], [chance(10, 'goal', 'for', [1, 0])], { rewards: { coins: 10, points: 3, promotedTo: 1 } }), config).headline.kind).toBe('promoted')
    expect(fullTime(match([1, 1], [chance(10, 'goal', 'for', [1, 0]), chance(20, 'goal', 'against', [1, 1])], { competition: 'cup', advanced: true, decidedBy: 'shootout', shootout: [4, 3] }), config).headline.text).toBe('Through on penalties')
    expect(fullTime(match([0, 1], [chance(10, 'goal', 'against', [0, 1])], { competition: 'gauntlet', advanced: false }), config).headline.kind).toBe('rung-missed')
    expect(fullTime(match([2, 0], [chance(10, 'goal', 'for', [1, 0])], { competition: 'cup', advanced: true }), config, { trophy: true }).headline.kind).toBe('cup-winners')
  })

  it('calls a third defeat in a row a losing run', () => {
    const report = match([0, 1], [chance(10, 'goal', 'against', [0, 1])])
    expect(fullTime(report, config, { form: ['loss', 'loss', 'win'] }).headline.kind).toBe('losing-run')
  })

  it('reels at most five moments, in match order, with the featured one', () => {
    const moments = [chance(3, 'goal', 'for', [1, 0]), chance(6, 'miss', 'against', [1, 0]), chance(9, 'goal', 'for', [2, 0]), chance(14, 'save', 'for', [2, 0]), chance(19, 'goal', 'against', [2, 1]), chance(26, 'goal', 'for', [3, 1]), chance(33, 'save', 'against', [3, 1])]
    const shown = fullTime(match([3, 1], moments), config)
    expect(shown.reel).toHaveLength(5)
    expect(shown.reel.map(moment => moment.minute)).toEqual([...shown.reel.map(moment => moment.minute)].sort((a, b) => a - b))
    expect(shown.reel).toContain(shown.featured)
  })

  it('features nothing when no chance was recorded with a replay', () => {
    const shown = fullTime(match([0, 0], [chance(12, 'miss', 'for', [0, 0], { replay: null })]), config)
    expect(shown.featured).toBeNull()
    expect(shown.reel).toEqual([])
    expect(shown.timeline.map(entry => entry.kind)).toEqual(['miss', 'halftime', 'fulltime'])
  })

  it('keeps the chances before kick-off on a report, from the two sides as saved', () => {
    const report = base()
    expect(report.odds).toEqual(snapshotOdds(report.ours, report.theirs, config, fixture.warmupBonus))
    expect(report.odds!.win + report.odds!.draw + report.odds!.loss).toBeCloseTo(1)
  })
})

describe('the advice at full time', () => {
  const cards: OwnedCard[] = NAMES.map((_, index) => ({ id: `c${index}`, playerId: `p${index}`, stars: 1, trained: 0, copies: 0 }))
  const club = (lineupIds: string[] = cards.map(card => card.id)) => ({ state: { formation: '2-2' as const, lineup: lineupIds, album: { completed: 0 } } as never, cards })
  const loss = () => match([0, 1], [chance(10, 'goal', 'against', [0, 1])])

  it('names starters who played out of position, and suggests a review only while one still is', () => {
    // p0 is a defender playing up front.
    const players = catalogue(['DEF', 'FWD', 'DEF', 'DEF', 'GK'])
    const advice = matchAdvice({ report: loss(), players, config, club: club() })
    expect(advice.observations[0]).toEqual({ kind: 'out-of-position', text: 'Reyes played out of position.' })
    expect(advice.action?.kind).toBe('review-lineup')
    // Without the club now, the observation stands but nothing is suggested about the line-up.
    expect(matchAdvice({ report: loss(), players, config }).action?.kind).not.toBe('review-lineup')
  })

  it('suggests nothing about a line-up that played in position', () => {
    const advice = matchAdvice({ report: loss(), players: catalogue(), config, club: club() })
    expect(advice.observations.map(item => item.kind)).not.toContain('out-of-position')
    expect(advice.action?.kind ?? null).not.toBe('review-lineup')
  })

  it('says a side was stronger before kick-off without blaming a player', () => {
    const report = { ...loss(), odds: { win: 0.2, draw: 0.2, loss: 0.6 } }
    const advice = matchAdvice({ report, players: catalogue(), config })
    expect(advice.observations.map(item => item.kind)).toContain('underdogs')
    expect(advice.observations.every(item => !NAMES.some(name => item.text.includes(name.split(' ')[1])))).toBe(true)
  })

  it('praises what went right in a win and suggests no change', () => {
    const report = match([2, 0], [chance(10, 'goal', 'for', [1, 0]), chance(20, 'goal', 'for', [2, 0])])
    const advice = matchAdvice({ report, players: catalogue(['DEF', 'FWD', 'DEF', 'DEF', 'GK']), config, club: club() })
    expect(advice.observations).toEqual([{ kind: 'scorer', text: 'Reyes scored twice.' }, { kind: 'clean-sheet', text: 'Nothing got past your defence.' }])
    expect(advice.action).toBeNull()
  })

  it('offers the league after promotion, first', () => {
    const report = { ...match([1, 0], [chance(10, 'goal', 'for', [1, 0])]), rewards: { coins: 0, points: 3, promotedTo: 1 } }
    const advice = matchAdvice({ report, players: catalogue(), config })
    expect(advice.observations[0].kind).toBe('promoted')
    expect(advice.action?.kind).toBe('view-league')
  })

  it('suggests a formation only when it previews better against this opponent', () => {
    // Two strong midfielders on the bench: a Box cannot use them, a Diamond can.
    const players = catalogue()
    const mids = [5, 6].map(index => ({ id: `p${index}`, name: `Mid ${index}`, nation: index, position: 'MID', rarity: 'common', rating: 90 }) as unknown as Player)
    const lookup = (id: string) => players(id) ?? mids.find(player => player.id === id)
    const squad = { state: { formation: '2-2' as const, lineup: cards.map(card => card.id), album: { completed: 0 } } as never, cards: [...cards, ...mids.map(player => ({ id: `c-${player.id}`, playerId: player.id, stars: 1, trained: 0, copies: 0 }))] }
    // Against a strong side, where the difference shows.
    const strong = loss()
    const report = { ...strong, theirs: { ...strong.theirs, att: 80, def: 80 } }
    const advice = matchAdvice({ report, players: lookup, config, club: squad })
    expect(advice.observations.find(item => item.kind === 'better-formation')?.text).toMatch(/would do better against/)
    expect(advice.action).toMatchObject({ kind: 'compare-formations' })
    // The five in position in their best formation: nothing to suggest about formations.
    expect(matchAdvice({ report: loss(), players: catalogue(), config, club: club() }).observations.map(item => item.kind)).not.toContain('better-formation')
  })
})
