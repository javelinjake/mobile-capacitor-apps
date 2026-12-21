import type { CarDocument, ChallengeDefinition, CompiledVehicle, ReplayRecorder, RunRecord, RunSettings, RunState } from '@ld/brick-car-core'
import { buildSummary, isEligible, makeId, PHYSICS_V1, settingsSignature, updateProgress } from '@ld/brick-car-core'
import { idRandom } from '@/lib/ids'
import { commitRun, getProgress } from '@/lib/storage/db'
import { rebalanceReplays, storeReplay } from '@/lib/storage/replays'

export interface FinishedRun {
  record: RunRecord
  isPersonalBest: boolean
  isGreat: boolean
}

/**
 * Turns a finished (or ended) run into a saved result: the run, the exact car it used, and the personal-best update,
 * written together. A run that did not finish keeps its honest status and any progress it recorded, and no time.
 */
export async function saveRun(input: {
  car: CarDocument
  vehicle: CompiledVehicle
  definition: ChallengeDefinition
  run: RunState
  settings: RunSettings
  startedAt: number
  endedAt: number
  recorder?: ReplayRecorder | null
}): Promise<FinishedRun> {
  const { car, vehicle, definition, run, settings } = input
  const signature = settingsSignature(definition, settings)
  const finished = run.status === 'finished'
  const metrics: Record<string, number> = {}
  for (const [key, value] of Object.entries(run.metrics)) {
    if (typeof value === 'number' && Number.isFinite(value))
      metrics[key] = value
  }
  const runId = makeId('run', idRandom)
  const previousProgress = await getProgress(signature)
  const record: RunRecord = {
    id: runId,
    carSnapshotId: car.revisionId,
    carId: car.carId,
    carName: car.name,
    challengeId: definition.id,
    challengeVersion: definition.version,
    physicsVersion: PHYSICS_V1.version,
    surfaceSignature: 'v1',
    settings,
    startedAt: input.startedAt,
    endedAt: input.endedAt,
    status: finished ? 'finished' : 'ended',
    endReason: run.endReason,
    metrics,
    peakSpeed: run.peakSpeed,
    resets: run.resets,
    practiceReasons: run.practiceReasons,
    eligible: isEligible(run),
    replayId: null,
    // The run this one is compared with, so the results need not read every run to find it. Unknown (absent) when the
    // progress record was saved before it kept track.
    previousRunId: previousProgress ? previousProgress.lastFinishedRunId : null,
    build: buildSummary(vehicle),
  }
  const outcome = updateProgress(previousProgress ?? undefined, record, definition, signature)

  // The replay is kept first and on its own: if it cannot be saved the result still is, just without a replay.
  let withReplay = record
  if (input.recorder) {
    try {
      const duration = ((run.endTick ?? 0) - (run.startTick ?? 0)) / PHYSICS_V1.tickHz
      input.recorder.event({ t: duration, kind: finished ? 'finish' : 'end' })
      const replay = input.recorder.finish(duration, { id: makeId('rpl', idRandom), runId, carSnapshotId: car.revisionId, createdAt: input.endedAt })
      await storeReplay(replay, signature)
      withReplay = { ...record, replayId: replay.id }
    }
    catch {
      withReplay = record
    }
  }

  await commitRun({ run: withReplay, snapshot: { id: car.revisionId, car, takenAt: input.endedAt }, progress: outcome.progress })
  try {
    await rebalanceReplays(signature, outcome.progress.bestRunId)
  }
  catch {
    // Trimming replays is housekeeping; the result is already safe.
  }
  return { record: withReplay, isPersonalBest: outcome.isPersonalBest, isGreat: outcome.isGreat }
}
