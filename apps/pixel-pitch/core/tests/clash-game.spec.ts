import type { ClashEntrant, ClashRecord, FlowContext, MatchResult } from '../src'
import { describe, expect, it } from 'vitest'
import { advanceClash, arcadeClosesAt, clashCabinet, clashFullTime, clashKey, clashResult, clashScore, clashScoreExact, clashTally, clashView, compareClashScores, crewMoment, crewWeek, DEFAULT_CONFIG, duelSchedule, evenSnapshot, finishClashGo, FOOTBALLERS, houseCrew, houseEntrants, houseGoes, isGameRuleError, isHomeCrew, memberDuels, newClubState, perfectTaps, playConfig, standingOf, startClashGo } from '../src'

const config = DEFAULT_CONFIG
// Monday 30 November 2026.
const WEEK = crewWeek(Date.UTC(2026, 10, 30, 12), config)
const at = (weekday: number, hour: number, minute = 0) => crewMoment(WEEK, weekday, hour, config) + minute * 60_000
const DAY = 86_400_000

/** An entrant whose line-up changes at given moments: `[from, rating]`, earliest first. */
function entrant(id: string, ratings: Array<[number, number]>, over: Partial<ClashEntrant> = {}): ClashEntrant {
  return {
    id,
    clubName: `${id} Town`,
    joinedAt: at(0, 0) - 5 * DAY,
    leftAt: null,
    lineupAt: (moment: number) => {
      const found = ratings.filter(([from]) => from <= moment).at(-1)
      return found ? evenSnapshot('1-2-1', found[1]) : null
    },
    ...over,
  }
}

const record = (over: Partial<ClashRecord> = {}): ClashRecord => ({ key: clashKey(WEEK, '1', 'close', '2'), week: WEEK, step: 'close', kind: 'crew', pairedAt: at(0, 0) - DAY, days: {}, goes: { home: {}, away: {} }, ...over })

describe('the pair', () => {
  it('shares one key and one keeper, whichever crew asks', () => {
    expect(clashKey(WEEK, '7', 'close', '12')).toBe(clashKey(WEEK, '12', 'close', '7'))
    expect(isHomeCrew('12', '7')).toBe(true)
    expect(isHomeCrew('7', '12')).toBe(false)
    expect(isHomeCrew('7', null)).toBe(true)
    expect(clashKey(WEEK, '7', 'house', null)).not.toBe(clashKey(WEEK, '8', 'house', null))
  })
})

