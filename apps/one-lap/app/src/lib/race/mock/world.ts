import type { ColourId, Crew, RaceLap } from '@ld/one-lap-core'
import type { Mate } from './mates'
import { raceDay, weekOf } from '@ld/one-lap-core'
import { addDays } from '@ld/utils/date/local-time'
import { MOCK_WORLD_KEY, mockStorage } from '@/lib/platform/mock-storage'
import { mockNow } from './clock'
import { PADDOCK, WORK_LOT } from './mates'

/** You, to the pretend server. The mock sign-in calls every guest this. */
export const MY_ID = 'guest'

export type MockCrew = Omit<Crew, 'winners'>
export type MockLap = RaceLap & { day: string }

export interface World {
  me: { name: string | null, colour: ColourId, seasons: string[] }
  crews: MockCrew[]
  laps: MockLap[]
  /** The first day of it. Before that, in a group of mates, a robot drove for you. */
  began: string
  hasPast: boolean
  disabledTypes: string[]
}

/** Put in storage before the page opens, to start with no name, no group and no laps, as somebody new does. */
export const MOCK_START_KEY = 'one-lap-mock-start'

const membersOf = (mates: readonly Mate[], since: string) => mates.map(({ id }) => ({ userId: id, since }))

function newWorld(): World {
  const began = raceDay(mockNow())
  const since = addDays(weekOf(began), -14)
  const isAlone = mockStorage().getItem(MOCK_START_KEY) === 'alone'
  const paddock: MockCrew = { id: 'paddock', name: 'The Paddock', code: 'paddock-HAIR44', members: [{ userId: MY_ID, since }, ...membersOf(PADDOCK, since)] }
  return {
    me: { name: isAlone ? null : 'Jo', colour: 'marigold', seasons: [] },
    crews: isAlone ? [] : [paddock],
    laps: [],
    began,
    hasPast: !isAlone,
    disabledTypes: [],
  }
}

export function readWorld(): World {
  const kept = mockStorage().getItem(MOCK_WORLD_KEY)
  return kept ? JSON.parse(kept) as World : newWorld()
}

export function changeWorld(change: (world: World) => World): World {
  const next = change(readWorld())
  mockStorage().setItem(MOCK_WORLD_KEY, JSON.stringify(next))
  return next
}

/** The groups a code can open that you are not in to begin with. */
export function openCrews(): MockCrew[] {
  const since = addDays(weekOf(raceDay(mockNow())), -14)
  return [
    { id: 'work', name: 'Work lot', code: 'work-K7MQ2P', members: membersOf(WORK_LOT, since) },
    { id: 'full', name: 'Sunday league', code: 'full-20FULL', members: membersOf([...WORK_LOT, PADDOCK[0]!], since) },
  ]
}
