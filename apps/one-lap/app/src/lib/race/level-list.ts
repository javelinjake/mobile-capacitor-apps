import type { Cup, Level, LevelsResponse, Pace, SentLevel, StarsOn } from '@ld/one-lap-core'
import type { WaitingLap } from './lap-queue'
import { cupBefore, CUPS, isLevelOpen, LEVELS, levelsOf, MOST_STARS, starsFor, starsInCup } from '@ld/one-lap-core'

const PACES: readonly Pace[] = ['normal', 'slower']

/** The list with your laps that are still on this phone in it, so a star counts before there is a signal to send it. */
export function withWaitingLevels(answer: LevelsResponse, laps: readonly WaitingLap[]): LevelsResponse {
  const quicker = (steps: number | null, more: number) => (steps === null ? more : Math.min(steps, more))
  return {
    ...answer,
    levels: answer.levels.map(level => laps.filter(lap => lap.track === level.id).reduce(
      (one, { pace, steps }) => ({ ...one, mine: { ...one.mine, [pace]: quicker(one.mine[pace], steps) } }),
      level,
    )),
  }
}

/** Your stars on each level, at whichever pace has more. Null for one never driven. */
export function starsOnLevels(levels: readonly SentLevel[]): StarsOn {
  const held = new Map(levels.flatMap(({ id, mine, stars }) => {
    const each = PACES.flatMap(pace => (mine[pace] === null ? [] : [starsFor(mine[pace], stars[pace])]))
    return each.length > 0 ? [[id, Math.max(...each)] as const] : []
  }))
  return id => held.get(id) ?? null
}

/** The one to drive next: the first open one with no star, or once they all have one, the first without all three. */
export function levelToDrive(starsOn: StarsOn): Level {
  const open = LEVELS.filter(level => isLevelOpen(level, starsOn))
  return open.find(({ id }) => !starsOn(id)) ?? open.find(({ id }) => starsOn(id)! < MOST_STARS) ?? open.at(-1)!
}

export interface CupOnShow {
  cup: Cup
  stars: number
  /** The cup that opens this one, and your stars in it. Null once this one is open. */
  waitsFor: { cup: Cup, stars: number } | null
}

/** Every cup, and what a closed one is waiting for. */
export function cupsOnShow(starsOn: StarsOn): CupOnShow[] {
  return CUPS.map((cup) => {
    const before = cupBefore(cup)
    const isOpen = levelsOf(cup).some(level => isLevelOpen(level, starsOn))
    return { cup, stars: starsInCup(cup, starsOn), waitsFor: before && !isOpen ? { cup: before, stars: starsInCup(before, starsOn) } : null }
  })
}
