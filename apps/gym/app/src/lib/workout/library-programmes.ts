import type { Focus, Goal, Kit, Level } from './profile'

/**
 * The programme library. Written in-house on generic structures (full body, upper and lower, push pull legs); no
 * named commercial programme is copied. Every programme is a draft until a qualified coach has reviewed it: `reviewed`
 * says so on screen. Changing a programme's content means a new `version`; set-up copies keep the version they used.
 */
export interface LibrarySlot { exercise: string, swaps: string[], sets: number, repMin: number, repMax: number }
export interface LibraryDay { name: string, focus: Focus, slots: LibrarySlot[] }
export interface LibraryProgramme {
  id: string
  version: number
  name: string
  summary: string
  author: string
  reviewed: boolean
  levels: Level[]
  goals: Goal[]
  /** The kit it is written for. Set-up swaps slots for what the person has. */
  kit: Kit
  weeks: number
  lighterEvery: number | null
  /** Days by how many days a week the person trains. */
  variants: Partial<Record<2 | 3 | 4 | 5, LibraryDay[]>>
}

const s = (exercise: string, sets: number, repMin: number, repMax: number, swaps: string[] = []): LibrarySlot => ({ exercise, swaps: swaps.filter(id => id !== exercise), sets, repMin, repMax })

// Movement families: the default first, then allowed swaps across barbell, dumbbells and bodyweight.
const SQUAT = ['barbell-front-squat', 'dumbbells-goblet-squat', 'bodyweight-squats']
const GOBLET = ['back-squat', 'bodyweight-squats']
const RDL = ['dumbbells-dumbbell-romanian-deadlift', 'bodyweight-single-leg-glute-bridge']
const DB_RDL = ['barbell-romanian-deadlift', 'bodyweight-single-leg-glute-bridge']
const DEADLIFT = ['barbell-romanian-deadlift', 'dumbbells-dumbbell-deadlift', 'bodyweight-glute-bridges']
const BENCH = ['dumbbell-press', 'dumbbells-dumbbell-floor-press', 'push-up']
const DB_BENCH = ['bench-press', 'dumbbells-dumbbell-floor-press', 'push-up']
const INCLINE = ['dumbbells-incline-dumbbell-press', 'bodyweight-decline-push-ups']
const PRESS = ['dumbbells-dumbbell-shoulder-press', 'bodyweight-pike-push-ups']
const DB_PRESS = ['overhead-press', 'dumbbells-arnold-press', 'bodyweight-pike-push-ups']
const ROW = ['dumbbell-row', 'dumbbells-chest-supported-row', 'bodyweight-inverted-row']
const DB_ROW = ['barbell-row', 'dumbbells-chest-supported-row', 'bodyweight-inverted-row']
const VERTICAL_PULL = ['bodyweight-chin-ups', 'bodyweight-inverted-row', 'dumbbells-dumbbell-pullover']
const INVERTED = ['pull-up', 'dumbbell-row', 'barbell-row']
const LUNGE = ['bodyweight-reverse-lunges', 'barbell-barbell-lunge']
const SPLIT = ['bodyweight-reverse-lunges', 'barbell-split-squat']
const HIP = ['dumbbells-dumbbell-hip-thrust', 'bodyweight-glute-bridges']
const CURL = ['barbell-barbell-curl', 'dumbbells-hammer-curl', 'bodyweight-chin-ups']
const TRICEPS = ['barbell-skull-crusher', 'bodyweight-diamond-push-ups', 'bodyweight-bench-dips']
const CALF = ['bodyweight-calf-raises', 'barbell-calf-raise']
const CORE = ['bodyweight-bird-dogs', 'bodyweight-leg-raises']
// Lateral raises have no fair bodyweight swap: set-up flags it rather than pretend.
const LATERAL: string[] = []

