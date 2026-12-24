import type { Save } from '../src'
import { newSave } from '../src'

/** A normal first morning, with only what a test cares about changed. */
export function saveWith(changes: Partial<Save> = {}): Save {
  return { ...newSave(), ...changes }
}
