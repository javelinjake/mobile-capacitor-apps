import type { Equipment } from './exercises'
import type { SetValues } from './model'
import { formatNumber } from '@ld/utils/number/format-number'

export function parseSet(reps: string, kg: string, equipment: Equipment): SetValues | null {
  const count = Number(reps)
  if (!/^\d+$/.test(reps.trim()) || !Number.isInteger(count) || count < 1 || count > 999)
    return null
  if (equipment === 'bodyweight')
    return { reps: count, loadGrams: null }
  if (!/^\d+(?:[.,]\d{1,3})?$/.test(kg.trim()))
    return null
  const loadGrams = Math.round(Number(kg.replace(',', '.')) * 1000)
  return Number.isSafeInteger(loadGrams) && loadGrams >= 0 && loadGrams <= 10_000_000
    ? { reps: count, loadGrams }
    : null
}

export function displaySet(actual: SetValues, equipment: Equipment) {
  const load = actual.loadGrams === null ? null : formatNumber(actual.loadGrams / 1000, { decimals: 3, trim: true })
  return load === null
    ? `${actual.reps} reps`
    : `${actual.reps} × ${load} kg${equipment === 'dumbbells' ? ' each' : ''}`
}