const foundationsA: LibraryDay = { name: 'Full body A', focus: 'full', slots: [s('back-squat', 3, 8, 10, SQUAT), s('bench-press', 3, 8, 10, BENCH), s('barbell-row', 3, 8, 10, ROW), s('bodyweight-dead-bugs', 2, 8, 12, CORE)] }
const foundationsB: LibraryDay = { name: 'Full body B', focus: 'full', slots: [s('barbell-romanian-deadlift', 3, 8, 10, RDL), s('overhead-press', 3, 8, 10, PRESS), s('bodyweight-inverted-row', 3, 8, 12, INVERTED), s('dumbbells-dumbbell-lunge', 2, 8, 10, LUNGE)] }
const foundationsC: LibraryDay = { name: 'Full body C', focus: 'full', slots: [s('dumbbells-goblet-squat', 3, 10, 12, GOBLET), s('dumbbell-press', 3, 8, 12, DB_BENCH), s('dumbbell-row', 3, 10, 12, DB_ROW), s('bodyweight-glute-bridges', 3, 10, 15, ['barbell-hip-thrust']), s('bodyweight-leg-raises', 2, 8, 12, CORE)] }

const dbA: LibraryDay = { name: 'Dumbbells A', focus: 'full', slots: [s('dumbbells-goblet-squat', 3, 8, 12, GOBLET), s('dumbbell-press', 3, 8, 12, DB_BENCH), s('dumbbell-row', 3, 8, 12, DB_ROW), s('dumbbells-lateral-raise', 2, 12, 15, LATERAL), s('dumbbell-curl', 2, 10, 12, CURL)] }
const dbB: LibraryDay = { name: 'Dumbbells B', focus: 'full', slots: [s('dumbbells-dumbbell-romanian-deadlift', 3, 8, 12, DB_RDL), s('dumbbells-dumbbell-shoulder-press', 3, 8, 12, DB_PRESS), s('dumbbells-chest-supported-row', 3, 10, 12, DB_ROW), s('dumbbells-bulgarian-split-squat', 2, 8, 10, SPLIT), s('dumbbells-dumbbell-tricep-extension', 2, 10, 12, TRICEPS)] }
const dbC: LibraryDay = { name: 'Dumbbells C', focus: 'full', slots: [s('dumbbells-dumbbell-step-up', 3, 8, 10, ['bodyweight-step-ups']), s('dumbbells-incline-dumbbell-press', 3, 8, 12, ['barbell-incline-bench-press', 'bodyweight-decline-push-ups']), s('dumbbells-dumbbell-pullover', 3, 10, 12, ['pull-up', 'bodyweight-inverted-row']), s('dumbbells-dumbbell-hip-thrust', 3, 10, 12, ['barbell-hip-thrust', 'bodyweight-glute-bridges']), s('bodyweight-dead-bugs', 2, 8, 12, CORE)] }

const bwA: LibraryDay = { name: 'Bodyweight A', focus: 'full', slots: [s('bodyweight-squats', 3, 12, 20), s('push-up', 3, 6, 12, ['bodyweight-incline-push-ups']), s('bodyweight-inverted-row', 3, 6, 12), s('bodyweight-glute-bridges', 3, 12, 15), s('bodyweight-dead-bugs', 2, 8, 12, CORE)] }
const bwB: LibraryDay = { name: 'Bodyweight B', focus: 'full', slots: [s('bodyweight-reverse-lunges', 3, 8, 12, ['lunge']), s('bodyweight-pike-push-ups', 3, 6, 10, ['bodyweight-incline-push-ups']), s('bodyweight-chin-ups', 3, 3, 8, ['pull-up', 'bodyweight-inverted-row']), s('bodyweight-single-leg-glute-bridge', 2, 8, 12, ['bodyweight-glute-bridges']), s('bodyweight-bird-dogs', 2, 8, 12, CORE)] }
const bwC: LibraryDay = { name: 'Bodyweight C', focus: 'full', slots: [s('bodyweight-step-ups', 3, 10, 12), s('bodyweight-wide-push-ups', 3, 6, 12, ['push-up']), s('bodyweight-inverted-row', 3, 6, 12), s('bodyweight-calf-raises', 2, 15, 20), s('bodyweight-leg-raises', 2, 8, 12, CORE)] }

