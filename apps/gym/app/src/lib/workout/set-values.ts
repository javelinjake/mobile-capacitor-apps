import type { Equipment } from './exercises'
import type { SetValues } from './model'
import { formatNumber } from '@ld/utils/number/format-number'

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

export function parseSet(reps: string, kg: string, equipment: Equipment): SetValues | null {
  const count = parseReps(reps)
  if (count === null)
    return null
  if (equipment === 'bodyweight')
    return { reps: count, loadGrams: null }
  const loadGrams = parseLoad(kg)
  return loadGrams === null ? null : { reps: count, loadGrams }
}

export function displaySet(actual: SetValues, equipment: Equipment) {
  const load = actual.loadGrams === null ? null : formatNumber(actual.loadGrams / 1000, { decimals: 3, trim: true })
  return load === null
    ? `${actual.reps} reps`
    : `${actual.reps} × ${load} kg${equipment === 'dumbbells' ? ' each' : ''}`
}

export function gramsText(grams: number) {
  return String(grams / 1000)
}
