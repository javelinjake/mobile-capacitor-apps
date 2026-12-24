import type { ExerciseRef } from './measures'
import type { SetTimer } from './model'
import { MAX_SECONDS } from './model'

/** Seconds to put the phone down and get into position before a hold or a carry starts counting. Cardio starts at once. */
const LEAD_IN = 5

export function leadIn(exercise: Pick<ExerciseRef, 'equipment'>) {
  return exercise.equipment === 'cardio' ? 0 : LEAD_IN
}

export function startTimer(setId: string, targetSeconds: number | null, exercise: Pick<ExerciseRef, 'equipment'>, now: number): SetTimer {
  return { setId, startedAt: now + leadIn(exercise) * 1000, stoppedAt: null, targetSeconds, alerted: false }
}

/** What the clock says at `now`, from the stored start alone. Before the start it counts the lead-in down. */
export function readTimer(timer: SetTimer, now: number) {
  const ms = (timer.stoppedAt ?? now) - timer.startedAt
  const elapsed = Math.min(MAX_SECONDS, Math.max(0, Math.floor(ms / 1000)))
  return {
    /** Whole seconds until it starts; 0 once it has. */
    startsIn: ms < 0 ? Math.ceil(-ms / 1000) : 0,
    elapsed,
    running: timer.stoppedAt === null,
    reachedTarget: timer.targetSeconds !== null && elapsed >= timer.targetSeconds,
  }
}
