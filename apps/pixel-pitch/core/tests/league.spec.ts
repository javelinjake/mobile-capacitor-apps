import type { Fielded, LeagueState, LineupForMatch } from '../src'
import { createRng } from '@ld/utils/random/rng'
import { describe, expect, it } from 'vitest'
import { alignTable, amendLeague, backfillTable, DEFAULT_CONFIG, emptyTable, FORMATIONS, gapBefore, generateRivals, grandTitles, leagueLabel, leagueName, leagueTable, newLeagueState, playDueFixtures, playRound, pointsOf, promotionEta, promotionGate, tierRating, topLeagueTier, upcomingFixtures } from '../src'

// Matches the full interval apart from the start; the quick opening has its own tests.
const config = { ...DEFAULT_CONFIG, league: { ...DEFAULT_CONFIG.league, openingGapsMinutes: [] } }
const HOUR = 60 * 60 * 1000
const T0 = Date.UTC(2026, 10, 8, 12)

function squad(rating: number): LineupForMatch {
  return {
    formation: '2-2',
    players: FORMATIONS['2-2'].roles.map((role, index): Fielded => ({ position: role, rating, nation: index % 4 })),
  }
}
const average = squad(60)
const strong = squad(99)
const empty: LineupForMatch = { formation: '2-2', players: [null, null, null, null, null] }

const play = (league: LeagueState, lineup: LineupForMatch, now: number, clubId = 'club-1') => playDueFixtures({ league, lineup, clubId, config, now })

describe('the ladder', () => {
  it('names the tiers Park League 3 to 1, Floodlit League 3 to 1, Stadium League 5 to 1, then the Grand League', () => {
    const names = Array.from({ length: 12 }, (_, index) => leagueLabel(index + 1, config).name)
    expect(names).toEqual(['Park League 3', 'Park League 2', 'Park League 1', 'Floodlit League 3', 'Floodlit League 2', 'Floodlit League 1', 'Stadium League 5', 'Stadium League 4', 'Stadium League 3', 'Stadium League 2', 'Stadium League 1', 'Grand League'])
    expect(Array.from({ length: 12 }, (_, index) => leagueLabel(index + 1, config).short)).toEqual(['P3', 'P2', 'P1', 'F3', 'F2', 'F1', 'S5', 'S4', 'S3', 'S2', 'S1', 'G'])
    expect(topLeagueTier(config)).toBe(12)
  })

  it('counts every tier past the first of the Grand League as a title won there', () => {
    expect(leagueLabel(12, config)).toMatchObject({ name: 'Grand League', titles: 0, last: true, division: null })
    expect(leagueLabel(15, config)).toMatchObject({ name: 'Grand League', titles: 3, last: true })
    expect(grandTitles(11, config)).toBe(0)
    expect(grandTitles(13, config)).toBe(1)
  })

  it('takes its names from the config, so a ladder can be renamed or reshaped without a release', () => {
    const custom = { league: { ...config.league, levels: [{ id: 'a', name: 'Sunday League', short: 'SU', tiers: 2 }, { id: 'b', name: 'Top Flight', short: 'TF', tiers: 1 }] } }
    expect([1, 2, 3, 4].map(tier => leagueName(tier, custom))).toEqual(['Sunday League 2', 'Sunday League 1', 'Top Flight', 'Top Flight'])
    expect(leagueLabel(4, custom).titles).toBe(1)
  })

  it('makes rivals 9 rating points stronger with every league', () => {
    expect(tierRating(2, config) - tierRating(1, config)).toBe(9)
    expect(tierRating(5, config) - tierRating(1, config)).toBe(36)
  })
})

