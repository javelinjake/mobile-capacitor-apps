import type { Weekend } from './state'
import { GH, GW, MH, MW } from './config'

const VERSION = 1
const ARRAYS = { mud: MW * MH, boards: GW * GH, muck: GW * GH, solid: GW * GH } as const
type Packed = Omit<Weekend, keyof typeof ARRAYS> & Record<keyof typeof ARRAYS, number[]> & { version: number }

/** A weekend as text, whole: coming back to it is coming back to the same moment, paused. */
export function packWeekend(w: Weekend): string {
  const packed: Packed = { ...w, version: VERSION, mud: [...w.mud], boards: [...w.boards], muck: [...w.muck], solid: [...w.solid] }
  // A ten-thousandth of a square is finer than anybody can see, and a fifth of the size.
  return JSON.stringify(packed, (_, value: unknown) => typeof value === 'number' && !Number.isInteger(value) ? Math.round(value * 1e4) / 1e4 : value)
}

const isList = (value: unknown, length?: number): value is unknown[] => Array.isArray(value) && (length === undefined || value.length === length)

/** The weekend in some saved text, or null if it is from another version or is not one at all. */
export function readWeekend(text: string | null): Weekend | null {
  if (!text)
    return null
  let packed: Packed
  try {
    packed = JSON.parse(text) as Packed
  }
  catch {
    return null
  }
  if (typeof packed !== 'object' || packed === null || packed.version !== VERSION)
    return null
  if (!(Object.keys(ARRAYS) as (keyof typeof ARRAYS)[]).every(key => isList(packed[key], ARRAYS[key])))
    return null
  if (!isList(packed.people) || !isList(packed.stalls) || !isList(packed.offers) || typeof packed.t !== 'number')
    return null
  const { version: _, ...rest } = packed
  return { ...rest, mud: Float32Array.from(packed.mud), boards: Uint8Array.from(packed.boards), muck: Float32Array.from(packed.muck), solid: Uint8Array.from(packed.solid) }
}