const upperA: LibraryDay = { name: 'Upper A', focus: 'upper', slots: [s('bench-press', 3, 6, 8, BENCH), s('barbell-row', 3, 6, 8, ROW), s('overhead-press', 3, 8, 10, PRESS), s('pull-up', 3, 6, 10, VERTICAL_PULL), s('dumbbell-curl', 2, 10, 12, CURL)] }
const lowerA: LibraryDay = { name: 'Lower A', focus: 'lower', slots: [s('back-squat', 3, 6, 8, SQUAT), s('barbell-romanian-deadlift', 3, 8, 10, RDL), s('dumbbells-bulgarian-split-squat', 2, 8, 10, SPLIT), s('dumbbells-dumbbell-calf-raise', 3, 10, 15, CALF), s('bodyweight-leg-raises', 2, 8, 12, CORE)] }
const upperB: LibraryDay = { name: 'Upper B', focus: 'upper', slots: [s('barbell-incline-bench-press', 3, 8, 10, INCLINE), s('dumbbell-row', 3, 8, 12, DB_ROW), s('dumbbells-dumbbell-shoulder-press', 3, 8, 12, DB_PRESS), s('dumbbells-lateral-raise', 3, 12, 15, LATERAL), s('dumbbells-dumbbell-tricep-extension', 2, 10, 12, TRICEPS)] }
const lowerB: LibraryDay = { name: 'Lower B', focus: 'lower', slots: [s('deadlift', 3, 4, 6, DEADLIFT), s('barbell-front-squat', 3, 6, 8, ['back-squat', 'dumbbells-goblet-squat', 'bodyweight-squats']), s('barbell-hip-thrust', 3, 8, 12, HIP), s('dumbbells-dumbbell-lunge', 2, 10, 12, LUNGE), s('bodyweight-dead-bugs', 2, 8, 12, CORE)] }

const push: LibraryDay = { name: 'Push', focus: 'push', slots: [s('bench-press', 4, 6, 8, BENCH), s('overhead-press', 3, 8, 10, PRESS), s('dumbbells-incline-dumbbell-press', 3, 8, 12, ['barbell-incline-bench-press', 'bodyweight-decline-push-ups']), s('dumbbells-lateral-raise', 3, 12, 15, LATERAL), s('dip', 3, 8, 12, ['bodyweight-bench-dips', 'dumbbells-dumbbell-tricep-extension'])] }
const pull: LibraryDay = { name: 'Pull', focus: 'pull', slots: [s('pull-up', 4, 6, 10, VERTICAL_PULL), s('barbell-row', 3, 6, 8, ROW), s('dumbbells-chest-supported-row', 3, 10, 12, DB_ROW), s('dumbbells-reverse-fly', 3, 12, 15, ['bodyweight-inverted-row']), s('dumbbell-curl', 3, 10, 12, CURL)] }
const legs: LibraryDay = { name: 'Legs', focus: 'lower', slots: [s('back-squat', 4, 6, 8, SQUAT), s('barbell-romanian-deadlift', 3, 8, 10, RDL), s('dumbbells-bulgarian-split-squat', 3, 8, 10, SPLIT), s('dumbbells-dumbbell-calf-raise', 3, 12, 15, CALF), s('bodyweight-hanging-knee-raises', 3, 8, 12, CORE)] }
const pplUpper: LibraryDay = { name: 'Upper', focus: 'upper', slots: [s('barbell-incline-bench-press', 3, 8, 10, INCLINE), s('dumbbell-row', 3, 8, 12, DB_ROW), s('dumbbells-arnold-press', 3, 8, 12, ['overhead-press', 'bodyweight-pike-push-ups']), s('bodyweight-chin-ups', 3, 6, 10, ['pull-up', 'bodyweight-inverted-row']), s('dumbbells-dumbbell-tricep-extension', 2, 10, 12, TRICEPS)] }
const pplLower: LibraryDay = { name: 'Lower', focus: 'lower', slots: [s('deadlift', 3, 4, 6, DEADLIFT), s('barbell-front-squat', 3, 6, 8, ['back-squat', 'dumbbells-goblet-squat', 'bodyweight-squats']), s('barbell-hip-thrust', 3, 8, 12, HIP), s('dumbbells-dumbbell-lunge', 2, 10, 12, LUNGE), s('bodyweight-dead-bugs', 2, 8, 12, CORE)] }