describe('rivals', () => {
  it('are five clubs, the same five every time for a tier, with distinct names', () => {
    const rivals = generateRivals(1, config)
    expect(rivals).toHaveLength(5)
    expect(generateRivals(1, config)).toEqual(rivals)
    expect(new Set(rivals.map(rival => rival.name)).size).toBe(5)
  })

  it('spread around the tier\'s rating, strongest and weakest equally far from it', () => {
    const ratings = generateRivals(2, config).map(rival => rival.rating)
    expect(ratings[0]).toBe(tierRating(2, config) - config.league.rivalSpread)
    expect(ratings[4]).toBe(tierRating(2, config) + config.league.rivalSpread)
    expect(ratings[2]).toBe(tierRating(2, config))
  })

  it('get stronger up the ladder', () => {
    const mean = (tier: number) => generateRivals(tier, config).reduce((sum, rival) => sum + rival.att + rival.def, 0)
    expect(mean(2)).toBeGreaterThan(mean(1))
    expect(mean(5)).toBeGreaterThan(mean(4))
  })
})

describe('playing due fixtures', () => {
  const start = newLeagueState(T0, config)

  it('plays nothing before the first kick-off', () => {
    const result = play(start, average, T0 + 2 * HOUR)
    expect(result.results).toEqual([])
    expect(result.league).toEqual(start)
  })

  it('plays one match every three hours, in order, and sets the next kick-off', () => {
    const result = play(start, average, T0 + 10 * HOUR)
    expect(result.results.map(match => match.no)).toEqual([0, 1, 2])
    expect(result.results.map(match => match.kickoffAt)).toEqual([T0 + 3 * HOUR, T0 + 6 * HOUR, T0 + 9 * HOUR])
    expect(result.league.nextKickoffAt).toBe(T0 + 12 * HOUR)
    expect(result.league.fixtureNo).toBe(3)
  })

  it('plays each of the five rivals in turn', () => {
    const rivals = play(start, average, T0 + 15 * 3 * HOUR).results.map(match => match.rival.index)
    expect(rivals.slice(0, 5)).toEqual([0, 1, 2, 3, 4])
    expect(rivals.slice(5, 10)).toEqual([0, 1, 2, 3, 4])
  })

  it('pays something for every result: 3, 2 or 1 point, and 250 coins for a loss', () => {
    const results = play(start, average, T0 + 56 * 3 * HOUR).results
    for (const match of results) {
      expect(match.points).toBe(match.result === 'win' ? 3 : match.result === 'draw' ? 1 : 0)
      expect(match.coins).toBe(match.result === 'win' ? 600 : match.result === 'draw' ? 400 : 250)
    }
    expect(new Set(results.map(match => match.result)).size).toBeGreaterThan(1)
  })

  it('adds up the coins and points', () => {
    const result = play(start, average, T0 + 9 * HOUR)
    expect(result.coins).toBe(result.results.reduce((sum, match) => sum + match.coins, 0))
    expect(result.league.points).toBe(result.results.reduce((sum, match) => sum + match.points, 0))
  })

  it('catching up in pieces gives exactly the same results as all at once', () => {
    const rng = createRng('league-invariance')
    for (let run = 0; run < 25; run++) {
      // Below the catch-up cap (56 matches = 168h) nothing is skipped, so the split must not matter.
      const end = T0 + rng.int(1, 165) * HOUR
      const times = Array.from({ length: rng.int(1, 5) }, () => T0 + rng.int(0, end - T0)).sort((a, b) => a - b)

      let league = start
      const pieces = []
      for (const time of [...times, end]) {
        const part = play(league, average, time)
        pieces.push(...part.results)
        league = part.league
      }
      const once = play(start, average, end)

      expect(pieces).toEqual(once.results)
      expect(league).toEqual(once.league)
    }
  })

  it('gives the same results for the same club and different ones for another club', () => {
    const a = play(start, average, T0 + 30 * HOUR, 'club-a').results.map(match => [match.goalsFor, match.goalsAgainst])
    expect(play(start, average, T0 + 30 * HOUR, 'club-a').results.map(match => [match.goalsFor, match.goalsAgainst])).toEqual(a)
    expect(play(start, average, T0 + 30 * HOUR, 'club-b').results.map(match => [match.goalsFor, match.goalsAgainst])).not.toEqual(a)
  })

  it('uses the warm-up bonus for the first match only', () => {
    const result = play({ ...start, warmupBonus: 0.1 }, average, T0 + 9 * HOUR)
    expect(result.results.map(match => match.warmupBonus)).toEqual([0.1, 0, 0])
    expect(result.league.warmupBonus).toBe(0)
  })
})

