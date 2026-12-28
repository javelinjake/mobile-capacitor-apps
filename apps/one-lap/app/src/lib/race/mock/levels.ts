import type { Pace, SentLevel, StarsOn } from '@ld/one-lap-core'
import type { MockCrew, MockLap, World } from './world'
import { LEVELS, levelsOf, starTimesOf } from '@ld/one-lap-core'
import { starsOnLevels } from '../level-list'
import { hasDriven, MATES, mockTrack } from './mates'
import { changeWorld, MY_ID, readWorld } from './world'

/** Every level as the server would list it: your best on each, and which of your mates have been round. */
export function mockLevels(world: World, crews: readonly MockCrew[]): SentLevel[] {
  const ids = new Set(crews.flatMap(crew => crew.members.map(member => member.userId)))
  const mates = MATES.filter(mate => ids.has(mate.id))
  return LEVELS.map(({ id }) => {
    const { name, points, quick } = mockTrack(id)
    const mine = (pace: Pace) => world.laps.find(lap => lap.track === id && lap.pace === pace)?.steps ?? null
    return {
      id,
      name,
      map: points.filter((_, i) => i % 8 === 0),
      stars: starTimesOf(quick),
      mine: { normal: mine('normal'), slower: mine('slower') },
      mates: mates.filter(mate => hasDriven(mate, id)).map(mate => mate.id),
    }
  })
}

export const mockStars = (world: World): StarsOn => starsOnLevels(mockLevels(world, []))

/** A playtest tool: drives six tracks of the cup you are in as the quick robot does, which opens the next. */
export function openNextCup() {
  const starsOn = mockStars(readWorld())
  const at = LEVELS.findIndex(({ id }) => !starsOn(id))
  const cup = LEVELS[at]?.cup
  if (!cup)
    return
  const won = levelsOf(cup).slice(0, 6).map(({ id }): MockLap => {
    const { steps, changes } = mockTrack(id).quick.normal
    return { track: id, userId: MY_ID, pace: 'normal', steps, changes: [...changes], setAt: new Date(0).toISOString(), isLate: false, isAfter: false }
  })
  changeWorld(world => ({ ...world, laps: [...world.laps.filter(lap => lap.pace !== 'normal' || !won.some(one => one.track === lap.track)), ...won] }))
}
