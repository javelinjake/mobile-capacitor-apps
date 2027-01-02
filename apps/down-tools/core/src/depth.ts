import type { Balance } from './config'
import type { SiteId } from './ids'

/** One place to dig, and how far it is to the other side. */
export interface Site {
  id: SiteId
  metres: number
  /** How many times harder the ground is than the garden's, and how many times more it sells for. */
  harder: number
  richer: number
}

export const SITES: readonly Site[] = [
  // The Earth's mean diameter.
  { id: 'garden', metres: 12_742_000, harder: 1, richer: 1 },
  // The Moon's.
  { id: 'moon', metres: 3_474_800, harder: 1e5, richer: 1e5 },
]

/** How deep the hole is after `courses` courses, in metres. Part courses count. */
export function depthAt(balance: Balance, courses: number): number {
  const { metres, longer } = balance.course
  return metres * (longer ** courses - 1) / (longer - 1)
}

/** The first course at least `metres` down. */
export function courseAt(balance: Balance, metres: number): number {
  const { metres: first, longer } = balance.course
  return Math.ceil(Math.log(metres * (longer - 1) / first + 1) / Math.log(longer))
}

/** Courses from the lawn to the other side. */
export function coursesThrough(balance: Balance, site: Site): number {
  return courseAt(balance, site.metres)
}

/** The digging course `n` takes, counting from 0. */
export function workOf(balance: Balance, site: Site, n: number): number {
  const { work, harder, easing } = balance.course
  return work * harder ** n * Math.exp(-easing * n * n) * site.harder
}

/** What course `n` sells for, before the bucket and everything else. */
export function payOf(balance: Balance, site: Site, n: number): number {
  const { pay, richer, easing } = balance.course
  return pay * richer ** n * Math.exp(-easing * n * n) * site.richer
}
