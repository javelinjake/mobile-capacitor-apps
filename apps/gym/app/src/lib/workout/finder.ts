import type { Exercise } from './exercises'
import type { Library } from './library'
import type { LibraryProgramme } from './library-programmes'
import type { ExerciseRef, Pattern } from './measures'
import type { Focus, Goal, Level, Profile } from './profile'
import type { ResolvedSlot } from './setup'
import { rangeForTarget } from './drafts'
import { findExercise, patternOf, refOf } from './exercises'
import { tidyGroups } from './groups'
import { libraryProgrammes, oneOffWorkouts, supportedDays } from './library-programmes'
import { isTimed } from './measures'
import { focusLabel, kitAllows, levelRank, LEVELS } from './profile'
import { resolveSlot } from './setup'

/** Every number the finder uses. Time estimates are rough on purpose: work, rest and a warm-up. */
export const FINDER = {
  warmupMinutes: 5,
  secondsPerSet: 40,
  restSeconds: { strength: 150, muscle: 90, general: 60 } satisfies Record<Goal, number>,
  repRange: { strength: [4, 6], muscle: [8, 12], general: [10, 15] } satisfies Record<Goal, [number, number]>,
  minSets: 2,
  minSlots: 3,
  maxResults: 5,
} as const

export interface WorkoutResult {
  key: string
  name: string
  from: string
  levels: Level[]
  goals: Goal[]
  focus: Focus
  slots: ResolvedSlot[]
  minutes: number
  trimmed: boolean
}
export interface ProgrammeResult { programme: LibraryProgramme, days: number[] }
export interface FinderResults { workouts: WorkoutResult[], programmes: ProgrammeResult[], relaxed: 'none' | 'time' | 'focus', note: string }

type Timed = Pick<ResolvedSlot, 'exercise' | 'sets' | 'min' | 'max' | 'group'>

/**
 * Reps take about the same time whatever they are; a timed set takes the middle of its range. Cardio rests only
 * between bouts, and a superset only after its last move.
 */
function slotSeconds({ exercise, sets, min, max, group }: Timed, next: Timed | undefined, goal: Goal) {
  const work = isTimed(exercise) ? (min + max) / 2 : FINDER.secondsPerSet
  const rests = group && next?.group === group ? 0 : exercise.equipment === 'cardio' ? sets - 1 : sets
  return sets * work + rests * FINDER.restSeconds[goal]
}

export function estimateMinutes(slots: Timed[], goal: Goal) {
  return FINDER.warmupMinutes + Math.ceil(slots.reduce((n, s, i) => n + slotSeconds(s, slots[i + 1], goal), 0) / 60)
}

/** Weight-and-reps slots take the goal's rep range; everything else keeps the range it was written with. */
function forGoal(slots: ResolvedSlot[], goal: Goal): ResolvedSlot[] {
  const [min, max] = FINDER.repRange[goal]
  return slots.map(s => s.exercise.measure === 'load-reps' ? { ...s, min, max } : s)
}

/** Trim to fit the time: two sets each first, then drop moves from the end, never below three moves. */
export function fitToTime(slots: ResolvedSlot[], minutes: number, goal: Goal) {
  let fitted = slots
  if (estimateMinutes(fitted, goal) > minutes)
    fitted = fitted.map(s => ({ ...s, sets: Math.min(s.sets, FINDER.minSets) }))
  while (estimateMinutes(fitted, goal) > minutes && fitted.length > FINDER.minSlots)
    fitted = tidyGroups(fitted.slice(0, -1))
  return { slots: fitted, minutes: estimateMinutes(fitted, goal), trimmed: fitted !== slots, fits: estimateMinutes(fitted, goal) <= minutes }
}

/** A saved workout's focus from the movements its exercises train. One nobody has classified could be anything, so: full body. */
export function focusOf(moves: Pick<ExerciseRef, 'id' | 'name' | 'equipment'>[], custom: Exercise[] = []): Focus {
  const trained = new Set(moves.map(m => patternOf(m, custom)))
  // A bike before a leg day is a warm-up: it does not turn the day into something else.
  const patterns = [...trained].filter(p => p !== 'cardio')
  if (!patterns.length)
    return 'cardio'
  const only = (...allowed: (Pattern | null)[]) => patterns.every(p => allowed.includes(p))
  if (only('core'))
    return 'core'
  if (only('push'))
    return 'push'
  if (only('pull'))
    return 'pull'
  if (only('squat', 'hinge', 'core'))
    return 'lower'
  if (only('push', 'pull', 'core'))
    return 'upper'
  return 'full'
}

