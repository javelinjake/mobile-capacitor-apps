import type { MomentId } from './moments'
import type { Kept } from '@/game/kept'
import { village } from '@ld/little-fixing-core'
import { readKept } from '@/game/store'
import written from './villages.txt?raw'

/** A village somebody has played as far as one of the moments. */
export interface Stored extends Kept { id: MomentId }

/** One a line, as the robot wrote them down (`playtest:villages`). */
export const STORED = written.trim().split('\n').map(line => JSON.parse(line) as Stored)

/** One of them by today's rules, which fill in anything that has been added to a save since. Null when it cannot be. */
export function openStored(stored: Stored): Kept | null {
  const read = readKept(village, stored)
  return read.ok ? read.value : null
}