describe('a duel day', () => {
  const home = [entrant('a', [[0, 90]]), entrant('b', [[0, 80]])]
  const away = [entrant('x', [[0, 88]]), entrant('y', [[0, 70], [at(0, 19), 95], [at(0, 20, 5), 40]])]

  it('is drawn the first time anyone looks that day, from who is there, and not again', () => {
    const before = advanceClash(record(), home, away, at(0, 0) - 1, config)
    expect(before.days).toEqual({})
    const morning = advanceClash(record(), home, away, at(0, 9), config)
    expect(morning.days[0]).toMatchObject({ weekday: 0, drawnAt: at(0, 9), played: null })
    // Best plays best: a (90) v x (88), b (80) v y (70).
    expect(morning.days[0].duels.map(duel => [duel.home, duel.away])).toEqual([['a', 'x'], ['b', 'y']])
    // Someone who joins after the draw plays from tomorrow.
    const late = [...home, entrant('c', [[0, 99]], { joinedAt: at(0, 10) })]
    expect(advanceClash(morning, late, away, at(0, 12), config).days[0].duels).toHaveLength(2)
    expect(advanceClash(morning, late, away, at(1, 9), config).days[1].duels.some(duel => duel.home === 'c')).toBe(true)
  })

  it('plays at kick-off from the line-ups in force then: a change before counts, a change after does not', () => {
    const drawn = advanceClash(record(), home, away, at(0, 9), config)
    const played = advanceClash(drawn, home, away, at(0, 21), config)
    const duel = played.days[0].played!.find(entry => entry.away === 'y')!
    // y went up to 95 at 19:00 (counts) and down to 40 at 20:05 (too late).
    expect(duel.awayScore).toBe(95)
    expect(advanceClash(drawn, home, away, at(1, 9), config).days[0]).toEqual(played.days[0])
    // Written once: looking again changes nothing.
    expect(advanceClash(played, home, away, at(0, 23), config)).toEqual(played)
  })

  it('gives a duel to the other side when its player left after the draw, and drops it when both did', () => {
    const drawn = advanceClash(record(), home, away, at(0, 9), config)
    const gone = [home[0], { ...home[1], leftAt: at(0, 15) }]
    const played = advanceClash(drawn, gone, away, at(0, 21), config)
    // Removing a likely loser before kick-off loses the duel anyway.
    expect(played.days[0].played!.find(duel => duel.home === 'b')).toMatchObject({ away: 'y', goalsHome: 0, goalsAway: config.crews.clash.walkoverGoals, walkover: 'home' })
    expect(memberDuels(played, 'away', ['y'])).toMatchObject({ played: 1, wins: 1 })
    const bothGone = advanceClash(drawn, gone, [away[0], { ...away[1], leftAt: at(0, 16) }], at(0, 21), config)
    expect(bothGone.days[0].played!.map(duel => duel.home)).toEqual(['a'])
  })

  it('seeds every duel with the server\'s secret for the week, so nobody can play one out beforehand', () => {
    const ours = Array.from({ length: 12 }, (_, index) => entrant(`h${index}`, [[0, 80]]))
    const theirs = Array.from({ length: 12 }, (_, index) => entrant(`o${index}`, [[0, 80]]))
    const goals = (salt?: string) => advanceClash(record(), ours, theirs, at(0, 21), config, salt).days[0].played!.map(duel => `${duel.goalsHome}-${duel.goalsAway}`).join(' ')
    expect(goals('week-secret')).toBe(goals('week-secret'))
    expect(goals('week-secret')).not.toBe(goals())
    expect(goals('another-secret')).not.toBe(goals('week-secret'))
  })

  it('draws and plays days nobody looked at, from who was there at their kick-off', () => {
    const wednesday = advanceClash(record(), home, away, at(2, 9), config)
    expect(wednesday.days[0].played).toHaveLength(2)
    expect(wednesday.days[1].played).toHaveLength(2)
    expect(wednesday.days[2]).toMatchObject({ drawnAt: at(2, 9), played: null })
    expect(wednesday.days[0].drawnAt).toBe(at(0, 20))
  })

  it('leaves out the days before a crew was paired', () => {
    const thursday = advanceClash(record({ pairedAt: at(3, 10) }), home, away, at(3, 21), config)
    expect(Object.keys(thursday.days)).toEqual(['3'])
  })
})

