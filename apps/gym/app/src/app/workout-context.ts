import type { WorkoutController } from '@/lib/workout/controller'
import { createContext, use, useSyncExternalStore } from 'react'

export const WorkoutContext = createContext<WorkoutController | null>(null)

export function useWorkout() {
  const controller = use(WorkoutContext)
  if (!controller)
    throw new Error('Workout context missing')
  const state = useSyncExternalStore(controller.subscribe, controller.snapshot)
  return { ...state, commit: controller.commit, reload: controller.load, latest: controller.snapshot }
}
