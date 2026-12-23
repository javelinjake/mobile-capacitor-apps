import type { Exercise } from './entry'
import { entry, idFor } from './entry'

type Rest = Parameters<typeof entry> extends [unknown, unknown, unknown, ...infer R] ? R : never
const bw = (name: string, ...rest: Rest) => entry('bodyweight', idFor('bodyweight', name), name, ...rest)
const hold = (id: string, name: string, pattern: Rest[0], aliases = '') => entry('bodyweight', id, name, pattern, aliases, { measure: 'time' })

export const bodyweight: Exercise[] = [
  bw('Diamond push-ups', 'push', 'close grip push up'),
  bw('Wide push-ups', 'push'),
  bw('Incline push-ups', 'push', 'easier push up'),
  bw('Decline push-ups', 'push', 'feet raised'),
  bw('Pike push-ups', 'push', 'shoulders'),
  bw('Chin-ups', 'pull', 'chin up'),
  bw('Neutral grip pull-ups', 'pull', 'pull up'),
  bw('Inverted row', 'pull', 'bodyweight row|table row|australian pull up'),
  bw('Bench dips', 'push', 'triceps'),
  bw('Squats', 'squat', 'air squat'),
  bw('Jump squats', 'squat'),
  bw('Reverse lunges', 'squat'),
  bw('Walking lunges', 'squat'),
  bw('Side lunges', 'squat', 'lateral lunge'),
  bw('Curtsy lunges', 'squat'),
  bw('Step-ups', 'squat', 'box step'),
  bw('Single leg squat', 'squat', 'pistol squat'),
  bw('Glute bridges', 'hinge', 'hip raise'),
  bw('Single leg glute bridge', 'hinge'),
  bw('Calf raises', 'squat'),
  bw('Single leg calf raise', 'squat'),
  bw('Crunches', 'core', 'abs'),
  bw('Reverse crunches', 'core', 'abs'),
  bw('Sit-ups', 'core', 'abs'),
  bw('Bicycle crunches', 'core', 'abs'),
  bw('Leg raises', 'core', 'lying leg raise|abs'),
  bw('Hanging knee raises', 'core', 'abs'),
  bw('Mountain climbers', 'core'),
  bw('Burpees', 'core'),
  bw('Bird dogs', 'core'),
  bw('Dead bugs', 'core'),
  hold('bodyweight-plank', 'Plank', 'core', 'front plank|abs'),
  hold('bodyweight-side-plank', 'Side plank', 'core', 'obliques'),
  hold('bodyweight-hollow-hold', 'Hollow hold', 'core', 'hollow body|abs'),
  hold('bodyweight-l-sit', 'L-sit', 'core', 'l sit|abs'),
  hold('bodyweight-wall-sit', 'Wall sit', 'squat', 'quads'),
  hold('bodyweight-dead-hang', 'Dead hang', 'pull', 'bar hang|grip'),
  hold('bodyweight-glute-bridge-hold', 'Glute bridge hold', 'hinge'),
  hold('bodyweight-superman-hold', 'Superman hold', 'hinge', 'lower back|back extension'),
]

export const cardio: Exercise[] = [
  entry('cardio', 'cardio-treadmill-run', 'Treadmill run', 'cardio', 'running|jog'),
  entry('cardio', 'cardio-incline-walk', 'Incline walk', 'cardio', 'treadmill walk'),
  entry('cardio', 'cardio-exercise-bike', 'Exercise bike', 'cardio', 'stationary bike|spin bike|cycling'),
  entry('cardio', 'cardio-air-bike', 'Air bike', 'cardio', 'assault bike|fan bike'),
  entry('cardio', 'cardio-rowing-machine', 'Rowing machine', 'cardio', 'rower|erg'),
  entry('cardio', 'cardio-cross-trainer', 'Cross trainer', 'cardio', 'elliptical'),
  entry('cardio', 'cardio-stair-climber', 'Stair climber', 'cardio', 'stepper|stairmaster'),
  entry('cardio', 'cardio-ski-erg', 'Ski machine', 'cardio', 'ski erg'),
  entry('cardio', 'cardio-swimming', 'Swimming', 'cardio', 'pool|lengths'),
  entry('cardio', 'cardio-outdoor-run', 'Outdoor run', 'cardio', 'running|jog', { anywhere: true }),
  entry('cardio', 'cardio-outdoor-walk', 'Outdoor walk', 'cardio', 'walking', { anywhere: true }),
  entry('cardio', 'cardio-outdoor-cycle', 'Outdoor cycle', 'cardio', 'cycling|bike ride', { anywhere: true }),
  entry('cardio', 'cardio-skipping', 'Skipping', 'cardio', 'jump rope|skipping rope', { anywhere: true }),
]
