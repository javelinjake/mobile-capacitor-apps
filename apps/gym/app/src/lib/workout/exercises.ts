import type { Exercise } from './catalogue/entry'
import type { ExerciseRef, Pattern } from './measures'
import { bodyweight, cardio } from './catalogue/bodyweight-cardio'
import { entry } from './catalogue/entry'
import { barbell, dumbbells, kettlebells } from './catalogue/free-weights'
import { cables, machines } from './catalogue/machines'
import { equipmentLabel, guessPattern } from './measures'

export type { Exercise } from './catalogue/entry'

/** The lifts most people start with, first in the picker before there is any history. */
const common: Exercise[] = [
  entry('barbell', 'bench-press', 'Bench press', 'push', 'chest press|flat bench'),
  entry('barbell', 'back-squat', 'Back squat', 'squat', 'squat'),
  entry('barbell', 'deadlift', 'Deadlift', 'hinge'),
  entry('barbell', 'overhead-press', 'Overhead press', 'push', 'shoulder press|military press'),
  entry('barbell', 'barbell-row', 'Barbell row', 'pull', 'bent over row'),
  entry('dumbbells', 'dumbbell-press', 'Dumbbell bench press', 'push', 'chest press'),
  entry('dumbbells', 'dumbbell-row', 'Dumbbell row', 'pull', 'one arm row'),
  entry('dumbbells', 'dumbbell-curl', 'Dumbbell curl', 'pull', 'biceps curl'),
  entry('bodyweight', 'push-up', 'Push-ups', 'push', 'press ups|push up'),
  entry('bodyweight', 'pull-up', 'Pull-ups', 'pull', 'chin ups|pull up'),
  entry('bodyweight', 'dip', 'Tricep dips', 'push', 'dips'),
  entry('bodyweight', 'lunge', 'Lunges', 'squat', 'lunge'),
]

export const exercises: Exercise[] = [...common, ...barbell, ...dumbbells, ...machines, ...cables, ...kettlebells, ...bodyweight, ...cardio]

const byId = new Map(exercises.map(e => [e.id, e]))

export function findExercise(id: string, custom: Exercise[] = []) {
  return byId.get(id) ?? custom.find(e => e.id === id)
}

/** Every word must match somewhere in the name, the equipment or an alias. */
export function searchExercises(query: string, catalogue = exercises) {
  const words = query.toLowerCase().trim().split(/[\s-]+/).filter(Boolean)
  return catalogue.filter((exercise) => {
    const text = [exercise.name, equipmentLabel[exercise.equipment], ...exercise.aliases].join(' ').toLowerCase()
    return words.every(word => text.includes(word))
  })
}

/** The part of an exercise a session, a saved workout or a programme keeps. */
export function refOf({ id, name, equipment, measure, hands }: ExerciseRef): ExerciseRef {
  return { id, name, equipment, measure, hands }
}

/**
 * A logged exercise as future work. An old session keeps two hands on a goblet squat so its totals stay as they were,
 * but anything planned from it takes the catalogue's word on how it is held.
 */
export function planRefOf(exercise: ExerciseRef): ExerciseRef {
  return { ...refOf(exercise), hands: findExercise(exercise.id)?.hands ?? exercise.hands }
}

/** The movement an exercise trains: from the catalogue, else the person's own choice, else its name. Null when unknown. */
export function patternOf(exercise: Pick<ExerciseRef, 'id' | 'name' | 'equipment'>, custom: Exercise[] = []): Pattern | null {
  const known = findExercise(exercise.id, custom)
  return known?.pattern ?? (exercise.equipment === 'cardio' ? 'cardio' : guessPattern(exercise.name))
}