function candidates(lib: Library, profile: Profile) {
  const out: Omit<WorkoutResult, 'minutes' | 'trimmed'>[] = []
  const seen = new Set<string>()
  for (const p of libraryProgrammes) {
    for (const day of Object.values(p.variants).flat()) {
      const key = `${p.id}/${day.name}`
      if (seen.has(key))
        continue
      seen.add(key)
      out.push({ key, name: day.name, from: p.name, levels: p.levels, goals: p.goals, focus: day.focus, slots: day.slots.map(slot => resolveSlot(slot, profile.kit)) })
    }
  }
  for (const w of oneOffWorkouts)
    out.push({ key: `one-off/${w.id}`, name: w.name, from: 'Single workouts', levels: w.levels, goals: w.goals, focus: w.focus, slots: w.slots.map(slot => resolveSlot(slot, profile.kit)) })
  for (const saved of lib.saved) {
    out.push({
      key: `saved/${saved.id}`,
      name: saved.name,
      from: 'Your saved workouts',
      levels: [...LEVELS],
      goals: [],
      focus: focusOf(saved.moves.map(m => m.exercise), lib.custom),
      slots: saved.moves.map(m => ({ exercise: refOf(m.exercise), swaps: [], sets: m.targetSets, ...rangeForTarget(m.target, m.exercise), startGrams: m.target?.loadGrams ?? null, group: m.group, swappedFrom: null, missing: !kitAllows(profile.kit, findExercise(m.exercise.id) ?? m.exercise) })),
    })
  }
  return out
}

/**
 * Rank existing workouts (library days and saved workouts), then library programmes. Kit is never relaxed. With no
 * exact match, time is relaxed first, then focus, and the note says which.
 */
export function findWorkouts(lib: Library, profile: Profile): FinderResults {
  const level = levelRank(profile.level)
  const usable = candidates(lib, profile)
    .filter(c => !c.slots.some(s => s.missing) && Math.min(...c.levels.map(levelRank)) <= level)
    .map((c) => {
      const fit = fitToTime(forGoal(c.slots, profile.goal), profile.minutes, profile.goal)
      return { ...c, slots: fit.slots, minutes: fit.minutes, trimmed: fit.trimmed, fits: fit.fits }
    })
  const rank = (a: typeof usable[number], b: typeof usable[number]) =>
    Number(b.levels.includes(profile.level)) - Number(a.levels.includes(profile.level))
    || Number(b.goals.includes(profile.goal)) - Number(a.goals.includes(profile.goal))
    || Math.abs(a.minutes - profile.minutes) - Math.abs(b.minutes - profile.minutes)
    || a.name.localeCompare(b.name)
    || a.key.localeCompare(b.key)
  const focused = usable.filter(c => c.focus === profile.focus)
  let relaxed: FinderResults['relaxed'] = 'none'
  let note = ''
  let chosen = focused.filter(c => c.fits)
  if (!chosen.length && focused.length) {
    relaxed = 'time'
    chosen = focused
    note = `Nothing ${focusLabel[profile.focus].toLowerCase()} fits ${profile.minutes} minutes, so these take a little longer.`
  }
  if (!chosen.length) {
    relaxed = 'focus'
    chosen = usable
    note = usable.length ? `No ${focusLabel[profile.focus].toLowerCase()} workout suits your kit, so these work other areas.` : ''
  }
  const workouts = chosen.sort(rank).slice(0, FINDER.maxResults).map(({ fits: _fits, ...w }) => w)

  const programmes = libraryProgrammes
    .filter(p => Math.min(...p.levels.map(levelRank)) <= level && Object.values(p.variants).flat().every(d => d.slots.every(s => !resolveSlot(s, profile.kit).missing)))
    .sort((a, b) => Number(b.goals.includes(profile.goal)) - Number(a.goals.includes(profile.goal)) || Number(b.levels.includes(profile.level)) - Number(a.levels.includes(profile.level)) || a.name.localeCompare(b.name))
    .map(programme => ({ programme, days: supportedDays(programme) }))
  return { workouts, programmes, relaxed, note }
}
