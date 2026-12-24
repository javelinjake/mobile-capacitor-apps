import type { Day } from '../days/types'
import type { Evening } from '../grid/evening'
import type { Lights, Score } from '../grid/score'
import type { Style } from './players'
import { createRng } from '@ld/utils/random/rng'
import { ask, isOver, moveOn, openUp } from '../grid/evening'
import { lightsFor, scoreOf } from '../grid/score'
import { gustsFrom } from '../grid/wind'
import { createPlayer } from './players'

export interface Run { score: Score, lights: Lights, end: Evening }

/** Plays a whole day, start to finish, in a few milliseconds. The seed decides the weather and the player's timing. */
export function playDay(day: Day, style: Style, seed: number | string): Run {
  let evening = openUp(day, String(seed))
  const gusts = gustsFrom(evening.seed)
  const play = createPlayer(style, day, createRng(evening.seed).fork('player'))
  while (!isOver(day, evening))
    evening = moveOn(day, ask(evening, play(evening.grid, evening.wants)), gusts)

  const score = scoreOf(evening.grid.totals, day.seconds)
  return { score, lights: lightsFor(score, day.targets), end: evening }
}
