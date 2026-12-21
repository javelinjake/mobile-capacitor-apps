import type { ReplayFamily, ReplayParams, ReplayVariation } from '@ld/pixel-pitch-core'
import type { Move, Track, XY, XYZ } from './moves'
import type { Key, Spec, SpecBook } from './sequence-spec'
import { BAR, keeperX, POST, runAt } from './moves'
import { GOALS } from './sequence-goals'
import { MISSES } from './sequence-misses'
import { SAVES } from './sequence-saves'

// The production replays, as data (`sequence-goals.ts`, `sequence-saves.ts`, `sequence-misses.ts`): each sequence
// says only what makes it that play. The rest is built from the same blocks every time: defenders who track their man
// goal-side and a little late, a supporting run into the box, and a cover defender; or, at a set piece, a wall and
// players standing where they would. A replay's parameters (from its descriptor) then move the play a little, so two
// tap-ins of the same kind are not identical, without ever changing what happened: a goal stays inside the posts, a
// miss outside them.

const END = 6.5
const round = (t: number) => Math.round(t * 100) / 100

/** A run that keeps going after its last key, slowing to a jog towards `rest`. */
function finishRun(keys: Key[], rest: XY): Track {
  const [t, x, y] = keys.at(-1)!
  return [...keys, [Math.min(END - 0.6, t + 1.1), x + (rest[0] - x) * 0.45, y + (rest[1] - y) * 0.45], [END, rest[0], rest[1]]]
}

/**
 * A defender marking a runner: a step goal-side of them (towards the centre of the goal) and a beat behind, so they
 * react to the run instead of copying it. After the shot they turn and drop towards their goal.
 */
function mark(runner: Track, gap: number, lag: number, shoot: number): Track {
  const keys: Key[] = []
  for (let t = 0; t <= END; t += 0.7) {
    const [x, y] = runAt(runner, Math.max(0, t - lag))
    const length = Math.hypot(x, y) || 1
    const back = t > shoot + 0.3 ? 0.6 : 0
    keys.push([round(t), x - x / length * (gap + back), y - y / length * (gap + back)])
  }
  return keys
}

/** A supporting attacker arriving in the box from `from`, finishing near `to`. */
function support(from: XY, to: XY, shoot: number): Track {
  const mid: XY = [from[0] + (to[0] - from[0]) * 0.55, from[1] + (to[1] - from[1]) * 0.6]
  return [[0, ...from], [shoot * 0.6, ...mid], [shoot + 0.4, ...to], [END, to[0] * 0.8, to[1] + 1.2]]
}

/** Someone standing at a set piece, edging in as the ball is struck. */
function standing([x, y]: XY, shoot: number): Track {
  return [[0, x, y], [shoot, x, y - 0.2], [END, x * 0.9, y - 1.4]]
}

function build(spec: Spec): Move {
  const passer = finishRun(spec.passer, [spec.passer.at(-1)![1] * 0.8, spec.passer.at(-1)![2] - 1.5])
  const shooterEnd = spec.shooter.at(-1)!
  const shooter = finishRun(spec.shooter, [shooterEnd[1] * 0.7, Math.max(2.5, shooterEnd[2] - 2)])
  const [sx, sy] = runAt(shooter, spec.shoot)
  const runner = support([-sx * 0.9 - Math.sign(sx || 1) * 2, sy + 5], [-sx * 0.6, Math.max(3, sy - 1.5)], spec.shoot)
  let runs: Track[] = [passer, shooter, mark(shooter, 1.1, 0.35, spec.shoot), mark(passer, 1.3, 0.45, spec.shoot), runner, mark(runner, 1, 0.5, spec.shoot)]
  if (spec.blocker)
    runs[2] = finishRun(spec.blocker, [spec.blocker.at(-1)![1] * 0.8, spec.blocker.at(-1)![2] + 1])
  if (spec.crowd)
    spec.crowd.forEach((spot, index) => { runs[[2, 3, 4, 5][index]] = standing(spot, spec.shoot) })
  if (spec.wall) {
    const [wx, wy] = spec.wall
    runs = [...runs.slice(0, 2), standing([wx - 0.5, wy], spec.shoot), standing([wx, wy], spec.shoot), runs[4], standing([wx + 0.5, wy], spec.shoot)]
  }
  // An own goal: the defender is the one who puts it in, with the attacker he was trying to beat close behind.
  if (spec.own)
    runs = [runs[0], mark(shooter, -0.9, 0.25, spec.shoot), shooter, runs[3], runs[4], runs[5]]
  // A first contact out on the pitch is a defender's: one arrives there just in time, unless the play names its own.
  if (spec.via && spec.via.point[1] >= 1.5 && !spec.blocker) {
    const [vx, vy] = spec.via.point
    const side = Math.sign(vx) || 1
    runs[2] = finishRun([[0, vx + side * 1.4, vy - 2.2], [spec.via.at * 0.6, vx + side * 0.6, vy - 0.9], [spec.via.at, vx, vy - 0.35]], [vx * 0.7, vy - 2])
  }
  const striker = spec.own ? 2 : 1
  const impact = spec.shoot + spec.flight
  const [bx, by] = runAt(runs[2], impact)
  const target: XYZ = spec.finish === 'block' ? [bx, by, 0.45] : spec.target
  const extras = { still: spec.still, via: spec.via, loft: spec.loft, lift: spec.lift, meet: spec.meet, out: spec.out, up: spec.up, wrongWay: spec.wrongWay }
  const defined = Object.fromEntries(Object.entries(extras).filter(([, value]) => value !== undefined))
  const move: Move = {
    id: spec.finish,
    label: spec.label,
    minute: 0,
    player: '',
    commentary: [],
    pass: spec.pass,
    receive: spec.receive,
    shoot: spec.shoot,
    impact,
    target,
    bend: spec.bend,
    runs,
    homeAttacks: true,
    ...defined,
    ...(striker !== 1 ? { striker } : {}),
  }
  // A first contact at the keeper (a parry, a spill) is where he is standing then, on the side he will dive to.
  const via = move.via
  if (via && via.point[1] < 1.5 && Math.abs(via.point[0]) < POST - 0.4)
    return { ...move, via: { at: via.at, point: [keeperX(move, via.at), via.point[1], via.point[2]] } }
  return move
}