describe('the score', () => {
  const home = [entrant('a', [[0, 99]]), entrant('b', [[0, 99]]), entrant('c', [[0, 99]])]
  const away = [entrant('x', [[0, 20]]), entrant('y', [[0, 20]]), entrant('z', [[0, 20]])]

  it('is points per duel times the days played, plus the bonus for each arcade day won', () => {
    const week = advanceClash(record(), home, away, at(2, 21), config)
    const tally = clashTally(week, at(2, 21), config)
    expect(tally.daysPlayed).toBe(3)
    const points = Object.values(week.days).flatMap(day => day.played!).reduce((sum, duel) => sum + (duel.goalsHome > duel.goalsAway ? 3 : duel.goalsHome === duel.goalsAway ? 1 : 0), 0)
    expect(tally.home).toBeCloseTo(Math.round((points / 9) * 3 * 100) / 100)
    expect(tally.home).toBeGreaterThan(tally.away)

    // Wednesday's arcade: the away crew's best ten beat ours, but only once it closes.
    const goes = { home: { 2: { a: { score: 10, max: 100 } } }, away: { 2: { x: { score: 50, max: 100 }, y: { score: 40, max: 100 } } } }
    const before = clashTally({ ...week, goes }, at(2, 19), config)
    expect(before.days[2].arcade).toMatchObject({ home: 10, away: 90, winner: null, closed: false })
    const after = clashTally({ ...week, goes }, at(2, 21), config)
    expect(after.days[2].arcade).toMatchObject({ winner: 'away', closed: true })
    expect(after.away).toBeCloseTo(tally.away + config.crews.clash.arcadePoints)
  })

  it('decides who is ahead on the exact scores, never on the rounded ones', () => {
    // Two in three is 2.6667 a duel; 2.67 is what the page shows. A crew on exactly 2.67 is ahead, not level.
    const duels: Array<{ result: MatchResult }> = [{ result: 'win' }, { result: 'win' }, { result: 'loss' }]
    expect(clashScore(duels, 1, 0, config)).toBe(2)
    expect(clashScoreExact([...duels.slice(0, 2), { result: 'draw' }], 1, 0, config)).toBeCloseTo(7 / 3)
    expect(compareClashScores(8 / 3, 2.67)).toBe(-1)
    expect(compareClashScores(0.1 + 0.2, 0.3)).toBe(0)
    expect(standingOf({ lead: 'away' }, 'away')).toBe('win')
    expect(standingOf({ lead: null }, 'home')).toBe('draw')
    const week = advanceClash(record(), home, away, at(2, 21), config)
    expect(clashTally(week, at(2, 21), config).lead).toBe('home')
  })

  it('has a result only at full time on Sunday', () => {
    const full = advanceClash(record(), home, away, clashFullTime(WEEK, config), config)
    expect(clashResult(full, 'home', clashFullTime(WEEK, config) - 1, config)).toBeNull()
    expect(clashResult(full, 'home', clashFullTime(WEEK, config), config)).toBe('win')
    expect(clashResult(full, 'away', clashFullTime(WEEK, config), config)).toBe('loss')
    expect(memberDuels(full, 'home', ['a'])).toMatchObject({ played: 6 })
  })
})

describe('what a member sees', () => {
  const home = [entrant('a', [[0, 90]])]
  const away = [entrant('x', [[0, 70], [at(0, 19), 85]])]
  const view = (rec: ClashRecord, now: number, side: 'home' | 'away' = 'home', claimed = false) => clashView({
    record: rec,
    side,
    us: { id: side === 'home' ? '1' : '2', name: 'Us', crest: 0, kitPrimary: '#000', kitSecondary: '#fff' },
    them: { id: side === 'home' ? '2' : '1', name: 'Them', crest: 1, kitPrimary: '#111', kitSecondary: '#eee' },
    home,
    away,
    selfIds: [side === 'home' ? 'a' : 'x'],
    activeId: side === 'home' ? 'a' : 'x',
    claimed,
    now,
    config,
  })

  it('hides the opponent\'s line-up until the reveal, then shows it as it stands until kick-off fixes it', () => {
    const drawn = advanceClash(record(), home, away, at(0, 9), config)
    expect(view(drawn, at(0, 17, 59)).today!.duels[0]).toMatchObject({ opponent: 'x Town', lineup: null, played: null })
    const revealed = view(drawn, at(0, 18, 30)).today!.duels[0]
    expect(revealed.lineup).toEqual(evenSnapshot('1-2-1', 70))
    expect(view(drawn, at(0, 19, 30)).today!.duels[0].lineup).toEqual(evenSnapshot('1-2-1', 85))
    // The other side sees the same duel from its end.
    expect(view(drawn, at(0, 18, 30), 'away').today!.duels[0]).toMatchObject({ opponent: 'a Town', myScore: 70, opponentScore: 90 })
  })

  it('shows the result after kick-off, today\'s arcade game on an arcade day, and the chest at full time', () => {
    const monday = advanceClash(record(), home, away, at(0, 21), config)
    const played = view(monday, at(0, 21)).today!.duels[0]
    expect(played.played).not.toBeNull()
    expect(played.lineup).toEqual(evenSnapshot('1-2-1', 85))
    expect(view(monday, at(0, 21)).arcade).toBeNull()

    const wednesday = advanceClash(monday, home, away, at(2, 10), config)
    expect(view(wednesday, at(2, 10)).arcade).toMatchObject({ weekday: 2, cabinet: clashCabinet(WEEK, 2), canGo: true, myGo: null })
    const withGo = { ...wednesday, goes: { home: { 2: { a: { score: 30, max: 60 } } }, away: {} } }
    expect(view(withGo, at(2, 10)).arcade).toMatchObject({ canGo: false, myGo: { score: 30, max: 60 } })
    expect(view(withGo, at(2, 10)).members[0].arcade).toEqual({ 2: 50 })
    expect(view(wednesday, arcadeClosesAt(WEEK, 2, config))).toMatchObject({ arcade: null })

    const full = advanceClash(wednesday, home, away, clashFullTime(WEEK, config), config)
    const end = view(full, clashFullTime(WEEK, config))
    expect(end).toMatchObject({ settled: true, claim: 'ready' })
    expect(end.result).not.toBeNull()
    expect(end.chest.length).toBeGreaterThan(0)
    expect(view(full, clashFullTime(WEEK, config), 'home', true).claim).toBe('claimed')
  })
})

