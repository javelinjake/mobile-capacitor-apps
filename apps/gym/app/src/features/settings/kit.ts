import type { TrainingSettings } from '@/lib/workout/library'

/** The settings that wait for their own Save, because they are typed. */
export function kitOf({ restSeconds, bar, plates, dumbbellStep, machineStep, cableStep, kettlebellStep }: TrainingSettings) {
  return { restSeconds, bar, plates, dumbbellStep, machineStep, cableStep, kettlebellStep }
}

/** Changes when the saved values do (a restore, another window), so the form starts again from them. */
export function kitKey(settings: TrainingSettings) {
  return JSON.stringify(kitOf(settings))
}
