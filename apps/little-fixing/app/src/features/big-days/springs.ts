/** Things that give a little: a table as a ring goes under it, a jelly. They go past where they are going, and come back. */

export interface Spring {
  at: number
  speed: number
}

/** How hard it pulls, and how soon it gets tired of it. */
const [STIFF, TIRED] = [170, 13]
const NEARLY = 0.04

export const still = (at: number): Spring => ({ at, speed: 0 })

/** A little later. Exactly there, and stopped, once it is as good as. */
export function sprung({ at, speed }: Spring, to: number, seconds: number): Spring {
  const faster = speed + ((to - at) * STIFF - speed * TIRED) * seconds
  const next = at + faster * seconds
  return Math.abs(to - next) < NEARLY && Math.abs(faster) < NEARLY * 10 ? still(to) : { at: next, speed: faster }
}

export const isStill = ({ at, speed }: Spring, to: number): boolean => at === to && speed === 0
