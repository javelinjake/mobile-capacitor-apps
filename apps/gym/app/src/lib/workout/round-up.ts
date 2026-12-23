import type { ExerciseRef } from './measures'
import type { Workout } from './model'
import type { Programme } from './programme'
import type { RecordKind } from './records'
import { setCount } from './model'
import { exerciseProgress } from './progress'

export interface Change { exercise: ExerciseRef, kind: RecordKind, from: number, to: number }

/** What a block of a programme came to, from the sessions started for it. Nothing here is stored. */
export function roundUp(p: Programme, history: Workout[]) {
  const sessions = history.filter(w => w.endedAt !== null && w.scheduled?.programmeId === p.id && w.scheduled.cycle >= p.blockStart)
  const exercises = new Map(sessions.flatMap(w => w.moves.filter(m => m.sets.length).map(m => [m.exercise.id, m.exercise] as const)))
  const changes = [...exercises.values()].flatMap((exercise): Change[] => {
    const { kind, sessions: done } = exerciseProgress(sessions, exercise)
    const values = done.flatMap(s => s.value === null ? [] : [s.value])
    return values.length > 1 ? [{ exercise, kind, from: values[0]!, to: values.at(-1)! }] : []
  })
  return {
    sessions: sessions.length,
    sets: sessions.reduce((n, w) => n + setCount(w), 0),
    minutes: Math.round(sessions.reduce((n, w) => n + (w.endedAt! - w.startedAt), 0) / 60_000),
    changes,
  }
}
