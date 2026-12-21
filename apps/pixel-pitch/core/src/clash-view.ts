import type { ClashCrew, ClashDayTally, ClashDuel, ClashEntrant, ClashKind, ClashRecord, ClashSide, PlayedDuel } from './clash-game'
import type { Cabinet } from './club-state'
import type { GameConfig, Reward } from './config'
import type { PairingStep } from './crew-games'
import type { CrewGo } from './crew-goes'
import type { MatchResult } from './match'
import type { LineupSnapshot } from './snapshot'
import { arcadeClosesAt, clashCabinet, clashTally, duelPoints, flip, goShare, memberDuels, resultOf, standingOf } from './clash-game'
import { crewMoment, crewWeekday } from './crew'
import { clashChest, clashFullTime } from './crew-games'
import { presentAt } from './super-game'

// The Crew Clash as one crew's member sees it on the crew page: the score, the days, today's duel (the opponent's
// line-up only from the reveal), the arcade day, everyone's part and the chest. Worked out from the week's record by
// `clashView`, on the api and in the offline mock alike.

export interface ClashMemberLine {
  id: string
  clubName: string
  self: boolean
  /** By duel day, Monday first: their results that day (a member of the smaller crew may play twice). */
  days: Array<{ weekday: number, results: MatchResult[] }>
  points: number
  wins: number
  /** Their arcade-day scores out of 100, by weekday. */
  arcade: Record<string, number>
}

export interface ClashTodayDuel {
  opponent: string
  /** Their line-up score: at the draw, or at kick-off once played. */
  opponentScore: number
  myScore: number
  /** From the reveal (18:00) to kick-off, their line-up as it stands; after kick-off, the one that played. Hidden before. */
  lineup: LineupSnapshot | null
  /** Once played; `walkover` when one of the two had left the crew by kick-off (the result says which). */
  played: { goalsFor: number, goalsAgainst: number, result: MatchResult, walkover: boolean } | null
}

export interface ClashView {
  week: number
  step: PairingStep
  kind: ClashKind
  us: ClashCrew & { score: number }
  them: ClashCrew & { score: number }
  days: Array<Omit<ClashDayTally, 'home' | 'away' | 'arcade'> & { ours: number, theirs: number, arcade: { ours: number, theirs: number, won: boolean | null, closed: boolean } | null }>
  /** Our crew's scoreboard, most points first. */
  members: ClashMemberLine[]
  /** The caller's duels today, once drawn. */
  today: { weekday: number, revealAt: number, kickoffAt: number, duels: ClashTodayDuel[] } | null
  /** Today's arcade game, on an arcade day before it closes. */
  arcade: { weekday: number, cabinet: Cabinet, closesAt: number, myGo: CrewGo | null, canGo: boolean } | null
  fullTimeAt: number
  settled: boolean
  /** Where our crew stands on the exact scores now (the shown ones are rounded): ahead, level or behind. */
  standing: MatchResult
  result: MatchResult | null
  /** What the caller's chest holds on the result so far; empty if they have not played a duel. */
  chest: Reward[]
  claim: 'ready' | 'claimed' | 'none'
}

/** The moments after `at` when a Clash view changes by itself: reveals, kick-offs, an arcade day closing, full time. */
export function clashBoundaries(view: ClashView, at: number): number[] {
  return [...view.days.flatMap(day => [day.revealAt, day.kickoffAt]), ...(view.arcade ? [view.arcade.closesAt] : []), view.fullTimeAt].filter(moment => moment > at).sort((a, b) => a - b)
}

/** The crew's Clash: this week (or why there is none) and last week while its chest may be waiting. */
export interface ClashStatus {
  /** The server's time when this was worked out: the screen asks again at the next reveal, kick-off or close. */
  asOf: number
  current: ClashView | null
  previous: ClashView | null
  /** No Clash this week: the crew is under the minimum size. */
  waiting: { members: number, needed: number } | null
}

export interface ClashViewInput {
  record: ClashRecord
  side: ClashSide
  us: ClashCrew
  them: ClashCrew
  home: readonly ClashEntrant[]
  away: readonly ClashEntrant[]
  /** The caller's membership ids in this crew (more than one if they left and came back). */
  selfIds: readonly string[]
  /** The caller's membership now, if they are still in the crew: the one their arcade go is kept under. */
  activeId: string | null
  claimed: boolean
  now: number
  config: GameConfig
}

