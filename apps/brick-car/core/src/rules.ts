import type { ChallengeDefinition, RunState, TickSample } from './challenge'
import { crossesGate, endRun } from './challenge'
import { bump, elapsed, finish, flag } from './rules-shared'
import { endurance, roll, smash, stunt } from './rules-tests'

function inside(point: readonly number[], box: { centre: readonly number[], half: readonly number[] }) {
  return Math.abs(point[0]! - box.centre[0]!) <= box.half[0]! && Math.abs(point[1]! - box.centre[1]!) <= box.half[1]! && Math.abs(point[2]! - box.centre[2]!) <= box.half[2]!
}

/** How far along a route (0 to 1) a car is, measured on the ground's forward axis. */
const routeProgress = (z: number, from: number, to: number) => Math.min(1, Math.max(0, (z - from) / (to - from)))

/** Acceleration: time from the go signal until the target speed has been held. */
function acceleration(run: RunState, s: TickSample, p: Record<string, number>, rate: number): RunState {
  const t = elapsed(run, s.tick, rate)
  const holding = s.forwardSpeed >= p.targetSpeed!
  // `holdStart` is when the current stretch above the target began, or -1 while below it.
  const earlier = run.scratch.holdStart ?? -1
  const holdStart = holding ? (earlier >= 0 ? earlier : t) : -1
  const next = bump(run, { holdStart })
  if (holding && t - holdStart >= p.holdSeconds! - 1e-9)
    return finish(next, s.tick, { accelerationTime: holdStart })
  return t > p.timeLimit! ? endRun(next, s.tick, 'time') : next
}

/**
 * Braking: from the first brake press inside the test zone to a stable stop. The entry speed has to be near the target
 * for the result to be comparable; touching a wall, resetting or leaving the lane keeps the attempt but not the record.
 */
function braking(run: RunState, s: TickSample, def: ChallengeDefinition, rate: number): RunState {
  const p = def.params
  let next = run
  const entered = next.nextCheckpoint >= 1
  if (entered && next.scratch.entered !== 1) {
    next = bump(next, { entered: 1 })
    next = { ...next, metrics: { ...next.metrics, entrySpeed: s.forwardSpeed } }
    if (Math.abs(s.forwardSpeed - p.targetEntrySpeed!) > p.targetEntrySpeed! * p.entryTolerance!)
      next = flag(next, 'entry-speed')
  }
  if (!entered)
    return next
  if (s.position[2] > p.zoneEndZ!)
    return endRun(next, s.tick, 'overshoot')
  if (Math.abs(s.position[0] - p.laneCentreX!) > p.laneHalfWidth! && next.scratch.braking === 1)
    next = flag(next, 'lane')
  if (next.scratch.braking !== 1) {
    if (s.brake >= p.brakeThreshold!)
      next = bump(next, { braking: 1, distance: 0, lastX: s.position[0], lastZ: s.position[2], stopTimer: 0 })
    return next
  }
  const distance = next.scratch.distance! + Math.hypot(s.position[0] - next.scratch.lastX!, s.position[2] - next.scratch.lastZ!)
  let stopTimer = next.scratch.stopTimer!
  let stopDistance = next.scratch.stopDistance ?? distance
  if (Math.abs(s.forwardSpeed) < p.stopSpeed! && s.speed < p.stopSpeed!) {
    if (stopTimer === 0)
      stopDistance = distance
    stopTimer += 1 / rate
  }
  else {
    stopTimer = 0
  }
  next = bump(next, { distance, lastX: s.position[0], lastZ: s.position[2], stopTimer, stopDistance })
  if (s.forwardSpeed < -p.reverseSpeed!)
    next = flag(next, 'reverse')
  if (stopTimer >= p.stopHold!)
    return finish(next, s.tick, { stoppingDistance: stopDistance })
  return next
}

/**
 * Drift: score the time spent sliding at a controlled angle through the marked corner. Spins, reversing, wall contact
 * and wheelspin while stopped score nothing. A slide only counts once it has lasted long enough, and then counts from
 * its start.
 */