const SPECS: SpecBook = { ...GOALS, ...SAVES, ...MISSES }

/** The families with their own sequences. */
export const SEQUENCE_FAMILIES = Object.keys(SPECS) as ReplayFamily[]

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value))

/** Where a shaped shot may go, keeping its finish: in the frame, over the bar, wide of a post, or where it was. */
function shapedTarget(spec: Spec, params: ReplayParams): XYZ {
  const [tx, ty, tz] = spec.target
  if (spec.finish === 'goal' || spec.finish === 'save' || spec.finish === 'catch')
    return [clamp(tx + params.aim * 0.2, -POST + 0.35, POST - 0.1), ty, clamp(tz + params.height * 0.15, 0.25, 2.3)]
  if (spec.finish === 'wide' && tz > BAR)
    return [clamp(tx + params.aim * 0.2, -POST + 0.3, POST - 0.3), ty, Math.max(BAR + 0.3, tz + params.height * 0.2)]
  if (spec.finish === 'wide')
    return [Math.sign(tx) * Math.max(POST + 0.4, Math.abs(tx) + params.aim * 0.2), ty, clamp(tz + params.height * 0.2, 0.2, 2.2)]
  return spec.target
}

/**
 * Moves a sequence a little by its replay's parameters (each -1 to 1): the angle shifts the whole play across, the
 * aim and height move the shot, the pace speeds it up or slows it. The finish never changes.
 */
export function shaped(spec: Spec, params: ReplayParams): Spec {
  const shift = params.angle * 0.5
  const pace = 1 - params.pace * 0.05
  const keys = (run: Key[]) => run.map(([t, x, y]): Key => [t * pace, x + shift, y])
  const across = ([x, y]: XY): XY => [x + shift, y]
  return {
    ...spec,
    passer: keys(spec.passer),
    shooter: keys(spec.shooter),
    pass: spec.pass * pace,
    receive: spec.receive * pace,
    shoot: spec.shoot * pace,
    target: shapedTarget(spec, params),
    ...(spec.still ? { still: across(spec.still) } : {}),
    ...(spec.via ? { via: { at: spec.via.at * pace, point: [spec.via.point[0] + shift, spec.via.point[1], spec.via.point[2]] } } : {}),
    ...(spec.wall ? { wall: across(spec.wall) } : {}),
    ...(spec.crowd ? { crowd: spec.crowd.map(across) } : {}),
    ...(spec.blocker ? { blocker: keys(spec.blocker) } : {}),
  }
}

/** The authored sequence for a family and variation, shaped by its parameters, or null when it has none. */
export function sequenceFor(family: ReplayFamily, variation: ReplayVariation, params?: ReplayParams): Move | null {
  const spec = SPECS[family]?.[variation]
  return spec ? build(params ? shaped(spec, params) : spec) : null
}
