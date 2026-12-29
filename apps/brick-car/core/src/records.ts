import { z } from 'zod'
import { CarDocumentSchema } from './types'

export const SETTINGS_VERSION = 1

export const CameraModeSchema = z.enum(['chase', 'close', 'high', 'smart'])

export const PlayerPreferencesSchema = z.object({
  schemaVersion: z.literal(SETTINGS_VERSION),
  buildMode: z.enum(['easy', 'free']).default('easy'),
  steeringHelp: z.boolean().default(true),
  camera: CameraModeSchema.default('chase'),
  cameraLocked: z.boolean().default(false),
  leftHanded: z.boolean().default(false),
  controlScale: z.number().min(0.8).max(1.4).default(1),
  musicVolume: z.number().min(0).max(1).default(0.6),
  effectsVolume: z.number().min(0).max(1).default(0.8),
  muted: z.boolean().default(false),
  reducedMotion: z.boolean().default(false),
  /** `simple` has no shadows and softer pictures, for a phone that cannot keep up. */
  graphics: z.enum(['full', 'simple']).default('full'),
  /** The player set `graphics` themselves, so the game leaves it alone. */
  graphicsChosen: z.boolean().default(false),
  /** Shows frames a second while driving, to test how well a phone keeps up. */
  showFrameRate: z.boolean().default(false),
  /** No longer used: the Vibration switch is kept by the app's haptics preference. Read once to carry an old "off" over. */
  vibration: z.boolean().default(true),
  /** Ids of tutorial prompts already shown. */
  tutorialSeen: z.array(z.string()).default([]),
  /** The parts placed most recently, newest first: they lead the quick tab. */
  recentParts: z.array(z.string()).default([]),
  lastCarId: z.string().nullable().default(null),
  lastChallengeId: z.string().nullable().default(null),
})
export type PlayerPreferences = z.infer<typeof PlayerPreferencesSchema>

export const defaultPreferences = (): PlayerPreferences => PlayerPreferencesSchema.parse({ schemaVersion: SETTINGS_VERSION })

/**
 * Saved settings, read leniently: a setting that no longer reads (or a save from another version) falls back to its
 * default on its own, and the rest are kept. Reading them strictly would reset every setting over one bad value.
 */
export function readPreferences(raw: unknown): PlayerPreferences {
  const parsed = PlayerPreferencesSchema.safeParse(raw)
  if (parsed.success)
    return parsed.data
  const source = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {}
  const kept: Record<string, unknown> = {}
  for (const [key, field] of Object.entries(PlayerPreferencesSchema.shape)) {
    if (key === 'schemaVersion' || source[key] === undefined)
      continue
    const value = field.safeParse(source[key])
    if (value.success)
      kept[key] = value.data
  }
  return PlayerPreferencesSchema.parse({ ...kept, schemaVersion: SETTINGS_VERSION })
}

/** The settings that decide whether two runs can be compared. */
export const RunSettingsSchema = z.object({
  steeringHelp: z.boolean(),
  motor: z.boolean(),
  camera: CameraModeSchema,
})
export type RunSettings = z.infer<typeof RunSettingsSchema>

export const RunRecordSchema = z.object({
  id: z.string(),
  carSnapshotId: z.string(),
  carId: z.string(),
  carName: z.string(),
  challengeId: z.string(),
  challengeVersion: z.number(),
  physicsVersion: z.number(),
  surfaceSignature: z.string(),
  settings: RunSettingsSchema,
  startedAt: z.number(),
  endedAt: z.number(),
  status: z.enum(['finished', 'ended']),
  endReason: z.string().nullable(),
  /** Only the measured numbers. A metric that was not measured is absent, never zero. */
  metrics: z.record(z.string(), z.number()),
  peakSpeed: z.number(),
  resets: z.number(),
  practiceReasons: z.array(z.string()),
  eligible: z.boolean(),
  replayId: z.string().nullable(),
  /**
   * The finished run before this one with the same signature, found when it was saved: null when there was none,
   * absent for a run saved before this was kept (the results screen then looks it up).
   */
  previousRunId: z.string().nullable().optional(),
  /** Part count, mass and so on of the car, to describe it in the results without opening the snapshot. */
  build: z.object({ partCount: z.number(), mass: z.number(), wheelCount: z.number(), wheelSignature: z.string() }),
})
export type RunRecord = z.infer<typeof RunRecordSchema>

export const ProgressRecordSchema = z.object({
  /** Challenge id, version, physics version and settings, joined. */
  signature: z.string(),
  challengeId: z.string(),
  bestRunId: z.string().nullable(),
  bestValue: z.number().nullable(),
  finished: z.boolean(),
  great: z.boolean(),
  lastRunId: z.string().nullable(),
  /** The latest finished run, so the next one knows which run it is compared with. Absent in a record saved before it was kept. */
  lastFinishedRunId: z.string().nullable().optional(),
  attempts: z.number(),
})
export type ProgressRecord = z.infer<typeof ProgressRecordSchema>

export const CarSnapshotSchema = z.object({
  id: z.string(),
  car: CarDocumentSchema,
  takenAt: z.number(),
})
export type CarSnapshot = z.infer<typeof CarSnapshotSchema>
