import type { Ending } from '@ld/two-point-two-core'
import { totalOf } from '@ld/two-point-two-core'
import { telemetry } from '@/lib/services/telemetry'

/** The one place a finished stop is counted. */
export function countEnding(kind: 'practice' | 'daily', { parts, lost }: Ending) {
  if (parts)
    telemetry.track('stop_finished', { kind, time: totalOf(parts), ...parts })
  else
    telemetry.track('wheel_lost', { kind, early: lost.early })
}
