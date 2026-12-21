import type { GoalType, MissType, Play, SaveType } from './commentary-lines'
import type { GameConfig } from './config'
import type { FixtureResult } from './league'
import type { MatchEvent, MatchSide } from './match'
import type { Position } from './positions'
import type { GoalFamily, ReplayFamily } from './replay-families'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import { FULL_TIMES, GOAL_OPENERS_AGAINST, GOAL_OPENERS_FOR, GOAL_WEIGHTS, GOALS, HALF_TIMES, INCIDENTS, KICKOFFS, MISSES, OWN_GOAL, SAVES } from './commentary-lines'
import { eventIds } from './moment-ids'
import { FORMATIONS } from './positions'
import { PLAYED_FITS } from './replay-families'

export type MomentKind = 'kickoff' | 'goal' | 'save' | 'miss' | 'incident' | 'halftime' | 'fulltime'

/** A chance the manager played themselves (a Big Chance or live moment), told in its own words. */
export type PlayedChance = NonNullable<MatchEvent['chance']>

/** What kind of chance a moment is, and which lines tell it: the replay is chosen to fit them. */
export interface MomentPlay {
  family: ReplayFamily
  /** Positions of the set-up and outcome lines in their pools; null for a played chance, told in its own words. */
  setup: number | null
  outcome: number | null
  played?: PlayedChance
}

/**
 * Who is in a chance, by line-up slot: `p` on the ball and `q` a team-mate, on the attacking side; `d` an outfield
 * player and `gk` the keeper, on the side defending. In an own goal `d` is the one who puts it in.
 */
export interface MomentCast {
  p: number
  q: number
  d: number
  gk: number
}

/**
 * One moment of the written report. A chance has two beats: the `setup` (what is happening) and then the `outcome`
 * (what came of it). Kick-off, half-time, full-time and incidents have only a `setup`.
 */
export interface MatchMoment {
  /**
   * Stable within the match, whatever its minute: the event's id (`eventIds`) for a chance, so a moment keeps it when
   * a played chance changes the score, or the kind and minute for the rest.
   */
  id: string
  /** Match minute. 0 is the kick-off. */
  minute: number
  kind: MomentKind
  /** Whose moment it is: our side ('for'), theirs ('against') or neither. */
  side: MatchSide | null
  setup: string
  outcome: string | null
  /** The score once this moment has happened, ours first. */
  goalText?: string
  score: [number, number]
  /** A chance's kind and lines. */
  play?: MomentPlay
  cast?: MomentCast
  /**
   * Added only so a quiet match reads well: it did not happen in the match. Never counted in a player's record, a
   * match's facts or its decisive moment.
   */
  filler?: true
}

interface Vars {
  /** The player on the ball. */
  p: string
  /** A team-mate of `p`. */
  q: string
  /** The goalkeeper defending against `p`. */
  gk: string
  /** The attacking side's own goalkeeper. */
  own: string
  /** An opposing outfield player. */
  d: string
  /** The side attacking. */
  team: string
  /** The side defending. */
  opp: string
  /** Only in kick-off, half-time and full-time lines. */
  half?: string
  score?: string
}

function fill(template: string, vars: Vars) {
  return template.replace(/\{(\w+)\}/g, (_, key: keyof Vars) => vars[key] ?? '')
}

function rolesOf(side: MatchSide, fixture: Pick<FixtureResult, 'formation' | 'rival'>): readonly Position[] {
  return FORMATIONS[side === 'for' ? fixture.formation : fixture.rival.formation].roles
}

export interface CommentaryInput {
  clubName: string
  fixture: Pick<FixtureResult, 'events' | 'goalsFor' | 'goalsAgainst' | 'result' | 'formation' | 'rival' | 'squads'>
  config: Pick<GameConfig, 'match'>
  /** Fixes which moments and lines are chosen. The same seed always gives the same report. */
  seed: string | number
}

/** The chance of an own goal instead of the usual finish, when a goal is scored. */
const OWN_GOAL_CHANCE = 0.04

