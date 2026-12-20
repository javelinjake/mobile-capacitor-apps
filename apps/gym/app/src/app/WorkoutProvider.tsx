import type { ReactNode } from 'react'
import type { WorkoutController } from '@/lib/workout/controller'
import { useEffect, useState } from 'react'
import { WorkoutContext } from '@/app/workout-context'
import { createWorkoutController } from '@/lib/workout/controller'
import { workoutRepository } from '@/lib/workout/repository'

export function WorkoutProvider({ children, controller }: { children: ReactNode, controller?: WorkoutController }) {
  const [store] = useState(() => controller ?? createWorkoutController(workoutRepository))
  useEffect(() => {
    void store.load()
    // Best effort only. Never substitute volatile memory for a failed durable save.
    void navigator.storage?.persist?.().catch(() => {})
    const refresh = () => {
      if (document.visibilityState === 'visible')
        void store.refresh()
    }
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [store])

  return <WorkoutContext value={store}>{children}</WorkoutContext>
}