describe('house crews', () => {
  it('play every day at fixed line-ups, with seeded arcade goes in the config\'s range', () => {
    const house = houseCrew({ id: '1', members: 4, strength: 80 }, WEEK, config)
    const goes = houseGoes(house, 'k', config)
    expect(goes).toEqual(houseGoes(house, 'k', config))
    for (const weekday of config.crews.clash.arcadeWeekdays) {
      for (const go of Object.values(goes[weekday]))
        expect(go.score).toBeGreaterThanOrEqual(config.crews.pairing.houseArcadeLow)
    }
    const home = [entrant('a', [[0, 80]]), entrant('b', [[0, 80]]), entrant('c', [[0, 80]])]
    const week = advanceClash(record({ step: 'house', kind: 'house' }), home, houseEntrants(house), clashFullTime(WEEK, config), config)
    expect(Object.values(week.days).every(day => day.played!.length === 4)).toBe(true)
    expect(Object.keys(week.days)).toHaveLength(duelSchedule(WEEK, config).length)
  })
})

describe('the arcade-day go', () => {
  const state = { ...newClubState(0, config), lineup: [] as Array<string | null> }
  const ctx = (now: number): FlowContext => ({ state, cards: [], catalogue: FOOTBALLERS, players: () => undefined, config, clubId: 'club', now })
  const refused = (run: () => unknown) => {
    try {
      run()
    }
    catch (error) {
      return isGameRuleError(error) ? error.code : 'other'
    }
    return null
  }

  it('is on arcade days only, before kick-off, on a pattern both crews share', () => {
    expect(refused(() => startClashGo(ctx(at(1, 10)), 'k', WEEK))).toBe('clash-no-arcade')
    expect(refused(() => startClashGo(ctx(at(2, 20)), 'k', WEEK))).toBe('clash-arcade-closed')
    const ours = startClashGo(ctx(at(2, 10)), 'k', WEEK).state.ticket!
    const theirs = startClashGo({ ...ctx(at(2, 11)), clubId: 'other' }, 'k', WEEK).state.ticket!
    expect(ours).toMatchObject({ kind: 'clash', cabinet: clashCabinet(WEEK, 2) })
    expect(ours.seed).toBe(theirs.seed)
    const taps = perfectTaps(ours.cabinet!, ours.seed, playConfig(config, ours))
    const finished = finishClashGo({ ...ctx(at(2, 10, 1)), state: { ...state, ticket: ours } }, taps as never)
    expect(finished.extra).toMatchObject({ week: WEEK, weekday: 2, cabinet: ours.cabinet, startedAt: at(2, 10) })
    expect(finished.extra!.score).toBe(finished.extra!.max)
    expect(finished.extra!.go).toEqual({ score: finished.extra!.score, max: finished.extra!.max })
    // Played long after it began (left, and played again later): it does not count.
    const replayed = finishClashGo({ ...ctx(at(2, 10, 9)), state: { ...state, ticket: ours } }, taps as never)
    expect(replayed.extra!.go).toMatchObject({ held: 'late' })
  })
})
