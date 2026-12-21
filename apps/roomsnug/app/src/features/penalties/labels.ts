import { DEFAULT_CONFIG } from '@ld/roomsnug-core'

const { kicksEach } = DEFAULT_CONFIG.penalties

/** Which kick this is, for the header: both players shoot once in each. */
export function penaltyLabel(kick: number): string {
  const number = Math.floor(kick / 2) + 1
  return number > kicksEach ? 'Sudden death' : `Penalty ${number} of ${kicksEach}`
}
