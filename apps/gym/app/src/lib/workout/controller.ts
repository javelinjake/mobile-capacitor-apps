import type { Library } from './library'
import type { Workout } from './model'
import type { WorkoutCommand, WorkoutRepository } from './repository'
import { emptyLibrary } from './library'
import { WorkoutChanged } from './repository'

export interface WorkoutState {
  status: 'loading' | 'ready' | 'unavailable'
  workout: Workout | null
  library: Library
  saving: boolean
  error: string | null
  stale: boolean
}

export function createWorkoutController(repository: WorkoutRepository) {
  let state: WorkoutState = { status: 'loading', workout: null, library: emptyLibrary(), saving: false, error: null, stale: false }
  let reading = false
  const listeners = new Set<() => void>()

  function publish(patch: Partial<WorkoutState>) {
    state = { ...state, ...patch }
    listeners.forEach(listener => listener())
  }

  async function load() {
    if (reading || state.saving)
      return
    reading = true
    publish({ status: 'loading', error: null, stale: false })
    try {
      const library = await repository.readLibrary()
      publish({ status: 'ready', workout: library.active, library })
    }
    catch {
      publish({ status: 'unavailable', error: 'Your workout could not be opened. No saved data has been reset. Try again.' })
    }
    finally {
      reading = false
    }
  }

  /** Pick up changes made in another window without a loading screen, so a stale tab does not lock its controls. */
  async function refresh() {
    if (reading || state.saving || state.status !== 'ready')
      return
    reading = true
    try {
      const library = await repository.readLibrary()
      if (library.revision !== state.library.revision || state.stale)
        publish({ workout: library.active, library, stale: false, error: null })
    }
    catch {
      // Keep what is on screen; the next save reports the problem.
    }
    finally {
      reading = false
    }
  }

  async function commit(command: WorkoutCommand, expectedRevision: number): Promise<boolean> {
    if (state.status !== 'ready' || state.saving || state.stale)
      return false
    publish({ saving: true, error: null })
    try {
      const library = await repository.commitLibrary(expectedRevision, command)
      publish({ workout: library.active, library, saving: false })
      return true
    }
    catch (error) {
      publish({
        saving: false,
        stale: error instanceof WorkoutChanged,
        error: error instanceof WorkoutChanged ? error.message : 'Could not save your change on this device. Your last saved workout is intact. Try again.',
      })
      return false
    }
  }

  return {
    snapshot: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    load,
    refresh,
    commit,
  }
}

export type WorkoutController = ReturnType<typeof createWorkoutController>