function drift(run: RunState, s: TickSample, def: ChallengeDefinition, rate: number): RunState {
  const p = def.params
  const dt = 1 / rate
  // `flip` is -1 when the corner bends towards +x (the car's left), so the angle runs from the entry round a quarter turn.
  const across = (s.position[0] - p.centreX!) * (p.flip ?? 1)
  const angle = Math.atan2(s.position[2] - p.centreZ!, across)
  const radius = Math.hypot(across, s.position[2] - p.centreZ!)
  const startAngle = p.startAngle ?? 0
  const progress = Math.min(Math.max(angle, startAngle), p.endAngle!)
  let next = bump(run, { progress: Math.max(run.scratch.progress ?? startAngle, progress) })
  const inZone = radius >= p.radiusMin! && radius <= p.radiusMax! && angle > startAngle && angle <= p.endAngle! + p.zoneOverrun!
  const slip = Math.abs(Math.atan2(Math.abs(s.lateralSpeed), Math.max(Math.abs(s.forwardSpeed), 1e-3)))
  const qualifying = inZone
    && s.forwardSpeed > p.minSpeed!
    && slip >= p.slipMin! && slip <= p.slipMax!
    && !s.wheelspin && !s.hitSolid && s.groundedWheels > 0
  const lastAngle = run.scratch.lastAngle ?? startAngle
  const advancing = angle - lastAngle > -p.backslide!
  next = bump(next, { lastAngle: angle })
  if (s.hitSolid && inZone)
    next = flag(next, 'wall')
  if (qualifying && advancing) {
    const before = next.scratch.streak ?? 0
    const streak = before + dt
    // Nothing is scored until a slide has lasted long enough; then the whole slide counts, from its start.
    const owed = streak >= p.minSliding! ? (before < p.minSliding! ? streak : dt) : 0
    const gained = owed * p.pointsPerSecond!
    next = bump(next, { streak, score: (next.scratch.score ?? 0) + gained })
  }
  else {
    next = bump(next, { streak: 0 })
  }
  const done = next.scratch.progress! >= p.endAngle! - p.finishShort!
  if (done)
    return finish(next, s.tick, { driftScore: next.scratch.score ?? 0 })
  return elapsed(run, s.tick, rate) > p.timeLimit! ? endRun(next, s.tick, 'time') : next
}

/** Coast: the motor is cut at the first gate, and the speed leaving the marked straight is the result. */
function coast(run: RunState, s: TickSample, def: ChallengeDefinition): RunState {
  const p = def.params
  let next = run
  if (next.nextCheckpoint >= 1 && next.scratch.cut !== 1) {
    next = bump(next, { cut: 1 })
    next = { ...next, metrics: { ...next.metrics, entrySpeed: s.forwardSpeed } }
    if (Math.abs(s.forwardSpeed - p.targetEntrySpeed!) > p.targetEntrySpeed! * p.entryTolerance!)
      next = flag(next, 'entry-speed')
  }
  if (next.scratch.cut === 1) {
    if (s.brake > p.brakeThreshold!)
      next = flag(next, 'brake-in-test')
    if (s.hitSolid)
      next = flag(next, 'wall')
  }
  return next
}

/** Jump: take-off at the end of the ramp, a landing, and a second of staying upright on wheels. */
function jump(run: RunState, s: TickSample, def: ChallengeDefinition, rate: number): RunState {
  const p = def.params
  const dt = 1 / rate
  let next = run
  const grounded = s.groundedWheels > 0
  const phase = next.scratch.phase ?? 0
  if (next.nextCheckpoint < 1)
    return next
  if (phase === 0) {
    next = bump(next, { phase: 1 })
    return next
  }
  if (grounded)
    next = bump(next, { groundX: s.position[0], groundZ: s.position[2], groundY: s.position[1] })
  if (phase === 1) {
    const air = grounded ? 0 : (next.scratch.airTicks ?? 0) + 1
    next = bump(next, { airTicks: air })
    if (air >= p.takeoffTicks!)
      next = bump(next, { phase: 2, takeX: next.scratch.groundX ?? s.position[0], takeZ: next.scratch.groundZ ?? s.position[2], airTime: 0 })
    return elapsed(next, s.tick, rate) > p.timeLimit! ? endRun(next, s.tick, 'time') : next
  }
  if (phase === 2) {
    const airTime = (next.scratch.airTime ?? 0) + (grounded ? 0 : dt)
    const down = grounded ? (next.scratch.downTicks ?? 0) + 1 : 0
    next = bump(next, { airTime, downTicks: down })
    if (down >= p.landingTicks! && airTime >= p.minAirSeconds!)
      next = bump(next, { phase: 3, landX: s.position[0], landZ: s.position[2], settle: 0 })
    return elapsed(next, s.tick, rate) > p.timeLimit! ? endRun(next, s.tick, 'time') : next
  }
  if (s.upsideDown)
    return endRun(next, s.tick, 'crashed')
  const settle = grounded ? (next.scratch.settle ?? 0) + dt : 0
  next = bump(next, { settle })
  if (settle >= p.settleSeconds! - 1e-9)
    return finish(next, s.tick, { jumpDistance: Math.hypot(next.scratch.landX! - next.scratch.takeX!, next.scratch.landZ! - next.scratch.takeZ!) })
  return next
}