const strengthA: LibraryDay = { name: 'Squat and bench', focus: 'full', slots: [s('back-squat', 5, 3, 5, SQUAT), s('bench-press', 5, 3, 5, BENCH), s('barbell-row', 3, 6, 8, ROW)] }
const strengthB: LibraryDay = { name: 'Deadlift and press', focus: 'full', slots: [s('deadlift', 3, 3, 5, DEADLIFT), s('overhead-press', 5, 3, 5, PRESS), s('pull-up', 3, 5, 8, VERTICAL_PULL)] }
const strengthC: LibraryDay = { name: 'Squat and press', focus: 'full', slots: [s('back-squat', 5, 3, 5, SQUAT), s('overhead-press', 3, 5, 8, PRESS), s('barbell-pendlay-row', 3, 5, 8, ROW), s('bodyweight-leg-raises', 2, 8, 12, CORE)] }
const strengthD: LibraryDay = { name: 'Deadlift and bench', focus: 'full', slots: [s('deadlift', 3, 3, 5, DEADLIFT), s('bench-press', 5, 3, 5, BENCH), s('dumbbell-row', 3, 8, 10, DB_ROW)] }

const AUTHOR = 'Gym, written in-house'

export const libraryProgrammes: LibraryProgramme[] = [
  { id: 'foundations', version: 1, name: 'Foundations', summary: 'The main barbell lifts across the whole body, at a pace you can recover from.', author: AUTHOR, reviewed: false, levels: ['new', 'some'], goals: ['general', 'strength'], kit: 'gym', weeks: 8, lighterEvery: 4, variants: { 2: [foundationsA, foundationsB], 3: [foundationsA, foundationsB, foundationsC] } },
  { id: 'dumbbell-full-body', version: 1, name: 'Dumbbell full body', summary: 'A pair of adjustable dumbbells and a bench is all it needs.', author: AUTHOR, reviewed: false, levels: ['new', 'some'], goals: ['general', 'muscle'], kit: 'dumbbells', weeks: 8, lighterEvery: 4, variants: { 2: [dbA, dbB], 3: [dbA, dbB, dbC] } },
  { id: 'bodyweight-basics', version: 1, name: 'Bodyweight basics', summary: 'Squats, push-ups and rows with no kit beyond a bar or a sturdy table.', author: AUTHOR, reviewed: false, levels: ['new'], goals: ['general'], kit: 'bodyweight', weeks: 6, lighterEvery: null, variants: { 2: [bwA, bwB], 3: [bwA, bwB, bwC] } },
  { id: 'upper-lower', version: 1, name: 'Upper and lower', summary: 'Upper body one day, legs the next: more work per muscle without long sessions.', author: AUTHOR, reviewed: false, levels: ['some', 'experienced'], goals: ['muscle', 'strength'], kit: 'gym', weeks: 10, lighterEvery: 5, variants: { 2: [upperA, lowerA], 4: [upperA, lowerA, upperB, lowerB] } },
  { id: 'push-pull-legs', version: 1, name: 'Push, pull, legs', summary: 'Pressing, pulling and legs on their own days, with an upper and lower day on a five-day week.', author: AUTHOR, reviewed: false, levels: ['some', 'experienced'], goals: ['muscle'], kit: 'gym', weeks: 10, lighterEvery: 5, variants: { 3: [push, pull, legs], 5: [push, pull, legs, pplUpper, pplLower] } },
  { id: 'strength-base', version: 1, name: 'Strength base', summary: 'Heavy, low-rep work on the squat, bench, deadlift and press.', author: AUTHOR, reviewed: false, levels: ['some', 'experienced'], goals: ['strength'], kit: 'gym', weeks: 8, lighterEvery: 4, variants: { 3: [strengthA, strengthB, strengthC], 4: [strengthA, strengthB, strengthC, strengthD] } },
]

/** Single workouts for the finder that belong to no programme. Same tags, same rules. */
export interface OneOffWorkout extends LibraryDay { id: string, levels: Level[], goals: Goal[] }
export const oneOffWorkouts: OneOffWorkout[] = [
  { id: 'core-circuit', name: 'Core circuit', focus: 'core', levels: ['new', 'some', 'experienced'], goals: ['general'], slots: [s('bodyweight-dead-bugs', 3, 8, 12, CORE), s('bodyweight-bird-dogs', 3, 8, 12), s('bodyweight-leg-raises', 3, 8, 12), s('bodyweight-mountain-climbers', 2, 20, 30), s('bodyweight-crunches', 2, 12, 20)] },
]

export function supportedDays(p: LibraryProgramme) {
  return (Object.keys(p.variants).map(Number) as (2 | 3 | 4 | 5)[]).sort((a, b) => a - b)
}
