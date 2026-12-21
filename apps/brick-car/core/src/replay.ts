import { z } from 'zod'

export const REPLAY_SCHEMA_VERSION = 1
export const REPLAY_SAMPLE_HZ = 15

export const ReplayEventSchema = z.object({
  /** Seconds from the start of the run. */
  t: z.number(),
  kind: z.enum(['start', 'checkpoint', 'finish', 'impact', 'reset', 'airborne', 'landing', 'slide', 'end']),
  value: z.number().optional(),
})
export type ReplayEvent = z.infer<typeof ReplayEventSchema>

export const ReplayViewSchema = z.enum(['chase', 'side', 'low', 'top'])
export type ReplayView = z.infer<typeof ReplayViewSchema>

export const ReplayRecordSchema = z.object({
  schemaVersion: z.literal(REPLAY_SCHEMA_VERSION),
  id: z.string(),
  runId: z.string(),
  carSnapshotId: z.string(),
  wheelCount: z.number().int().min(0),
  /** Numbers per sample: time, position (3), rotation (4), then steer, spin and height for each wheel. */
  stride: z.number().int().min(8),
  samples: z.array(z.number()),
  events: z.array(ReplayEventSchema),
  cameraHints: z.array(z.object({ from: z.number(), to: z.number(), view: ReplayViewSchema })),
  duration: z.number(),
  sizeBytes: z.number(),
  pinned: z.boolean(),
  createdAt: z.number(),
})
export type ReplayRecord = z.infer<typeof ReplayRecordSchema>

export const sampleStride = (wheelCount: number) => 8 + wheelCount * 3

export interface ReplayFrame {
  position: [number, number, number]
  rotation: [number, number, number, number]
  wheels: Array<{ steer: number, spin: number, localY: number }>
}

export interface SampleInput {
  position: readonly number[]
  rotation: readonly number[]
  wheels: ReadonlyArray<{ steerAngle: number, spin: number, local: readonly number[] }>
}

