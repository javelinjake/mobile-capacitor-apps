import type { GameConfig, PairingStep } from '../src'
import type { DayTrack } from './pacing'
import process from 'node:process'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import { advanceClash, clashFullTime, clashKey, clashTally, crewMoment, DEFAULT_CONFIG, evenSnapshot, pairCrews, playSuper, superComputer, superResult } from '../src'
import { merge, PROFILES, simulate } from './pacing'

/**
 * Crew pacing: builds crews out of real club trajectories (the solo pacing simulation, recorded day by day) and plays
 * weeks of crew games through the rules. Monday's pairing: how often each fallback is needed with 2, 10 and 100
 * crews. Saturday's Super Computer: how many members reach the entry rating, how often crews beat it, and how fast
 * they climb the Marks. The Crew Clash: each real pairing's week of duels and arcade days, how close weeks are, and
 * how often the arcade bonus changes the result. Run it after changing the `crews` numbers:
 *
 *   pnpm --filter @ld/pixel-pitch-core crew-pacing [weeks]
 *
 * CREW_PACING_CONFIG='{"crews":{"super":{"firstTarget":350}}}' tries numbers without editing the config.
 */

interface Member {
  track: DayTrack[]
  /** The day of the crews' calendar this player started the game on. */
  start: number
  /** Their arcade go's share of the top score, if they play it; 0 for a player who never plays. */
  skill: number
}

interface Crew {
  id: string
  size: number
  members: Member[]
  mark: number
}

const STEPS: PairingStep[] = ['close', 'wide', 'ghost', 'house', 'super', 'too-small']
/** The crews' calendar starts here: three weeks in, so the first players have reached League 2. */
const FIRST_MONDAY = 21

function trajectories(days: number, perProfile: number, config: GameConfig) {
  return PROFILES.flatMap((profile, index) => Array.from({ length: perProfile }, (_, club) => {
    const track: DayTrack[] = []
    simulate(profile, 5000 + index * 100 + club, days, config, entry => track.push(entry))
    return { track, skill: profile.skill }
  }))
}

/** A player on a calendar day: their club's state that many days into the game, or null before they start. */
function on(member: Member, day: number): DayTrack | null {
  const at = day - member.start
  return at < 0 ? null : member.track[Math.min(at, member.track.length - 1)] ?? null
}

const unlocked = (member: Member, day: number, config: GameConfig) => (on(member, day)?.tier ?? 0) >= config.crews.unlockTier

function population(crews: number, pool: ReturnType<typeof trajectories>, seed: string): Crew[] {
  const rng = createRng(hashSeed('crew-pacing', seed))
  return Array.from({ length: crews }, (_, index) => {
    const size = rng.int(5, 20)
    const members = Array.from({ length: size }, () => {
      const from = rng.pick(pool)
      return { track: from.track, start: rng.int(0, 35), skill: from.skill === 0 ? 0 : from.skill * (0.6 + rng.next() * 0.4) }
    })
    return { id: `crew-${index}`, size, members, mark: 1 }
  })
}

function quantile(values: number[], share: number) {
  if (values.length === 0)
    return 0
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.min(sorted.length - 1, Math.floor(share * sorted.length))]
}
const median = (values: number[]) => quantile(values, 0.5)
const pct = (part: number, whole: number) => `${whole === 0 ? 0 : Math.round((part / whole) * 100)}%`

/** The Clash calendar's week number for a simulated week: any will do, the clock only sets the hours. */
const CLASH_WEEK = 3000
const DAY = 86_400_000

/**
 * One week of the Clash between two crews: their members from Monday, each at their line-up score that day, and an
 * arcade go on each arcade day at their skill (a player who never plays the arcade has none). Returns the week's
 * score with the arcade bonus and without it.
 */
function clashWeek(home: Crew, away: Crew, monday: number, week: number, config: GameConfig) {
  const start = crewMoment(CLASH_WEEK, 0, 0, config)
  const entrants = (crew: Crew) => crew.members.filter(member => unlocked(member, monday, config)).map((member, index) => ({
    id: `${crew.id}:${index}`,
    clubName: `${crew.id} ${index}`,
    joinedAt: 0,
    leftAt: null,
    lineupAt: (at: number) => {
      const day = on(member, monday + Math.floor((at - start) / DAY))
      return day ? evenSnapshot('1-2-1', day.lineupScore) : null
    },
    skill: member.skill,
  }))
  const ours = entrants(home)
  const theirs = entrants(away)
  const goes = (list: typeof ours) => Object.fromEntries(config.crews.clash.arcadeWeekdays.map(weekday => [weekday, Object.fromEntries(list.filter(member => member.skill > 0).map(member => [member.id, { score: Math.round(member.skill * 100), max: 100 }]))]))
  const end = clashFullTime(CLASH_WEEK, config)
  const record = advanceClash({ key: clashKey(week, home.id, 'close', away.id), week: CLASH_WEEK, step: 'close', kind: 'crew', pairedAt: start - 1, days: {}, goes: { home: goes(ours), away: goes(theirs) } }, ours, theirs, end, config)
  return { withArcade: clashTally(record, end, config), withoutArcade: clashTally({ ...record, goes: { home: {}, away: {} } }, end, config) }
}

const resultOf = (tally: { home: number, away: number }) => Math.sign(tally.home - tally.away)

