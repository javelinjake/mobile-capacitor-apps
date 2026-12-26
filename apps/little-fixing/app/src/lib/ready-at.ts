import type { Save } from '@ld/little-fixing-core'
import { clockWords, NOD_OFF } from '@ld/little-fixing-core'

/** "10:50am", or "7:40am tomorrow" when you will have been to bed. */
export function readyAt(save: Save, minutes: number): string {
  const done = save.minute + minutes
  return done < NOD_OFF ? clockWords(done) : `${clockWords(done)} tomorrow`
}