/** One moment of the run as plain numbers, ready to store. */
export function packSample(time: number, state: SampleInput): number[] {
  const out = [time, state.position[0]!, state.position[1]!, state.position[2]!, state.rotation[0]!, state.rotation[1]!, state.rotation[2]!, state.rotation[3]!]
  for (const wheel of state.wheels)
    out.push(wheel.steerAngle, wheel.spin, wheel.local[1]!)
  return out
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t

function slerp(a: readonly number[], b: readonly number[], t: number): [number, number, number, number] {
  let [bx, by, bz, bw] = [b[0]!, b[1]!, b[2]!, b[3]!]
  let dot = a[0]! * bx + a[1]! * by + a[2]! * bz + a[3]! * bw
  if (dot < 0) {
    [bx, by, bz, bw, dot] = [-bx, -by, -bz, -bw, -dot]
  }
  if (dot > 0.9995) {
    const q: [number, number, number, number] = [lerp(a[0]!, bx, t), lerp(a[1]!, by, t), lerp(a[2]!, bz, t), lerp(a[3]!, bw, t)]
    const length = Math.hypot(...q)
    return [q[0] / length, q[1] / length, q[2] / length, q[3] / length]
  }
  const theta = Math.acos(dot)
  const sin = Math.sin(theta)
  const wa = Math.sin((1 - t) * theta) / sin
  const wb = Math.sin(t * theta) / sin
  return [a[0]! * wa + bx * wb, a[1]! * wa + by * wb, a[2]! * wa + bz * wb, a[3]! * wa + bw * wb]
}

/** The state of the run at a time, blended between the two nearest samples. Clamped to the recorded range. */
export function frameAt(replay: Pick<ReplayRecord, 'samples' | 'stride' | 'wheelCount'>, time: number): ReplayFrame {
  const { samples, stride, wheelCount } = replay
  const count = Math.floor(samples.length / stride)
  if (count === 0)
    return { position: [0, 0, 0], rotation: [0, 0, 0, 1], wheels: [] }
  let low = 0
  let high = count - 1
  while (high - low > 1) {
    const mid = (low + high) >> 1
    if (samples[mid * stride]! <= time)
      low = mid
    else
      high = mid
  }
  const a = low * stride
  const b = Math.min(low + 1, count - 1) * stride
  const span = samples[b]! - samples[a]!
  const t = span > 1e-9 ? Math.min(1, Math.max(0, (time - samples[a]!) / span)) : 0
  const wheels = Array.from({ length: wheelCount }, (_, i) => {
    const o = 8 + i * 3
    return { steer: lerp(samples[a + o]!, samples[b + o]!, t), spin: lerp(samples[a + o + 1]!, samples[b + o + 1]!, t), localY: lerp(samples[a + o + 2]!, samples[b + o + 2]!, t) }
  })
  return {
    position: [lerp(samples[a + 1]!, samples[b + 1]!, t), lerp(samples[a + 2]!, samples[b + 2]!, t), lerp(samples[a + 3]!, samples[b + 3]!, t)],
    rotation: slerp(samples.slice(a + 4, a + 8), samples.slice(b + 4, b + 8), t),
    wheels,
  }
}

/**
 * When the recorder marks a moment of a run. They only steer the replay's camera and keep detail around a hit: no
 * result depends on them.
 */
export const REPLAY_MARKS = {
  /** A change in speed bigger than this in one tick (m/s) is a hit. */
  impactSpeedChange: 1.5,
  /** Off the ground for longer than this (s) is a jump, and touching down after it a landing. */
  airborneSeconds: 0.12,
  /** Every tick is kept for this long (s) after a hit or a reset, so the moment is not smoothed away. */
  detailSeconds: 0.5,
  /** A slide: sideways faster than this (m/s)... */
  slideLateralSpeed: 0.4,
  /** ...while going faster than this (m/s)... */
  slideMinSpeed: 1.5,
  /** ...at most once in this many seconds. */
  slideGapSeconds: 2,
} as const

/**
 * Collects a run as it happens: 15 samples a second, and every tick for half a second around an impact or reset so the
 * moment is not smoothed away. Pure: no clock, no storage.
 */
export class ReplayRecorder {
  readonly samples: number[] = []
  readonly events: ReplayEvent[] = []
  private extraUntil = -1
  private lastSpeed: number | null = null
  private airborneSince: number | null = null
  private lastSlide = -Infinity
  private wasHit = false

  constructor(readonly wheelCount: number, private readonly tickRate = 60) {}

  private get everyTicks() {
    return Math.max(1, Math.round(this.tickRate / REPLAY_SAMPLE_HZ))
  }

  event(event: ReplayEvent) {
    this.events.push(event)
    if (event.kind === 'impact' || event.kind === 'reset')
      this.extraUntil = event.t + REPLAY_MARKS.detailSeconds
  }

  /** Call every tick with the time in seconds since the start and the current state. */
  record(tick: number, time: number, state: SampleInput & { speed: number, lateralSpeed: number, hitSolid: boolean, groundedWheels: number }) {
    if (Math.abs(state.lateralSpeed) > REPLAY_MARKS.slideLateralSpeed && state.speed > REPLAY_MARKS.slideMinSpeed && time - this.lastSlide > REPLAY_MARKS.slideGapSeconds) {
      this.lastSlide = time
      this.event({ t: time, kind: 'slide' })
    }
    // A hit: a wall touched, or the speed changing sharply in one tick.
    const change = this.lastSpeed === null ? 0 : Math.abs(state.speed - this.lastSpeed)
    if ((state.hitSolid && !this.wasHit) || change > REPLAY_MARKS.impactSpeedChange)
      this.event({ t: time, kind: 'impact', value: change })
    if (state.groundedWheels === 0 && this.wheelCount > 0) {
      this.airborneSince ??= time
      if (time - this.airborneSince > REPLAY_MARKS.airborneSeconds && !this.events.some(e => e.kind === 'airborne' && e.t === this.airborneSince))
        this.event({ t: this.airborneSince, kind: 'airborne' })
    }
    else if (this.airborneSince !== null) {
      if (time - this.airborneSince > REPLAY_MARKS.airborneSeconds)
        this.event({ t: time, kind: 'landing' })
      this.airborneSince = null
    }
    this.wasHit = state.hitSolid
    this.lastSpeed = state.speed
    if (tick % this.everyTicks === 0 || time <= this.extraUntil)
      this.samples.push(...packSample(time, state))
  }

  finish(duration: number, input: { id: string, runId: string, carSnapshotId: string, createdAt: number }): ReplayRecord {
    const stride = sampleStride(this.wheelCount)
    return {
      schemaVersion: REPLAY_SCHEMA_VERSION,
      id: input.id,
      runId: input.runId,
      carSnapshotId: input.carSnapshotId,
      wheelCount: this.wheelCount,
      stride,
      samples: this.samples,
      events: this.events,
      cameraHints: cameraHintsFrom(this.events, duration),
      duration,
      sizeBytes: this.samples.length * 8 + this.events.length * 40,
      pinned: false,
      createdAt: input.createdAt,
    }
  }
}

/**
 * Shots around what happened: a side view for a jump, low and close for a hit, overhead for a slide, and a chase view
 * the rest of the time. Pure: the same events always give the same plan.
 */
export function cameraHintsFrom(events: readonly ReplayEvent[], duration: number): ReplayRecord['cameraHints'] {
  const shots: ReplayRecord['cameraHints'] = []
  for (const event of events) {
    const view: ReplayView | null = event.kind === 'airborne' ? 'side' : event.kind === 'impact' ? 'low' : event.kind === 'slide' ? 'top' : event.kind === 'finish' ? 'side' : null
    if (!view)
      continue
    const from = Math.max(0, event.t - 0.6)
    const to = Math.min(duration, event.t + (event.kind === 'airborne' ? 1.6 : 1.2))
    const last = shots[shots.length - 1]
    if (last && from < last.to)
      continue
    shots.push({ from, to, view })
  }
  return shots
}

export const viewAt = (hints: ReplayRecord['cameraHints'], time: number): ReplayView => hints.find(hint => time >= hint.from && time <= hint.to)?.view ?? 'chase'

/** The oldest replays that are not pinned, to delete until the total fits the budget. */
export function replaysToEvict(replays: ReadonlyArray<{ id: string, sizeBytes: number, pinned: boolean, createdAt: number }>, budgetBytes: number): string[] {
  let total = replays.reduce((sum, replay) => sum + replay.sizeBytes, 0)
  const candidates = replays.filter(replay => !replay.pinned).sort((a, b) => a.createdAt - b.createdAt)
  const evict: string[] = []
  for (const replay of candidates) {
    if (total <= budgetBytes)
      break
    evict.push(replay.id)
    total -= replay.sizeBytes
  }
  return evict
}

export const REPLAY_BUDGET_BYTES = 100 * 1024 * 1024
