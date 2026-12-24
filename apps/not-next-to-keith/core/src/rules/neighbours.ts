import type { Feature, Wedding } from '../types'

/**
 * How far apart two chairs are, going round the shorter way. 1 means side by side, 2 means one person between them.
 * The last chair and the first are neighbours, because the table is round.
 */
export function seatsBetween(chairA: number, chairB: number, seats: number): number {
  const clockwise = (chairB - chairA + seats) % seats
  const anticlockwise = seats - clockwise
  return Math.min(clockwise, anticlockwise)
}

/** The next chair clockwise. Everybody faces the middle, so it is the chair on this person's left. */
export function chairOnTheLeftOf(chair: number, seats: number): number {
  return (chair + 1) % seats
}

/** The next chair anticlockwise: the one on this person's right. */
export function chairOnTheRightOf(chair: number, seats: number): number {
  return (chair - 1 + seats) % seats
}

export function isNear(wedding: Pick<Wedding, 'features'>, chair: number, feature: Feature): boolean {
  const chairs = wedding.features[feature] ?? []
  return chairs.includes(chair)
}