describe('promotion', () => {
  it('moves up at the gate, starts the new league on 0, and meets the new league\'s rivals', () => {
    const result = play(newLeagueState(T0, config), strong, T0 + 56 * 3 * HOUR)
    const promotion = result.results.find(match => match.promotedTo)
    expect(promotion).toBeDefined()
    expect(promotion!.promotedTo).toBe(2)
    const index = result.results.indexOf(promotion!)
    expect(result.results.slice(0, index + 1).reduce((sum, match) => sum + match.points, 0)).toBeGreaterThanOrEqual(promotionGate(1, config))
    expect(result.results[index + 1].tier).toBe(2)
    expect(result.results[index + 1].rival.rating).toBeGreaterThan(result.results[index].rival.rating - config.league.rivalSpread * 2 - 1)
    expect(result.league.tier).toBeGreaterThan(1)
  })

  it('asks more points of each league than the one below, and keeps climbing in Prestige', () => {
    const gates = [1, 2, 3, 4, 5, 6, 7].map(tier => promotionGate(tier, config))
    expect(gates).toEqual([30, 65, 80, 100, 125, 145, 165])
  })

  it('does not promote one point short of the gate, and does at it', () => {
    const second = { ...newLeagueState(T0, config), tier: 2 }
    const result = play({ ...second, points: 62 }, strong, T0 + 3 * HOUR)
    expect(result.results[0].result).toBe('win')
    expect(result.results[0].promotedTo).toBe(3)
    const short = play({ ...second, points: 61 }, strong, T0 + 3 * HOUR)
    expect(short.results[0].promotedTo).toBeNull()
    expect(short.league.points).toBe(64)
  })

  it('keeps climbing past Floodlit League 2, which was once the top', () => {
    const result = play({ ...newLeagueState(T0, config), tier: 5, points: 123 }, strong, T0 + 30 * HOUR)
    expect(result.results.some(match => match.promotedTo === 6)).toBe(true)
    expect(leagueLabel(result.league.tier, config).name).toBe('Floodlit League 1')
  })
})

describe('no relegation', () => {
  it('never goes back, however badly the team plays, and a loss pays no points but still 250 coins', () => {
    const result = play({ ...newLeagueState(T0, config), tier: 3 }, empty, T0 + 56 * 3 * HOUR)
    expect(result.results.every(match => match.result === 'loss')).toBe(true)
    expect(result.results.every(match => match.points === 0 && match.coins === 250)).toBe(true)
    expect(result.results.every(match => match.tier >= 3)).toBe(true)
    expect(result.league.tier).toBeGreaterThanOrEqual(3)
  })
})

describe('a long absence', () => {
  it('plays only the most recent matches up to the limit and does not pay for the rest', () => {
    const result = play(newLeagueState(T0, config), average, T0 + 30 * 24 * HOUR)
    expect(result.results).toHaveLength(config.league.maxCatchUpMatches)
    expect(result.skipped).toBeGreaterThan(0)
    expect(result.league.nextKickoffAt).toBeGreaterThan(T0 + 30 * 24 * HOUR)
    expect(result.league.nextKickoffAt - (T0 + 30 * 24 * HOUR)).toBeLessThanOrEqual(3 * HOUR)
    // A match every three hours, and the ramp's four quick ones after the opening run come about two sooner.
    expect(result.league.fixtureNo).toBe(30 * 8 + 2)
  })
})

