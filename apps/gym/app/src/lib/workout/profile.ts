import type { InferOutput } from 'valibot'
import type { Equipment } from './measures'
import * as v from 'valibot'

export const LEVELS = ['new', 'some', 'experienced'] as const
export const GOALS = ['strength', 'muscle', 'general'] as const
export const MINUTES = [20, 30, 45, 60] as const
export const KIT = ['gym', 'dumbbells', 'bodyweight'] as const
export const FOCUS = ['full', 'upper', 'lower', 'push', 'pull', 'core', 'cardio'] as const
export type Level = typeof LEVELS[number]
export type Goal = typeof GOALS[number]
export type Kit = typeof KIT[number]
export type Focus = typeof FOCUS[number]

/** Finder answers, kept on this device to fill the form next time. Bodyweight is optional and not used for loads yet. */
export const profile = v.object({
  level: v.picklist(LEVELS),
  goal: v.picklist(GOALS),
  minutes: v.picklist(MINUTES),
  kit: v.picklist(KIT),
  focus: v.picklist(FOCUS),
  bodyweightGrams: v.nullable(v.pipe(v.number(), v.integer(), v.minValue(20_000), v.maxValue(400_000))),
})
export type Profile = InferOutput<typeof profile>

export const defaultProfile: Profile = { level: 'new', goal: 'general', minutes: 45, kit: 'gym', focus: 'full', bodyweightGrams: null }

export const levelLabel: Record<Level, string> = { new: 'New to the gym', some: 'Some experience', experienced: 'Experienced' }
export const goalLabel: Record<Goal, string> = { strength: 'Strength', muscle: 'Muscle', general: 'General fitness' }
export const kitLabel: Record<Kit, string> = { gym: 'Full gym', dumbbells: 'Dumbbells only', bodyweight: 'Bodyweight only' }
export const focusLabel: Record<Focus, string> = { full: 'Full body', upper: 'Upper', lower: 'Lower', push: 'Push', pull: 'Pull', core: 'Core', cardio: 'Cardio' }

/** Whether a person with this kit can do an exercise. Running, walking and skipping need no gym, so every kit has them. */
export function kitAllows(kit: Kit, { equipment, anywhere = false }: { equipment: Equipment, anywhere?: boolean }) {
  return kit === 'gym' || equipment === 'bodyweight' || anywhere || (kit === 'dumbbells' && equipment === 'dumbbells')
}

export function levelRank(level: Level) {
  return LEVELS.indexOf(level)
}
