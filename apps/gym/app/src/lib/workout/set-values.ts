import type { ExerciseRef } from './measures'
import type { SetValues } from './model'
import { formatNumber } from '@ld/utils/number/format-number'
import { isLoaded, isTimed, takesAddedWeight } from './measures'
import { MAX_SECONDS } from './model'

type Measured = Pick<ExerciseRef, 'equipment' | 'measure'>

/** Whole reps from 1 to 999, or null. */
export function parseReps(reps: string) {
  const count = Number(reps)
  return /^\d+$/.test(reps.trim()) && Number.isInteger(count) && count >= 1 && count <= 999 ? count : null
}

/** Exact grams from kg text with up to three decimals (comma or point), or null. Read on its own, never via the reps. */
export function parseLoad(kg: string) {
  if (!/^\d+(?:[.,]\d{1,3})?$/.test(kg.trim()))
    return null
  const loadGrams = Math.round(Number(kg.trim().replace(',', '.')) * 1000)
  return Number.isSafeInteger(loadGrams) && loadGrams >= 0 && loadGrams <= 10_000_000 ? loadGrams : null
}

/** Whole seconds from a minutes field and a seconds field, either of which may be left empty. "90" seconds is fine. */
export function parseTime(minutes: string, seconds: string) {
  const parts = [minutes.trim(), seconds.trim()]
  if (parts.every(p => p === '') || parts.some(p => !/^\d{0,4}$/.test(p)))
    return null
  const total = Number(parts[0]) * 60 + Number(parts[1])
  return total >= 1 && total <= MAX_SECONDS ? total : null
}

/** What a person counts in a set: reps, or seconds when it is timed. */
export function amountOf(values: SetValues) {
  return values.seconds ?? values.reps ?? 0
}

export function makeValues(amount: number, loadGrams: number | null, exercise: Pick<ExerciseRef, 'measure'>): SetValues {
  return isTimed(exercise) ? { reps: null, loadGrams, seconds: amount } : { reps: amount, loadGrams }
}

/**
 * The set a form describes, or null when a field is wrong. An empty weight is an error on loaded work and simply no
 * extra weight on bodyweight reps.
 */
export function parseSet(fields: { reps?: string, minutes?: string, seconds?: string, kg?: string }, exercise: Measured, { optionalLoad = false } = {}): SetValues | null {
  const amount = isTimed(exercise) ? parseTime(fields.minutes ?? '', fields.seconds ?? '') : parseReps(fields.reps ?? '')
  if (amount === null)
    return null
  const kg = fields.kg?.trim() ?? ''
  if (!isLoaded(exercise) && !takesAddedWeight(exercise))
    return makeValues(amount, null, exercise)
  if (kg === '')
    return isLoaded(exercise) && !optionalLoad ? null : makeValues(amount, null, exercise)
  const loadGrams = parseLoad(kg)
  if (loadGrams === null)
    return null
  return makeValues(amount, takesAddedWeight(exercise) ? loadGrams || null : loadGrams, exercise)
}

/** "45 s", "1 min 30 s", "12 min", "1 h 5 min". */
export function timeText(total: number) {
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor(total % 3600 / 60)
  const seconds = total % 60
  return [hours && `${hours} h`, minutes && `${minutes} min`, (seconds || !total) && `${seconds} s`].filter(Boolean).join(' ')
}

/** A running clock or a chart's scale: "0:45", "12:30", "1:05:00". */
export function clockText(total: number) {
  const seconds = String(total % 60).padStart(2, '0')
  const minutes = Math.floor(total / 60)
  return minutes < 60 ? `${minutes}:${seconds}` : `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}:${seconds}`
}

export function amountText(amount: number, exercise: Pick<ExerciseRef, 'measure'>) {
  return isTimed(exercise) ? timeText(amount) : `${amount} ${amount === 1 ? 'rep' : 'reps'}`
}

/** A target range as it is written on a plan: "8–10", "20–40 s", "10–20 min". */
export function rangeText({ min, max }: { min: number, max: number }, exercise: Pick<ExerciseRef, 'measure'>) {
  if (!isTimed(exercise))
    return min === max ? String(min) : `${min}–${max}`
  if (min === max)
    return timeText(min)
  if (min % 60 === 0 && max % 60 === 0 && max < 3600)
    return `${min / 60}–${max / 60} min`
  return max < 60 ? `${min}–${max} s` : `${timeText(min)} to ${timeText(max)}`
}

export function kgNumber(grams: number) {
  return formatNumber(grams / 1000, { decimals: 3, trim: true })
}

export function displaySet(actual: SetValues, exercise: Measured & Pick<ExerciseRef, 'hands'>) {
  const load = actual.loadGrams === null ? null : `${kgNumber(actual.loadGrams)} kg`
  const each = exercise.hands === 2 && isLoaded(exercise) ? ' each' : ''
  if (load === null)
    return isTimed(exercise) ? amountText(amountOf(actual), exercise) : `${actual.reps} reps`
  if (isTimed(exercise))
    return `${timeText(amountOf(actual))} × ${load}${each}`
  return isLoaded(exercise) ? `${actual.reps} × ${load}${each}` : `${actual.reps} reps + ${load}`
}

export function gramsText(grams: number) {
  return String(grams / 1000)
}

/** Seconds as the two fields show them. Under a minute the minutes stay empty, so a hold reads "45", not "0 45". */
export function timeFields(total: number | null) {
  if (total === null)
    return { minutes: '', seconds: '' }
  return { minutes: total < 60 ? '' : String(Math.floor(total / 60)), seconds: total >= 60 && total % 60 === 0 ? '' : String(total % 60) }
}