describe('the table', () => {
  it('has six rows, everyone has played every round, sorted, and the club\'s record is its matches', () => {
    const result = play(newLeagueState(T0, config), average, T0 + 30 * HOUR)
    const table = leagueTable({ league: result.league, clubName: 'Harbour Town', config })
    expect(table).toHaveLength(6)
    const club = table.find(row => row.isClub)!
    expect(club).toMatchObject({ name: 'Harbour Town', points: result.league.points, played: 10 })
    expect(club.won).toBe(result.results.filter(match => match.result === 'win').length)
    expect(club.goalsFor).toBe(result.results.reduce((sum, match) => sum + match.goalsFor, 0))
    expect(table.every(row => row.played === 10)).toBe(true)
    expect(table.map(row => row.points)).toEqual([...table.map(row => row.points)].sort((a, b) => b - a))
    // A rival's record has its matches against the club in it, the other way round.
    const goalsAgainstUs = result.results.reduce((sum, match) => sum + match.goalsAgainst, 0)
    expect(table.filter(row => !row.isClub).reduce((sum, row) => sum + row.goalsFor - row.goalsAgainst, 0)).toBe(goalsAgainstUs - club.goalsFor)
  })

  it('is the same caught up in pieces or all at once', () => {
    const once = play(newLeagueState(T0, config), average, T0 + 40 * HOUR)
    const half = play(newLeagueState(T0, config), average, T0 + 20 * HOUR)
    const pieces = play(half.league, average, T0 + 40 * HOUR)
    expect(pieces.league.table).toEqual(once.league.table)
  })

  it('starts again in a new tier', () => {
    const promoted = play(newLeagueState(T0, config), strong, T0 + 56 * 3 * HOUR)
    expect(promoted.league.tier).toBeGreaterThan(1)
    const since = promoted.league.fixtureNo - promoted.league.tierStartNo!
    expect(leagueTable({ league: promoted.league, clubName: 'Us', config }).every(row => row.played === since)).toBe(true)
  })

  it('says whether each promotion was as champions', () => {
    const promoted = play(newLeagueState(T0, config), strong, T0 + 56 * 3 * HOUR)
    expect(promoted.promotions.length).toBeGreaterThan(0)
    expect(promoted.promotions.map(promotion => promotion.tier)).toEqual(promoted.results.flatMap(match => (match.promotedTo ? [match.promotedTo] : [])))
    // A side rated 99 wins nearly everything: it goes up top every time.
    expect(promoted.promotions.every(promotion => promotion.champion)).toBe(true)
  })

  it('puts stronger rivals higher over a long run', () => {
    const rivals = generateRivals(1, config)
    let table = emptyTable(rivals.length)
    for (let round = 0; round < 400; round++)
      table = playRound(table, { rival: round % rivals.length, goalsFor: 1, goalsAgainst: 1, sides: rivals, seed: ['c', 'table', 1], round, config })
    expect(pointsOf(table.rivals[4], config)).toBeGreaterThan(pointsOf(table.rivals[0], config))
  })

  it('can be rebuilt from the club\'s matches, exactly as it was kept', () => {
    const result = play(newLeagueState(T0, config), average, T0 + 30 * HOUR)
    const { table, ...rest } = result.league
    expect(backfillTable(result.results, rest, 'club-1', config)).toEqual(table)
  })

  it('puts back the points of matches no longer stored, so the club\'s row adds up and everyone has played the same', () => {
    const result = play(newLeagueState(T0, config), average, T0 + 30 * HOUR)
    const { table, ...rest } = result.league
    // A save carried over from before the table was kept: its oldest matches are gone, its points are not.
    const rebuilt = { ...rest, table: backfillTable(result.results.slice(4), rest, 'club-1', config) }
    expect(pointsOf(rebuilt.table.club, config)).toBeLessThan(rest.points)

    const aligned = alignTable(rebuilt, 'club-1', config)
    expect(pointsOf(aligned.table!.club, config)).toBe(rest.points)
    const played = (record: { won: number, drawn: number, lost: number }) => record.won + record.drawn + record.lost
    const club = played(aligned.table!.club)
    expect(aligned.table!.rivals.reduce((sum, record) => sum + played(record), 0)).toBe(club * 5)
    // In the table, the club's goal difference and record now go with its points.
    const row = leagueTable({ league: aligned, clubName: 'Us', config }).find(entry => entry.isClub)!
    expect(row.points).toBe(pointsOf(aligned.table!.club, config))

    // A table that adds up is left alone, so running it again changes nothing.
    expect(alignTable(aligned, 'club-1', config)).toBe(aligned)
    expect(alignTable({ ...rest, table }, 'club-1', config).table).toBe(table)
  })

  it('estimates the time to promotion from the club\'s last ten matches in this league', () => {
    const league = { ...newLeagueState(T0, config), points: 6, fixtureNo: 12, tierStartNo: 0 }
    const match = (no: number, points: number) => ({ no, tier: 1, points }) as never
    // Two points a match over the last ten (the older two do not count), 24 to go: 12 matches, a day and a half.
    const fixtures = [match(0, 0), match(1, 0), ...Array.from({ length: 10 }, (_, index) => match(index + 2, index % 2 === 0 ? 3 : 1))]
    expect(promotionEta({ league, fixtures, config })).toEqual({ left: 24, perMatch: 2, matches: 12, days: 1.5, fromForm: true })
    // Too few matches to go on: a third each of a win, a draw and a loss.
    expect(promotionEta({ league, fixtures: fixtures.slice(-2), config })).toMatchObject({ perMatch: 4 / 3, matches: 18, fromForm: false })
    // A league already won, or form with no points in it, has no estimate.
    expect(promotionEta({ league: { ...league, points: 30 }, fixtures, config })).toBeNull()
    expect(promotionEta({ league, fixtures: [match(9, 0), match(10, 0), match(11, 0)], config })).toBeNull()
    // Matches from another league do not count.
    expect(promotionEta({ league: { ...league, tierStartNo: 10 }, fixtures, config })!.fromForm).toBe(false)
  })

  it('takes a changed result (a Big Chance) and promotes on it, as champions only when top', () => {
    const gate = promotionGate(1, config)
    // The club drew 1-1 with rival 2; both rows have it.
    const drawn = { won: 0, drawn: 1, lost: 0, goalsFor: 1, goalsAgainst: 1 }
    const league = { ...newLeagueState(T0, config), points: gate - 2, table: { club: drawn, rivals: emptyTable(5).rivals.map((record, index) => (index === 2 ? drawn : record)) } }
    const top = amendLeague(league, { rival: 2, before: [1, 1], after: [2, 1], points: 2 }, T0, config)
    expect(top.promotion).toEqual({ tier: 2, at: T0, champion: true })
    expect(top.league).toMatchObject({ tier: 2, points: 0, table: emptyTable(5) })
    const behind = { ...league, table: { ...league.table, rivals: league.table.rivals.map((record, index) => (index === 0 ? { ...record, won: 30 } : record)) } }
    expect(amendLeague(behind, { rival: 2, before: [1, 1], after: [2, 1], points: 2 }, T0, config).promotion).toEqual({ tier: 2, at: T0, champion: false })
    const short = amendLeague({ ...league, points: 0 }, { rival: 2, before: [1, 1], after: [2, 1], points: 2 }, T0, config)
    expect(short.promotion).toBeNull()
    expect(short.league.table!.club).toEqual({ won: 1, drawn: 0, lost: 0, goalsFor: 2, goalsAgainst: 1 })
    expect(short.league.table!.rivals[2]).toEqual({ won: 0, drawn: 0, lost: 1, goalsFor: 1, goalsAgainst: 2 })
  })

  it('lists the next fixtures in turn with their kick-off times', () => {
    const league = newLeagueState(T0, config)
    const next = upcomingFixtures(league, config, 6)
    expect(next.map(entry => entry.no)).toEqual([0, 1, 2, 3, 4, 5])
    expect(next[5].rival).toEqual(next[0].rival)
    expect(next[1].kickoffAt - next[0].kickoffAt).toBe(3 * HOUR)
  })
})