/**
 * Advances a run by one tick. Pure: the same samples always give the same result. A finish is only ever recorded
 * when every checkpoint was crossed in order first, and an incomplete run never gets a time or a score.
 */
export function stepRun(run: RunState, sample: TickSample, definition: ChallengeDefinition, tickRate: number): RunState {
  const next = advance(run, sample, definition, tickRate)
  // However it ended, the result says how much of the car made it.
  return next.status === 'running' || next === run || sample.kept === undefined || next.metrics.kept !== undefined ? next : { ...next, metrics: { ...next.metrics, kept: Math.round(sample.kept * 100) } }
}

function advance(run: RunState, sample: TickSample, definition: ChallengeDefinition, tickRate: number): RunState {
  if (run.status !== 'running' || definition.rule === 'free')
    return run
  let next: RunState = { ...run, peakSpeed: Math.max(run.peakSpeed, sample.speed), previous: sample.position }
  const from = run.previous ?? sample.position

  const wallsMatter = ['braking', 'drift', 'coast'].includes(definition.rule)
  if (sample.hitSolid && wallsMatter && !next.practiceReasons.includes('wall') && definition.rule !== 'drift')
    next = flag(next, 'wall')

  // The crash lab's last throw is only for show: wherever the bits end up, the score stands.
  if (sample.position[1] < definition.fallBelow && next.scratch.finale !== 1)
    return endRun(next, sample.tick, 'fell')
  for (const box of definition.outOfBounds) {
    if (inside(sample.position, box))
      return endRun(next, sample.tick, 'out-of-bounds')
  }

  const checkpoint = definition.checkpoints[next.nextCheckpoint]
  if (checkpoint && crossesGate(from, sample.position, checkpoint))
    next = { ...next, nextCheckpoint: next.nextCheckpoint + 1 }

  if (['mud', 'climb'].includes(definition.rule)) {
    // Progress cannot get ahead of the next gate that has not been crossed, so a shortcut earns nothing.
    const gate = definition.checkpoints[next.nextCheckpoint] ?? definition.finish
    const limit = gate ? routeProgress(gate.centre[2], definition.params.progressFrom!, definition.params.progressTo!) : 1
    const here = Math.min(routeProgress(sample.position[2], definition.params.progressFrom!, definition.params.progressTo!), limit)
    next = { ...next, metrics: { ...next.metrics, progress: Math.max(next.metrics.progress ?? 0, here) } }
  }

  const allChecked = next.nextCheckpoint >= definition.checkpoints.length
  const crossedFinish = allChecked && definition.finish !== null && crossesGate(from, sample.position, definition.finish)

  switch (definition.rule) {
    case 'sprint':
    case 'mud':
    case 'climb':
      if (crossedFinish)
        return finish(next, sample.tick, { time: elapsed(next, sample.tick, tickRate), ...(definition.rule === 'sprint' ? {} : { progress: 1 }) })
      return next
    case 'acceleration':
      return acceleration(next, sample, definition.params, tickRate)
    case 'braking':
      return braking(next, sample, definition, tickRate)
    case 'drift':
      return drift(next, sample, definition, tickRate)
    case 'coast':
      return crossedFinish && next.scratch.cut === 1 ? finish(coast(next, sample, definition), sample.tick, { exitSpeed: sample.forwardSpeed }) : coast(next, sample, definition)
    case 'jump':
      return jump(next, sample, definition, tickRate)
    case 'race':
      if (crossedFinish)
        return finish(next, sample.tick, { time: elapsed(next, sample.tick, tickRate), place: 1 + (sample.rivalsHome ?? 0) })
      return elapsed(next, sample.tick, tickRate) > definition.params.timeLimit! ? endRun(next, sample.tick, 'time') : next
    case 'roll':
      return roll(next, sample, definition, tickRate)
    case 'stunt':
      return stunt(next, sample, definition, tickRate)
    case 'endurance':
      return endurance(next, sample, definition, tickRate)
    case 'smash':
      return smash(next, sample, definition, tickRate)
    default:
      return next
  }
}
