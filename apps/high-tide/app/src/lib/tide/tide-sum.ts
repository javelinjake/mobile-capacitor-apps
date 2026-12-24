import type { Scoop } from '@ld/high-tide-core'
import { beachById, checksum, startTide, stepTide } from '@ld/high-tide-core'

/**
 * A whole tide boiled down to eight letters. Two phones with the same letters agree about every drop, which the daily
 * table depends on, so the browser tests compare them with the ones Node gets.
 */
export function tideSum(beachId: string, scoops: readonly Scoop[]): string {
  const tide = startTide(beachById(beachId)!, scoops)
  while (!tide.isOver)
    stepTide(tide)
  return checksum(tide.water, tide.sand, tide.right, tide.down)
}