describe('the quick opening', () => {
  const quick = { ...config, league: { ...config.league, openingGapsMinutes: [5, 8, 10] } }
  const MIN = 60_000
  const opening = newLeagueState(T0, quick)
  const playQuick = (league: LeagueState, now: number) => playDueFixtures({ league, lineup: average, clubId: 'club-1', config: quick, now })

  it('plays the first matches minutes apart, then every three hours', () => {
    expect(opening.nextKickoffAt).toBe(T0 + 5 * MIN)
    const result = playQuick(opening, T0 + 23 * MIN + 3 * HOUR)
    expect(result.results.map(match => match.kickoffAt)).toEqual([T0 + 5 * MIN, T0 + 13 * MIN, T0 + 23 * MIN, T0 + 23 * MIN + 3 * HOUR])
    expect(result.league.nextKickoffAt).toBe(T0 + 23 * MIN + 6 * HOUR)
  })

  it('gives the same schedule whether it catches up in pieces or all at once', () => {
    const times = [T0 + 6 * MIN, T0 + 14 * MIN, T0 + 30 * MIN, T0 + 9 * HOUR]
    let league = opening
    const pieces: number[] = []
    for (const now of times) {
      const step = playQuick(league, now)
      league = step.league
      pieces.push(...step.results.map(match => match.kickoffAt))
    }
    const once = playQuick(opening, times.at(-1)!)
    expect(pieces).toEqual(once.results.map(match => match.kickoffAt))
    expect(league).toEqual(once.league)
  })

  it('skips the oldest matches past the limit, opening ones included, and keeps the schedule', () => {
    const limited = { ...quick, league: { ...quick.league, maxCatchUpMatches: 2 } }
    const result = playDueFixtures({ league: opening, lineup: average, clubId: 'club-1', config: limited, now: T0 + 23 * MIN + 3 * HOUR })
    expect(result.skipped).toBe(2)
    expect(result.results.map(match => match.no)).toEqual([2, 3])
    expect(result.results.map(match => match.kickoffAt)).toEqual([T0 + 23 * MIN, T0 + 23 * MIN + 3 * HOUR])
  })
})

