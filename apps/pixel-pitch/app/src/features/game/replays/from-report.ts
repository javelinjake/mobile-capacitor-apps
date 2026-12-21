import type { MatchReport, MatchTeamSnapshot, ReportMoment } from '@ld/pixel-pitch-core'
import type { Finish, Move } from './moves'
import type { GroundLook, Kit, KitName, Look } from './players'
import { REPLAY_VERSION } from '@ld/pixel-pitch-core'
import { createRng } from '@ld/utils/random/rng'
import { clubKit, matchKits } from './club-kit'
import { onTarget, reconstruct, traceFor } from './from-live'
import { mirror, moves } from './moves'
import { kits } from './players'
import { roster, support } from './roster'
import { sequenceFor } from './sequences'

// A saved moment's replay, drawn from its descriptor: its family's own sequence (`sequences.ts`), on the flank it was
// planned on, in the two clubs' own strips, with its own minute, scorer, words and score. Every family has its three;
// the prototype's scene for a finish is kept only as a fallback.
// The descriptor decides; the drawing never changes what happened.

/** The authored scene that shows each finish for now. */
export const SCENE_FOR: Record<'goal' | 'save' | 'miss', Finish> = { goal: 'goal', save: 'save', miss: 'post' }

export interface ReplayScene {
  move: Move
  look: Look
  /** The moment's own words, set-up then outcome. */
  lines: string[]
}

/** Three capital letters for the scoreboard: the club's first word. */
export function shortName(name: string): string {
  const letters = (name.split(/\s+/).find(word => /\p{L}/u.test(word)) ?? name).replace(/\P{L}/gu, '')
  return (letters.slice(0, 3) || 'FC').toUpperCase()
}

/** A side's strip: its own colours, or a preset the same every time for a side with none (a computer side). */
function stripOf(team: MatchTeamSnapshot): Kit {
  if (team.kit)
    return clubKit(team.kit.primary, team.kit.secondary)
  const names = (Object.keys(kits) as KitName[]).sort()
  return kits[createRng(`replay-kit:${team.name}`).pick(names)]
}

/** The player's surname, as the banner shows it. */
const surname = (name: string) => name.trim().split(/\s+/).at(-1) ?? name

/**
 * The scene for one moment of a saved report, or null when it has no replay: a moment that is not a chance, a
 * report from before replays were planned, or one planned by a newer app than this.
 */
export function sceneOf(report: MatchReport, moment: ReportMoment, shadows = true): ReplayScene | null {
  const replay = moment.replay
  if (!replay || replay.version > REPLAY_VERSION || (moment.kind !== 'goal' && moment.kind !== 'save' && moment.kind !== 'miss'))
    return null
  // The family's own sequence where it has one (shaped by the replay's parameters), else the prototype's scene for
  // its finish. Either way the attacking side is drawn as home.
  const prototype = moves.find(move => move.id === SCENE_FOR[replay.finish])
  // The manager's own go: their shot where it went. A penalty or free kick they missed is its family's own play,
  // saved when it was on target and wide or over when it was not.
  const trace = traceFor(report, moment)
  const own = trace?.shot && moment.kind === 'miss' ? sequenceFor(replay.family, 'A') : null
  const missed = own && trace?.shot ? { ...own, id: onTarget(trace.shot) ? 'save' as const : 'wide' as const, wrongWay: false } : null
  const authored = missed ?? sequenceFor(replay.family, replay.variation, replay.params) ?? (prototype ? { ...prototype, homeAttacks: true } : null)
  if (!authored)
    return null
  const ours = replay.attacking === 'for'
  const attacking = ours ? report.ours : report.theirs
  const defending = ours ? report.theirs : report.ours
  // The banner names who the moment belongs to: the keeper for a save, the defender who put in an own goal, and
  // otherwise the attacker who shot.
  const scorer = moment.kind === 'save' ? defending.players[replay.cast.gk] : replay.family === 'ownGoal' ? defending.players[replay.cast.d] : attacking.players[replay.cast.p]
  const flanked = replay.mirrored ? mirror(authored) : authored
  const placed = trace ? reconstruct(flanked, trace) : flanked
  const lines = [moment.setup, moment.outcome].filter((line): line is string => Boolean(line))
  // The caption follows the play's four beats (`beat`): the set-up until the shot, then the outcome.
  const [setup, outcome = setup] = lines
  const move: Move = { ...placed, runs: [...placed.runs, ...support(placed)], minute: moment.minute, player: scorer ? surname(scorer.name) : (prototype?.player ?? ''), commentary: [setup, setup, outcome, outcome] }

  // The score as the moment begins, attacking side first: a goal is taken off the side it was for.
  const after = ours ? moment.score : [moment.score[1], moment.score[0]]
  const score: [number, number] = [after[0] - (moment.kind === 'goal' ? 1 : 0), after[1]]
  const strips = matchKits(stripOf(attacking), stripOf(defending), defending.kit ?? undefined)
  return {
    move,
    lines,
    look: { home: 'Blue', away: 'Red', shadows, match: { ...strips, squad: roster(attacking, defending, replay.cast), names: [shortName(attacking.name), shortName(defending.name)], score }, ground: groundOf(report) },
  }
}

/** The club's ground on the day, from the projects on show when the report was saved; none before projects. */
function groundOf(report: MatchReport): GroundLook | undefined {
  const decor = report.decor ?? []
  if (decor.length === 0)
    return undefined
  const kit = report.ours.kit
  return {
    club: report.ours.name,
    banner: decor.find(entry => entry.projectId === 'banner')?.label,
    flags: kit && decor.some(entry => entry.projectId === 'flags') ? [kit.primary, kit.secondary] : undefined,
  }
}

/** Every moment of a report that has a replay, in order, with its scene. */
export function replaysOf(report: MatchReport, shadows = true): Array<{ moment: ReportMoment, scene: ReplayScene }> {
  return report.moments.flatMap((moment) => {
    const scene = sceneOf(report, moment, shadows)
    return scene ? [{ moment, scene }] : []
  })
}
