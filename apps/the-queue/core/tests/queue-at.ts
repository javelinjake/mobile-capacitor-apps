import type { Queue } from '../src'
import { newQueue } from '../src'

/** A queue part way through, for a test to start from. Anything not said is how a new one starts. */
export function queueAt(part: Partial<Queue>): Queue {
  const q = { ...newQueue(0), ...part }
  return { ...q, reached: part.reached ?? Array.from({ length: q.place + 1 }, () => 0) }
}

export const PAID = { paid: true }
export const NOT_PAID = { paid: false }
