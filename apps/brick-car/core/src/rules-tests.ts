import type { ChallengeDefinition, RunState, TickSample } from './challenge'
import { endRun } from './challenge'
import { bump, elapsed, finish } from './rules-shared'

const between = (a: readonly number[], x: number, z: number) => Math.hypot(a[0]! - x, a[2]! - z)

/** Roll: let go at the top of the board, and how far from its foot the car gets before it stops. */
export function roll(run: RunState, s: TickSample, def: ChallengeDefinition, rate: number): RunState {
  const p = def.params
  const foot = def.checkpoints[0]!.centre
  if (run.nextCheckpoint < 1)
    return elapsed(run, s.tick, rate) > p.startLimit! ? endRun(run, s.tick, 'time') : run
  const far = Math.max(run.scratch.far ?? 0, between(s.position, foot[0], foot[2]))
  const still = s.speed < p.stopSpeed! ? (run.scratch.still ?? 0) + 1 / rate : 0
  const next = bump(run, { far, still })
  return still >= p.stopHold! || elapsed(run, s.tick, rate) > p.timeLimit! ? finish(next, s.tick, { rollDistance: far }) : next
}

/**
 * Stunt: a big jump, scored on how far it went and how much of the car is left. Points are metres in the air times ten,
 * times the share still on the car once it has come to rest on its wheels.
 */
export function stunt(run: RunState, s: TickSample, def: ChallengeDefinition, rate: number): RunState {
  const p = def.params
  const dt = 1 / rate
  const late = elapsed(run, s.tick, rate) > p.timeLimit!
  if (run.nextCheckpoint < 1)
    return late ? endRun(run, s.tick, 'time') : run
  const phase = run.scratch.phase ?? 0
  if (phase === 0)
    return bump(run, { phase: 1, takeX: s.position[0], takeZ: s.position[2], air: 0, top: s.position[1] })
  if (phase === 1) {
    // In the air until it touches something, on its wheels or not.
    const air = run.scratch.air! + dt
    const down = air >= p.minAirSeconds! && (s.groundedWheels > 0 || s.hitSolid || s.scraping === true)
    return down ? bump(run, { phase: 2, landX: s.position[0], landZ: s.position[2], settle: 0, since: 0 }) : bump(run, { air })
  }
  const since = run.scratch.since! + dt
  const upright = !s.upsideDown && (s.groundedWheels > 0 || s.speed < p.stopSpeed!)
  const settle = upright ? run.scratch.settle! + dt : 0
  const next = bump(run, { settle, since })
  if (settle >= p.settleSeconds! - 1e-9) {
    const jumpDistance = Math.hypot(run.scratch.landX! - run.scratch.takeX!, run.scratch.landZ! - run.scratch.takeZ!)
    return finish(next, s.tick, { jumpDistance, jumpPoints: Math.round(jumpDistance * 10 * (s.kept ?? 1)) })
  }
  return since > p.settleLimit! ? endRun(next, s.tick, 'crashed') : next
}

/**
 * Endurance: the same knock again and again, a step harder each time, until a piece comes off. `scratch.attempt` counts
 * the goes and `scratch.level` is how hard this one is; whoever runs the simulation sets the car up again whenever
 * `attempt` changes. The result is the hardest knock the whole car took.
 */
export function endurance(run: RunState, s: TickSample, def: ChallengeDefinition, rate: number): RunState {
  const p = def.params
  const metric = def.endurance!.test === 'wall' ? 'survivedSpeed' : 'survivedHeight'
  const { attempt = 0, level = 0, survived = 0, since = 0, still = 0, broke = 0, finale = 0, kept = 1 } = run.scratch
  if (attempt === 0)
    return bump(run, { attempt: 1, level: p.first!, survived: 0, since: 0, still: 0, broke: 0 })
  const next = bump(run, { since: since + 1 / rate, still: s.speed < p.stopSpeed! && s.groundedWheels > 0 ? still + 1 / rate : 0, broke: broke > 0 || (s.kept ?? 1) < 1 ? broke + 1 / rate : 0 })
  // Something came off: stay long enough to watch it land. Then once more, for show, as hard as the lab can. The score
  // is settled by then, and so is how much of the car was left.
  if (next.scratch.broke! >= p.watchSeconds!) {
    return finale === 1
      ? finish(next, s.tick, { [metric]: survived, kept: Math.round(kept * 100) })
      : bump(next, { attempt: attempt + 1, level: p.finale!, finale: 1, kept: s.kept ?? 1, since: 0, still: 0, broke: 0 })
  }
  if (next.scratch.broke! > 0 || next.scratch.since! < p.minSeconds! || (next.scratch.still! < p.stopHold! && next.scratch.since! < p.maxSeconds!))
    return next
  // The car took even that.
  if (finale === 1)
    return finish(next, s.tick, { [metric]: survived, kept: Math.round(kept * 100) })
  if (level + p.step! > p.last! + 1e-9)
    return finish(next, s.tick, { [metric]: level })
  return bump(next, { attempt: attempt + 1, level: Math.round((level + p.step!) * 100) / 100, survived: level, since: 0, still: 0 })
}

/** Smash: knock over as many of the bricks as you can before time runs out. Getting them all stops the clock early. */
export function smash(run: RunState, s: TickSample, def: ChallengeDefinition, rate: number): RunState {
  const p = def.params
  const smashed = Math.max(run.scratch.smashed ?? 0, s.toppled ?? 0)
  const next = smashed === run.scratch.smashed ? run : bump(run, { smashed })
  return smashed >= p.bricks! || elapsed(run, s.tick, rate) > p.timeLimit! ? finish(next, s.tick, { smashed }) : next
}
