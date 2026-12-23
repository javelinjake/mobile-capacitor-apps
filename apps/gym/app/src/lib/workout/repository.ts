import type { AtomicStorage } from '@ld/offline'
import type { WorkoutCommand } from './commands'
import type { Library } from './library'
import type { Workout } from './model'
import type { SessionContext } from './session'
import { createAtomicIdbStorage } from '@ld/offline'
import { changeLibrary } from './commands'
import { readLibrary } from './library'

export type { WorkoutCommand } from './commands'

export const WORKOUT_KEY = 'active-workout'

export interface WorkoutRepository {
  read: () => Promise<Workout | null>
  commit: (expectedRevision: number, command: WorkoutCommand) => Promise<Workout>
  readLibrary: () => Promise<Library>
  commitLibrary: (expectedRevision: number, command: WorkoutCommand) => Promise<Library>
}
export class WorkoutChanged extends Error {
  constructor() {
    super('This workout changed in another window. Reload the saved workout before continuing.')
  }
}

/** Every change is one read, one pure function and one write in a single transaction, checked before it is stored. */
export function createWorkoutRepository(storage: AtomicStorage, { id, now }: { id: () => string, now: () => number }): WorkoutRepository {
  const ctx: SessionContext = { id, now, changed: () => new WorkoutChanged() }
  const read = async () => readLibrary(await storage.read(WORKOUT_KEY))

  /** The same tap arriving twice: the set is already there, so the second one changes nothing. */
  function alreadyLogged(lib: Library, command: WorkoutCommand) {
    return command.kind === 'log' && [...lib.history, ...(lib.active ? [lib.active] : [])].some(w => w.moves.some(m => m.id === command.moveId && m.sets.some(s => s.id === command.setId)))
  }

  async function commitLibrary(expectedRevision: number, command: WorkoutCommand) {
    return storage.change(WORKOUT_KEY, (raw) => {
      const lib = readLibrary(raw)
      if (alreadyLogged(lib, command))
        return lib
      if (lib.revision !== expectedRevision)
        throw new WorkoutChanged()
      const next = changeLibrary(lib, command, ctx)
      const revision = lib.revision + 1
      return readLibrary({ ...next, revision, active: next.active && { ...next.active, revision } })
    })
  }
  return { read: async () => (await read()).active, readLibrary: read, commit: async (revision, command) => (await commitLibrary(revision, command)).active!, commitLibrary }
}

export const workoutRepository = createWorkoutRepository(createAtomicIdbStorage('gym-training', 'workouts'), { id: () => Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join(''), now: () => Date.now() })