/** The Clash as one crew's member sees it. The opponent's line-up is left out until the day's reveal. */
export function clashView(input: ClashViewInput): ClashView {
  const { record, side, now, config, selfIds } = input
  const other = flip(side)
  const ours = side === 'home' ? input.home : input.away
  const theirs = side === 'home' ? input.away : input.home
  const tally = clashTally(record, now, config)
  const mine = new Set(selfIds)
  const ourId = (duel: ClashDuel) => (side === 'home' ? duel.home : duel.away)
  const theirId = (duel: ClashDuel) => (side === 'home' ? duel.away : duel.home)

  const lines = new Map<string, ClashMemberLine>()
  const lineFor = (id: string, clubName: string) => {
    if (!lines.has(id))
      lines.set(id, { id, clubName, self: mine.has(id), days: [], points: 0, wins: 0, arcade: {} })
    return lines.get(id)!
  }
  for (const member of ours.filter(entry => presentAt(entry, Math.min(now, clashFullTime(record.week, config)))))
    lineFor(member.id, member.clubName)
  for (const day of Object.values(record.days).sort((a, b) => a.weekday - b.weekday)) {
    for (const duel of day.played ?? []) {
      const line = lineFor(ourId(duel), side === 'home' ? duel.homeName : duel.awayName)
      const result = side === 'home' ? resultOf(duel.goalsHome, duel.goalsAway) : resultOf(duel.goalsAway, duel.goalsHome)
      const entry = line.days.find(item => item.weekday === day.weekday)
      if (entry)
        entry.results.push(result)
      else
        line.days.push({ weekday: day.weekday, results: [result] })
      line.points += duelPoints(result, config)
      line.wins += result === 'win' ? 1 : 0
    }
  }
  for (const [weekday, goes] of Object.entries(record.goes[side])) {
    for (const [id, go] of Object.entries(goes)) {
      const line = lines.get(id)
      if (line)
        line.arcade[weekday] = goShare(go)
    }
  }

  const weekday = crewWeekday(now, config)
  const day = tally.days.find(item => item.weekday === weekday && now >= crewMoment(record.week, weekday, 0, config) && now < clashFullTime(record.week, config))
  const drawn = day ? record.days[day.weekday] : undefined
  const theirBy = new Map(theirs.map(member => [member.id, member]))
  const today = day && drawn
    ? {
        weekday: day.weekday,
        revealAt: day.revealAt,
        kickoffAt: day.kickoffAt,
        duels: (drawn.played ?? drawn.duels).filter(duel => mine.has(ourId(duel))).map((duel): ClashTodayDuel => {
          const played = 'goalsHome' in duel ? duel as PlayedDuel : null
          const goals = played ? (side === 'home' ? [played.goalsHome, played.goalsAway] : [played.goalsAway, played.goalsHome]) : null
          const revealed = now >= day.revealAt
          return {
            opponent: side === 'home' ? duel.awayName : duel.homeName,
            opponentScore: side === 'home' ? duel.awayScore : duel.homeScore,
            myScore: side === 'home' ? duel.homeScore : duel.awayScore,
            lineup: revealed ? theirBy.get(theirId(duel))?.lineupAt(Math.min(now, day.kickoffAt)) ?? null : null,
            played: goals ? { goalsFor: goals[0], goalsAgainst: goals[1], result: resultOf(goals[0], goals[1]), walkover: Boolean(played?.walkover) } : null,
          }
        }),
      }
    : null

  const arcadeDay = config.crews.clash.arcadeWeekdays.includes(weekday) && day && now < arcadeClosesAt(record.week, weekday, config)
  const myGo = input.activeId ? record.goes[side][weekday]?.[input.activeId] ?? null : null
  const inCrew = input.activeId !== null && ours.some(member => member.id === input.activeId && presentAt(member, now))
  const settled = now >= clashFullTime(record.week, config)
  const standing = standingOf(tally, side)
  const result = settled ? standing : null
  const own = memberDuels(record, side, selfIds)

  return {
    week: record.week,
    step: record.step,
    kind: record.kind,
    us: { ...input.us, score: tally[side] },
    them: { ...input.them, score: tally[other] },
    days: tally.days.map(entry => ({
      weekday: entry.weekday,
      revealAt: entry.revealAt,
      kickoffAt: entry.kickoffAt,
      played: entry.played,
      ours: entry[side],
      theirs: entry[other],
      arcade: entry.arcade ? { ours: entry.arcade[side], theirs: entry.arcade[other], won: entry.arcade.winner === null ? null : entry.arcade.winner === side, closed: entry.arcade.closed } : null,
    })),
    members: [...lines.values()].sort((a, b) => b.points - a.points || b.wins - a.wins || a.clubName.localeCompare(b.clubName)),
    today,
    arcade: arcadeDay ? { weekday, cabinet: clashCabinet(record.week, weekday), closesAt: arcadeClosesAt(record.week, weekday, config), myGo, canGo: inCrew && !myGo } : null,
    fullTimeAt: clashFullTime(record.week, config),
    settled,
    standing,
    result,
    chest: own.played > 0 ? clashChest(result ?? standing, record.step, own.wins, config) : [],
    claim: settled && own.played > 0 ? (input.claimed ? 'claimed' : 'ready') : 'none',
  }
}