describe('the opening run and the ramp', () => {
  const MIN = 60_000
  const run = { ...config, league: { ...config.league, openingGapsMinutes: [5, 8], openingRun: { maxMatches: 6 }, rampGapsMinutes: [15, 30] } }

  it('eases from the opening run into the full interval: opening gaps, the interval, then the ramp', () => {
    const league = newLeagueState(T0, run)
    const gaps = Array.from({ length: 10 }, (_, no) => gapBefore(no, league, run) / MIN)
    expect(gaps).toEqual([5, 8, 180, 180, 180, 180, 15, 30, 180, 180])
  })

  it('starts the ramp straight after the first promotion, inside the run, and plays the matches it brings forward', () => {
    const gated = { ...run, league: { ...run.league, openingRun: { maxMatches: 20 } } }
    // One win short of the gate, with a match due now.
    const league = { ...newLeagueState(T0, gated), points: promotionGate(1, gated) - 3, fixtureNo: 4, nextKickoffAt: T0 }
    const result = playDueFixtures({ league, lineup: strong, clubId: 'club-1', config: gated, now: T0 + 50 * MIN })
    expect(result.results[0].promotedTo).toBe(2)
    expect(result.league.rampFrom).toBe(5)
    // The two quick ones after it were due by now too: 15 and 45 minutes later.
    expect(result.results.map(match => match.kickoffAt)).toEqual([T0, T0 + 15 * MIN, T0 + 45 * MIN])
    expect(result.league.nextKickoffAt).toBe(T0 + 45 * MIN + 3 * HOUR)
  })

  it('keeps the ramp where the run ended when the first promotion comes after it', () => {
    const league = { ...newLeagueState(T0, run), points: promotionGate(1, run) - 3, fixtureNo: 9, nextKickoffAt: T0 }
    const result = playDueFixtures({ league, lineup: strong, clubId: 'club-1', config: run, now: T0 })
    expect(result.results[0].promotedTo).toBe(2)
    expect(result.league.rampFrom).toBe(6)
    expect(result.league.nextKickoffAt).toBe(T0 + 3 * HOUR)
  })
})
