// What an exercise is done with, how a set of it is measured and which movement it trains. No other module is
// imported here, so the catalogue, the stored model and the rules can all build on it.

export const EQUIPMENT = ['barbell', 'dumbbells', 'machine', 'cable', 'kettlebell', 'bodyweight', 'cardio'] as const
export type Equipment = typeof EQUIPMENT[number]

export const equipmentLabel: Record<Equipment, string> = {
  barbell: 'Barbell',
  dumbbells: 'Dumbbells',
  machine: 'Machine',
  cable: 'Cable',
  kettlebell: 'Kettlebell',
  bodyweight: 'Bodyweight',
  cardio: 'Cardio',
}

/** How a set is recorded. Its own thing: equipment only suggests one (`defaultMeasure`). */
export const MEASURES = ['load-reps', 'reps', 'time', 'load-time'] as const
export type Measure = typeof MEASURES[number]

export const measureLabel: Record<Measure, string> = {
  'load-reps': 'Weight and reps',
  'reps': 'Reps only',
  'time': 'Time',
  'load-time': 'Weight and time',
}

export const PATTERNS = ['push', 'pull', 'squat', 'hinge', 'carry', 'core', 'cardio'] as const
export type Pattern = typeof PATTERNS[number]

export const patternLabel: Record<Pattern, string> = {
  push: 'Push',
  pull: 'Pull',
  squat: 'Squat',
  hinge: 'Hinge',
  carry: 'Carry',
  core: 'Core',
  cardio: 'Cardio',
}

/** What a session, a saved workout or a programme keeps of an exercise: enough to read a set without the catalogue. */
export interface ExerciseRef {
  id: string
  name: string
  equipment: Equipment
  measure: Measure
  /** Implements held at once. With two, a load is per hand and counts twice towards the weight lifted. */
  hands: 1 | 2
}

type Measured = Pick<ExerciseRef, 'equipment' | 'measure'>

/** A set of this always has a weight. */
export function isLoaded(e: Pick<ExerciseRef, 'measure'>) {
  return e.measure === 'load-reps' || e.measure === 'load-time'
}

/** A set of this is a length of time, not a count. */
export function isTimed(e: Pick<ExerciseRef, 'measure'>) {
  return e.measure === 'time' || e.measure === 'load-time'
}

/** What the weight field is called: per hand when there are two, the whole bar for a barbell, the extra for bodyweight. */
export function loadLabel(e: Pick<ExerciseRef, 'equipment' | 'measure' | 'hands'>) {
  if (!isLoaded(e))
    return 'Added weight (kg) · Optional'
  return e.hands === 2 ? 'Load per hand (kg)' : e.equipment === 'barbell' ? 'Total load (kg)' : 'Load (kg)'
}

/** Whether a target written for one still means something for the other: 8–12 reps is not 8–12 seconds, nor a hold a run. */
export function sameUnit(a: Measured, b: Measured) {
  return isTimed(a) === isTimed(b) && (a.equipment === 'cardio') === (b.equipment === 'cardio')
}

/** Bodyweight reps (pull-ups, dips) can carry a belt, a vest or a dumbbell. The weight is optional and is the extra only. */
export function takesAddedWeight(e: Measured) {
  return e.measure === 'reps' && e.equipment === 'bodyweight'
}

/** The measurements that make sense for a piece of equipment, the usual one first. */
export function measuresFor(equipment: Equipment): Measure[] {
  if (equipment === 'cardio')
    return ['time']
  return equipment === 'bodyweight' ? ['reps', 'time'] : ['load-reps', 'load-time', 'reps', 'time']
}

/** The measurement a new custom exercise starts with, from its equipment and what its name says. */
export function defaultMeasure(equipment: Equipment, name = ''): Measure {
  const options = measuresFor(equipment)
  // A "hang" is a hold on a bar, except in a barbell lift, where it is where the lift starts: a hang clean has weight and reps.
  if (options.includes('time') && (/\b(?:plank|hold|dead hang|wall sit|l-sit)\b/i.test(name) || (equipment === 'bodyweight' && /\bhang\b/i.test(name))))
    return 'time'
  if (options.includes('load-time') && /\b(?:carry|carries|farmer'?s?|yoke|walks?)\b/i.test(name))
    return 'load-time'
  return options[0]!
}

export function defaultHands(equipment: Equipment): 1 | 2 {
  return equipment === 'dumbbells' ? 2 : 1
}

/**
 * Movement pattern from a name, for a custom exercise nobody has classified. Null when the name says nothing: a guess
 * would file it under the wrong movement in Progress. Single-leg knee work and calves count as squat, Olympic lifts
 * as hinge.
 */
export function guessPattern(name: string): Pattern | null {
  const n = name.toLowerCase()
  if (/\b(?:run|bike|cycling|cycle|rower|rowing machine|treadmill|cross trainer|elliptical|swim|skipping|stair)/.test(n))
    return 'cardio'
  if (/crunch|sit-up|leg raise|knee raise|mountain|burpee|bird dog|dead bug|plank|pallof|woodchop|twist/.test(n))
    return 'core'
  if (/carry|farmer|yoke/.test(n))
    return 'carry'
  if (/deadlift|good morning|hip thrust|glute|clean|snatch|jerk|swing|leg curl|hamstring|back extension/.test(n))
    return 'hinge'
  if (/squat|lunge|step-up|calf|leg press|leg extension|wall sit/.test(n))
    return 'squat'
  if (/curl|row|pull|chin|shrug|reverse fly|face pull|dead hang/.test(n))
    return 'pull'
  if (/press|push|dip|fly|tricep|raise|extension/.test(n))
    return 'push'
  return null
}
