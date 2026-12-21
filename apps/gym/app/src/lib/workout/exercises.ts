export const EQUIPMENT = ['barbell', 'dumbbells', 'bodyweight'] as const
export type Equipment = typeof EQUIPMENT[number]

export const PATTERNS = ['push', 'pull', 'squat', 'hinge', 'carry', 'core'] as const
export type Pattern = typeof PATTERNS[number]

export interface Exercise {
  id: string
  name: string
  equipment: Equipment
  aliases: string[]
}

/** Movement pattern from the name. Single-leg knee work and calves count as squat; Olympic lifts as hinge. */
export function patternOf(name: string): Pattern {
  const n = name.toLowerCase()
  if (/crunch|sit-up|leg raise|knee raise|mountain|burpee|bird dog|dead bug|plank/.test(n))
    return 'core'
  if (/carry|farmer/.test(n))
    return 'carry'
  if (/deadlift|good morning|hip thrust|glute bridge|clean|snatch|jerk|swing/.test(n))
    return 'hinge'
  if (/squat|lunge|step-up|calf|leg press/.test(n))
    return 'squat'
  if (/curl|row|pull|chin|shrug|reverse fly/.test(n))
    return 'pull'
  return 'push'
}

export const exercises: Exercise[] = [
  { id: 'bench-press', name: 'Bench press', equipment: 'barbell', aliases: ['chest press', 'flat bench'] },
  { id: 'back-squat', name: 'Back squat', equipment: 'barbell', aliases: ['squat'] },
  { id: 'deadlift', name: 'Deadlift', equipment: 'barbell', aliases: [] },
  { id: 'overhead-press', name: 'Overhead press', equipment: 'barbell', aliases: ['shoulder press', 'military press'] },
  { id: 'barbell-row', name: 'Barbell row', equipment: 'barbell', aliases: ['bent over row'] },
  { id: 'dumbbell-press', name: 'Dumbbell bench press', equipment: 'dumbbells', aliases: ['chest press'] },
  { id: 'dumbbell-row', name: 'Dumbbell row', equipment: 'dumbbells', aliases: ['one arm row'] },
  { id: 'dumbbell-curl', name: 'Dumbbell curl', equipment: 'dumbbells', aliases: ['biceps curl'] },
  { id: 'push-up', name: 'Push-ups', equipment: 'bodyweight', aliases: ['press ups', 'push up'] },
  { id: 'pull-up', name: 'Pull-ups', equipment: 'bodyweight', aliases: ['chin ups', 'pull up'] },
  { id: 'dip', name: 'Tricep dips', equipment: 'bodyweight', aliases: ['dips'] },
  { id: 'lunge', name: 'Lunges', equipment: 'bodyweight', aliases: ['lunge'] },
]

export const equipmentLabel: Record<Equipment, string> = {
  barbell: 'Barbell',
  dumbbells: 'Dumbbells',
  bodyweight: 'Bodyweight',
}

export function searchExercises(query: string, catalogue = exercises) {
  const words = query.toLowerCase().trim().split(/[\s-]+/).filter(Boolean)
  return catalogue.filter(exercise => words.every(word => [exercise.name, equipmentLabel[exercise.equipment], ...exercise.aliases].join(' ').toLowerCase().includes(word)))
}

export function findExercise(id: string, custom: Exercise[] = []) {
  return exercises.find(e => e.id === id) ?? custom.find(e => e.id === id)
}

const extra: Record<Equipment, string[]> = {
  barbell: ['Front squat', 'Romanian deadlift', 'Sumo deadlift', 'Incline bench press', 'Decline bench press', 'Close grip bench press', 'Floor press', 'Push press', 'Pendlay row', 'High pull', 'Power clean', 'Hang clean', 'Clean and jerk', 'Power snatch', 'Hang snatch', 'Snatch', 'Good morning', 'Hip thrust', 'Glute bridge', 'Barbell curl', 'Reverse curl', 'Skull crusher', 'Upright row', 'Shrug', 'Zercher squat', 'Paused squat', 'Box squat', 'Barbell lunge', 'Split squat', 'Calf raise'],
  dumbbells: ['Incline dumbbell press', 'Decline dumbbell press', 'Dumbbell floor press', 'Dumbbell fly', 'Incline fly', 'Dumbbell pullover', 'Dumbbell shoulder press', 'Arnold press', 'Lateral raise', 'Front raise', 'Reverse fly', 'Hammer curl', 'Incline curl', 'Concentration curl', 'Preacher curl', 'Zottman curl', 'Dumbbell tricep extension', 'Tricep kickback', 'Dumbbell shrug', 'Renegade row', 'Chest supported row', 'Dumbbell squat', 'Goblet squat', 'Dumbbell Romanian deadlift', 'Dumbbell deadlift', 'Dumbbell lunge', 'Dumbbell step-up', 'Bulgarian split squat', 'Dumbbell calf raise', 'Dumbbell hip thrust', 'Dumbbell clean', 'Dumbbell snatch'],
  bodyweight: ['Diamond push-ups', 'Wide push-ups', 'Incline push-ups', 'Decline push-ups', 'Pike push-ups', 'Chin-ups', 'Neutral grip pull-ups', 'Inverted row', 'Bench dips', 'Squats', 'Jump squats', 'Reverse lunges', 'Walking lunges', 'Side lunges', 'Curtsy lunges', 'Step-ups', 'Single leg squat', 'Glute bridges', 'Single leg glute bridge', 'Calf raises', 'Single leg calf raise', 'Crunches', 'Reverse crunches', 'Sit-ups', 'Bicycle crunches', 'Leg raises', 'Hanging knee raises', 'Mountain climbers', 'Burpees', 'Bird dogs', 'Dead bugs'],
}
for (const equipment of EQUIPMENT) {
  for (const name of extra[equipment])
    exercises.push({ id: `${equipment}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, name, equipment, aliases: [] })
}