/**
 * Turns a match's events into a short report of its big moments, in the voice of a 5-a-side commentator: the kick-off,
 * every goal, a handful of the best saves and misses (the match has more; the report keeps what is worth reading),
 * a little colour, half-time and full-time. The goals, and the score after each, are exactly those of the match. A
 * quiet match is topped up to `minChances` with saves and misses, which change nothing on the scoreboard.
 */
export function commentate(input: CommentaryInput): MatchMoment[] {
  const { clubName, fixture, config } = input
  const rng = createRng(hashSeed('commentary', input.seed))
  const minutes = config.match.minutes
  const half = Math.floor(minutes / 2)
  const opp = fixture.rival.name
  const report = config.match.report

  const used = new Set<string>()
  const choose = (pool: readonly string[]): string => {
    const fresh = pool.filter(entry => !used.has(entry))
    const chosen = rng.pick(fresh.length > 0 ? fresh : pool)
    used.add(chosen)
    return chosen
  }
  /** `choose`, and where the line sits in its pool. */
  const chooseAt = (pool: readonly string[]): [string, number] => {
    const line = choose(pool)
    return [line, pool.indexOf(line)]
  }

  const squadOf = (side: MatchSide) => (side === 'for' ? fixture.squads.ours : fixture.squads.theirs)
  const outfield = (side: MatchSide) => rolesOf(side, fixture).flatMap((role, slot) => (role === 'GK' ? [] : [slot]))
  const keeper = (side: MatchSide) => squadOf(side)[Math.max(0, rolesOf(side, fixture).indexOf('GK'))]
  const other = (side: MatchSide): MatchSide => (side === 'for' ? 'against' : 'for')
  const pickOutfield = (side: MatchSide, not?: number) => {
    const slots = outfield(side).filter(slot => slot !== not)
    return rng.pick(slots.length > 0 ? slots : outfield(side))
  }

  const keeperSlot = (side: MatchSide) => Math.max(0, rolesOf(side, fixture).indexOf('GK'))
  const castFor = (side: MatchSide, scorer?: number): MomentCast => {
    const p = scorer ?? pickOutfield(side)
    const q = pickOutfield(side, p)
    return { p, q, d: pickOutfield(other(side)), gk: keeperSlot(other(side)) }
  }
  const varsOf = (side: MatchSide, cast: MomentCast): Vars => ({
    p: squadOf(side)[cast.p],
    q: squadOf(side)[cast.q],
    gk: keeper(other(side)),
    own: keeper(side),
    d: squadOf(other(side))[cast.d],
    team: side === 'for' ? clubName : opp,
    opp: side === 'for' ? opp : clubName,
  })
  const varsFor = (side: MatchSide, scorer?: number): Vars => varsOf(side, castFor(side, scorer))

  const moments: MatchMoment[] = []
  let score: [number, number] = [0, 0]
  const add = (minute: number, kind: MomentKind, side: MatchSide | null, setup: string, outcome: string | null = null, extra: Partial<MatchMoment> = {}) =>
    moments.push({ id: extra.id ?? `${kind}:${minute}`, minute, kind, side, setup, outcome, score: [score[0], score[1]], ...extra })
  const scoreText = (ours: number, theirs: number) => `${ours}–${theirs}`

  add(0, 'kickoff', null, fill(choose(KICKOFFS), { ...varsFor('for'), team: clubName, opp, half: String(half) }))

  // Which events become moments: every goal, then the chances that matter most (near a goal, late, ours) up to the budget.
  const ids = eventIds(fixture.events)
  const events = [...fixture.events].sort((a, b) => a.minute - b.minute)
  const goals = events.filter(event => event.kind === 'goal')
  const played = events.filter(event => event.kind !== 'goal' && event.chance)
  const spare = Math.max(0, report.maxMoments - goals.length - played.length)
  const ranked = events
    .filter(event => event.kind !== 'goal' && !event.chance)
    .map(event => ({
      event,
      weight: rng.next()
        + (goals.some(goal => Math.abs(goal.minute - event.minute) <= 1) ? 0.6 : 0)
        + (event.minute >= minutes - 5 ? 0.4 : 0)
        + (event.side === 'for' ? 0.2 : 0),
    }))
    .sort((a, b) => b.weight - a.weight)
    .slice(0, spare)
    .map(entry => entry.event)
  const chosen = new Set<MatchEvent>([...goals, ...played, ...ranked])

  const ourShare = (events.filter(event => event.side === 'for').length + 1) / (events.length + 2)
  type Item = { minute: number } & ({ event: MatchEvent } | { incident: MatchSide })
  const timeline: Item[] = events.filter(event => chosen.has(event)).map(event => ({ minute: event.minute, event }))
  const crowded = new Set(timeline.flatMap(item => [item.minute - 1, item.minute, item.minute + 1]))
  const fillers = new Set<MatchEvent>()

  // A quiet match still gets a few chances worth reading: saves and misses that change nothing on the scoreboard.
  for (let tries = 0; timeline.length < report.minChances && tries < 40; tries++) {
    const minute = rng.int(2, minutes - 2)
    if (crowded.has(minute) || Math.abs(minute - half) <= 1)
      continue
    const side: MatchSide = rng.next() < ourShare ? 'for' : 'against'
    const extra: MatchEvent = { minute, side, kind: rng.next() < 0.5 ? 'save' : 'miss', slot: pickOutfield(side) }
    fillers.add(extra)
    chosen.add(extra)
    crowded.add(minute - 1).add(minute).add(minute + 1)
    timeline.push({ minute, event: extra })
  }

  // A little colour in the quiet spells: at most `incidents`, never next to a chance or the break.
  for (let incident = rng.int(0, report.incidents), tries = 0; incident > 0 && tries < 20; tries++) {
    const minute = rng.int(2, minutes - 2)
    if (crowded.has(minute) || Math.abs(minute - half) <= 1)
      continue
    crowded.add(minute - 1).add(minute).add(minute + 1)
    timeline.push({ minute, incident: rng.next() < ourShare ? 'for' : 'against' })
    incident--
  }
  timeline.sort((a, b) => a.minute - b.minute)

  let halfTimeDone = false
  const halfTime = () => {
    if (halfTimeDone)
      return
    halfTimeDone = true
    const [ours, theirs] = score
    const kind = ours + theirs === 0 ? 'scoreless' : ours > theirs ? 'leading' : ours < theirs ? 'trailing' : 'level'
    add(half, 'halftime', null, fill(choose(HALF_TIMES[kind]), { ...varsFor('for'), team: clubName, opp, score: scoreText(ours, theirs), half: String(half) }))
  }

  for (const item of timeline) {
    if (item.minute > half)
      halfTime()

    if ('incident' in item) {
      add(item.minute, 'incident', item.incident, fill(choose(INCIDENTS), varsFor(item.incident)))
      continue
    }

    const { event } = item
    const side = event.side
    const attackers = outfield(side)
    // The engine picks a shooter by slot; a goalkeeper is never picked, but stay safe if a lineup had none.
    const slot = attackers.includes(event.slot) ? event.slot : attackers[0]
    const cast = castFor(side, slot)
    const vars = varsOf(side, cast)
    const filler = fillers.has(event)
    const id = filler ? `fill:${event.minute}` : ids.get(event) ?? `${event.kind}:${event.minute}`
    const told = (play: MomentPlay): Partial<MatchMoment> => ({ id, play, cast, ...(filler ? { filler: true as const } : {}) })

    // A moment the player played themselves: told as it happened, not drawn from the usual lines.
    if (event.chance === 'save') {
      add(event.minute, 'save', side, fill('{p} is clean through for {team}. One on one.', vars), fill('Saved! {own} gets down to it and the goal is kept out.', { ...vars, own: keeper(other(side)) }), told({ family: PLAYED_FITS.save.family, setup: null, outcome: null, played: 'save' }))
      continue
    }
    if (event.chance && event.kind === 'goal') {
      score = side === 'for' ? [score[0] + 1, score[1]] : [score[0], score[1] + 1]
      const setup = event.chance === 'penalty'
        ? 'Penalty to {team}! {p} places the ball on the spot.'
        : event.chance === 'dribble'
          ? '{p} picks it up in midfield for {team} and runs straight at the defence.'
          : 'Free kick to {team}, just outside the box. {p} stands over it.'
      const finish = event.chance === 'penalty'
        ? 'Sent the keeper the wrong way. Scored!'
        : event.chance === 'dribble'
          ? 'Past one, past another, past the last man, and in. What a run!'
          : 'Over the wall and in. What a strike!'
      add(event.minute, 'goal', side, fill(setup, vars), `${fill(finish, vars)} (${scoreText(score[0], score[1])})`, told({ family: PLAYED_FITS[event.chance].family, setup: null, outcome: null, played: event.chance }))
      continue
    }

    if (event.kind === 'save' || event.kind === 'miss') {
      const family = event.kind === 'save' ? rng.pick(Object.keys(SAVES) as SaveType[]) : rng.pick(Object.keys(MISSES) as MissType[])
      const play = event.kind === 'save' ? SAVES[family as SaveType] : MISSES[family as MissType]
      const [setup, setupAt] = chooseAt(play.setup)
      const [outcome, outcomeAt] = chooseAt(play.outcome)
      add(event.minute, event.kind, side, fill(setup, vars), fill(outcome, vars), told({ family, setup: setupAt, outcome: outcomeAt }))
    }
    else {
      const before = score[0] - score[1]
      score = side === 'for' ? [score[0] + 1, score[1]] : [score[0], score[1] + 1]
      const after = score[0] - score[1]
      const lead = side === 'for' ? after : -after
      const wasLead = side === 'for' ? before : -before

      let play: Play
      let family: GoalFamily
      if (rng.next() < OWN_GOAL_CHANCE) {
        play = OWN_GOAL
        family = 'ownGoal'
      }
      else {
        const weights = GOAL_WEIGHTS[rolesOf(side, fixture)[slot] as 'FWD' | 'MID' | 'DEF'] ?? GOAL_WEIGHTS.FWD
        const types = Object.keys(weights) as GoalType[]
        family = types[rng.weighted(types.map(type => weights[type] ?? 0))]
        play = GOALS[family]
      }

      const total = score[0] + score[1]
      const context
        = event.minute <= 2
          ? 'Straight from the start!'
          : lead === 0
            ? `That levels it at ${score[0]}–${score[1]}.`
            : lead === 1 && wasLead <= 0
              ? `${vars.team} take the lead.`
              : total === 1
                ? 'The opener.'
                : wasLead < 0
                  ? 'A goal back. Game on.'
                  : lead >= 3
                    ? `That is ${lead} in front now.`
                    : event.minute >= minutes - 3 ? 'Late drama!' : ''
      const opener = fill(rng.pick(side === 'for' ? GOAL_OPENERS_FOR : GOAL_OPENERS_AGAINST), vars)
      const [finishLine, outcomeAt] = chooseAt(play.outcome)
      const finish = fill(finishLine, vars)
      const [setup, setupAt] = chooseAt(play.setup)
      add(event.minute, 'goal', side, fill(setup, vars), `${opener} ${finish}${context ? ` ${context}` : ''} (${scoreText(score[0], score[1])})`, { ...told({ family, setup: setupAt, outcome: outcomeAt }), goalText: `${opener} ${finish}` })
    }
  }
  halfTime()

  const [ours, theirs] = score
  const margin = ours - theirs
  const kind = ours === 0 && theirs === 0 ? 'scorelessDraw' : margin >= 3 ? 'bigWin' : margin > 0 ? 'win' : margin === 0 ? 'draw' : margin <= -3 ? 'bigLoss' : 'loss'
  add(minutes, 'fulltime', null, fill(choose(FULL_TIMES[kind]), { ...varsFor('for'), team: clubName, opp, score: scoreText(ours, theirs) }))

  return moments
}