function run(crewCount: number, weeks: number, pool: ReturnType<typeof trajectories>, config: GameConfig) {
  const crews = population(crewCount, pool, String(crewCount))
  const steps = Object.fromEntries(STEPS.map(step => [step, 0])) as Record<PairingStep, number>
  const superWeeks: Array<{ week: number, crews: number, beaten: number, qualified: number, members: number, marks: number[], scores: number[], perQualifier: number[] }> = []
  const clash = { weeks: 0, draws: 0, decided: 0, margins: [] as number[] }

  for (let week = 0; week < weeks; week++) {
    const monday = FIRST_MONDAY + week * 7
    const saturday = monday + 5
    const active = crews.map(crew => ({ crew, members: crew.members.filter(member => unlocked(member, monday, config)) }))
    const pairing = pairCrews(active.map(({ crew, members }) => ({
      id: crew.id,
      members: members.length,
      strength: members.length === 0 ? 0 : members.reduce((sum, member) => sum + on(member, monday)!.lineupScore, 0) / members.length,
    })), week, config)
    for (const pair of pairing)
      steps[pair.step]++
    const byId = new Map(crews.map(crew => [crew.id, crew]))
    for (const pair of pairing.filter(entry => (entry.step === 'close' || entry.step === 'wide') && entry.crew < entry.opponent!)) {
      const { withArcade, withoutArcade } = clashWeek(byId.get(pair.crew)!, byId.get(pair.opponent!)!, monday, week, config)
      clash.weeks++
      clash.draws += resultOf(withArcade) === 0 ? 1 : 0
      clash.decided += resultOf(withArcade) !== resultOf(withoutArcade) ? 1 : 0
      clash.margins.push(Math.abs(withoutArcade.home - withoutArcade.away))
    }

    let beaten = 0
    let qualified = 0
    let members = 0
    let playing = 0
    const scores: number[] = []
    const perQualifier: number[] = []
    for (const { crew } of active) {
      const eligible = crew.members.filter(member => unlocked(member, monday + 4, config))
      if (eligible.length < config.crews.minMembers)
        continue
      playing++
      const sc = superComputer(crew.mark, week, config)
      const qualifiers = eligible.filter(member => on(member, saturday)!.lineupScore >= sc.entry)
      members += eligible.length
      qualified += qualifiers.length
      scores.push(...eligible.map(member => on(member, saturday)!.lineupScore))
      const entries = qualifiers.map((member, index) => {
        const lineup = evenSnapshot('1-2-1', on(member, saturday)!.lineupScore)
        const game = playSuper(lineup, sc, `${crew.id}:${week}:${index}`, config)
        return { goalsFor: game.goalsFor, result: game.result, arcadeShare: member.skill }
      })
      const outcome = superResult(entries, sc, config)
      if (qualifiers.length > 0)
        perQualifier.push(outcome.points / qualifiers.length)
      if (outcome.beaten) {
        beaten++
        crew.mark++
      }
    }
    superWeeks.push({ week, crews: playing, beaten, qualified, members, marks: crews.map(crew => crew.mark), scores, perQualifier })
  }
  return { steps, superWeeks, clash }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const weeks = Number(process.argv[2] ?? 10)
  const config = process.env.CREW_PACING_CONFIG ? merge(DEFAULT_CONFIG, JSON.parse(process.env.CREW_PACING_CONFIG)) : DEFAULT_CONFIG
  const pool = trajectories(FIRST_MONDAY + weeks * 7 + 40, 4, config)
  const sc = superComputer(1, 0, config)
  console.log(`Super Computer Mk I: rated ${sc.rating}, entry ${sc.entry}, target ${sc.target}; each Mark +${config.crews.super.ratingStep} rating, +${config.crews.super.entryStep} entry, +${Math.round(config.crews.super.targetGrowth * 100)}% target`)
  for (const count of [2, 10, 100]) {
    const { steps, superWeeks, clash } = run(count, weeks, pool, config)
    const total = Object.values(steps).reduce((sum, value) => sum + value, 0)
    console.log(`\n${count} crews over ${weeks} weeks`)
    console.log(`  pairing: ${STEPS.map(step => `${step} ${pct(steps[step], total)}`).join(' · ')}`)
    console.log(`  Clash: ${clash.weeks} weeks between real crews; ${pct(clash.draws, clash.weeks)} drawn; the arcade bonus changed the result in ${pct(clash.decided, clash.weeks)}; duel scores apart by p25 ${quantile(clash.margins, 0.25).toFixed(1)} · p50 ${median(clash.margins).toFixed(1)} · p75 ${quantile(clash.margins, 0.75).toFixed(1)} (arcade day worth ${config.crews.clash.arcadePoints})`)
    for (const entry of superWeeks.filter(item => [0, 1, 3, 5, 7, weeks - 1].includes(item.week))) {
      console.log(`  week ${String(entry.week + 1).padStart(2)}: ${entry.crews} crews play the Super Computer, ${pct(entry.beaten, entry.crews)} beat it, ${pct(entry.qualified, entry.members)} of members qualify; median Mark after ${median(entry.marks)}, top ${Math.max(...entry.marks)}`)
      console.log(`           line-ups p10 ${quantile(entry.scores, 0.1).toFixed(0)} · p50 ${median(entry.scores).toFixed(0)} · p90 ${quantile(entry.scores, 0.9).toFixed(0)}; points per qualifier ${median(entry.perQualifier).toFixed(0)}`)
    }
  }
}
