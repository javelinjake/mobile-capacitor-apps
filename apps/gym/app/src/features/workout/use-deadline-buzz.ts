import type { WorkoutCommand } from '@/lib/workout/commands'
import { useEffect, useRef } from 'react'
import { useWorkout } from '@/app/workout-context'
import { haptics } from '@/lib/feedback/haptics'

/**
 * Buzz once when a stored deadline passes with this panel on screen, and record that it did, so a second window or a
 * relaunch does not buzz again. A deadline that had already passed when the panel opened is not news.
 */
export function useDeadlineBuzz(due: boolean, alerted: boolean, kind: Extract<WorkoutCommand['kind'], 'rest-alert' | 'timer-alert'>) {
  const { library, commit, saving, stale } = useWorkout()
  const { revision, settings } = library
  const wasRunning = useRef(!due)
  useEffect(() => {
    if (!due)
      wasRunning.current = true
    if (!due || !wasRunning.current || alerted || saving || stale)
      return
    wasRunning.current = false
    void commit({ kind }, revision).then((saved) => {
      if (saved && settings.restFeedback)
        haptics.buzz('success')
    })
  }, [due, alerted, saving, stale, commit, kind, revision, settings.restFeedback])
}
