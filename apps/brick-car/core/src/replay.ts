import type { Bystanders } from './replay-tracks'
import type { SampleInput } from './samples'
import { z } from 'zod'
import { MomentSchema } from './cinema'
import { ClumpTrackSchema, LooseTrackSchema, RivalTrackSchema, TrackKeeper } from './replay-tracks'
import { packSample, sampleStride } from './samples'

/** 2: keeps broken-off pieces, rivals and loose things too. A version 1 replay has none, and still plays. */
export const REPLAY_SCHEMA_VERSION = 2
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
  schemaVersion: z.union([z.literal(1), z.literal(REPLAY_SCHEMA_VERSION)]),
  id: z.string(),
  runId: z.string(),
  carSnapshotId: z.string(),
  wheelCount: z.number().int().min(0),
  /** Numbers per sample: time, position (3), rotation (4), then steer, spin and height for each wheel. */
  stride: z.number().int().min(8),
  samples: z.array(z.number()),
  events: z.array(ReplayEventSchema),
  cameraHints: z.array(z.object({ from: z.number(), to: z.number(), view: ReplayViewSchema })),
  clumps: z.array(ClumpTrackSchema).default([]),
  rivals: z.array(RivalTrackSchema).default([]),
  loose: z.array(LooseTrackSchema).default([]),
  /** The biggest crash or jump, shown in slow motion from several sides. */
  moment: MomentSchema.nullable().default(null),
  duration: z.number(),
  sizeBytes: z.number(),
  pinned: z.boolean(),
  createdAt: z.number(),
})
export type ReplayRecord = z.infer<typeof ReplayRecordSchema>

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

  private readonly tracks: TrackKeeper
  moment: ReplayRecord['moment'] = null

  constructor(readonly wheelCount: number, private readonly tickRate = 60, rivals: ReadonlyArray<{ starter: string, wheelCount: number }> = []) {
    this.tracks = new TrackKeeper(rivals)
  }

  private get everyTicks() {
    return Math.max(1, Math.round(this.tickRate / REPLAY_SAMPLE_HZ))
  }

  event(event: ReplayEvent) {
    this.events.push(event)
    if (event.kind === 'impact' || event.kind === 'reset')
      this.extraUntil = event.t + REPLAY_MARKS.detailSeconds
  }

  /** Call every tick with the time in seconds since the start and the current state. */
  record(tick: number, time: number, state: SampleInput & { speed: number, lateralSpeed: number, hitSolid: boolean, groundedWheels: number }, others?: Bystanders) {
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
    if (tick % this.everyTicks === 0 || time <= this.extraUntil) {
      this.samples.push(...packSample(time, state))
      if (others)
        this.tracks.record(time, others)
    }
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
      clumps: this.tracks.clumps,
      rivals: this.tracks.rivals,
      loose: this.tracks.looseTracks,
      moment: this.moment,
      duration,
      sizeBytes: (this.samples.length + this.tracks.size) * 8 + this.events.length * 40,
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
