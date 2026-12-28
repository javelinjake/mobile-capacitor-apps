import type { AreaId, Month, RoomId, Weather } from '@ld/little-fixing-core'
import type { PlaceSound } from './places'
import type { Roof } from './rain'
import { areBeesIn, rooms } from '@ld/little-fixing-core'
import { soundOf } from './places'
import { villageRoofs } from './villages'

/** What the day does to what a place sounds like: rain on whatever is over your head, wind, and how quiet it is in snow. */

export interface Sky {
  month: Month
  weather: Weather
}

/** What is between you and the rain. Nowhere else has anything. The station is outdoors with a glass roof on. */
const ROOF_OF: Partial<Record<RoomId, Roof>> = {
  'bedroom': 'tiles',
  'bathroom': 'tiles',
  'kitchen': 'tiles',
  'garage': 'tiles',
  'cottage': 'tiles',
  'post-office': 'tiles',
  'cafe': 'tiles',
  'shop': 'tiles',
  'flats': 'slates',
  'chandlery': 'slates',
  'lighthouse': 'slates',
  'tram': 'tin',
  'railcar': 'tin',
  'arcade': 'tin',
  'works': 'tin',
  'dome': 'tin',
  'station': 'glass',
  'lens-room': 'glass',
  ...villageRoofs,
}

/** How loud each thing is, outdoors and in. */
const RAIN = { open: 0.8, roof: 0.75, pastTheRoof: 0.35 }
const WIND = { outdoors: 0.5, indoors: 0.22, most: 0.9 }
/** Snow takes the edges off everything, and most of it off anything outdoors. Fog only takes the far away. */
const SNOW = { outdoors: 0.35, indoors: 0.75 }
const FOG = { sea: 0.6, gulls: 0.4 }

type Change = (loops: PlaceSound['loops'], room: RoomId) => PlaceSound['loops']

function rain(loops: PlaceSound['loops'], room: RoomId) {
  const roof = ROOF_OF[room]
  return {
    ...loops,
    ...rooms[room].outside && { rain: roof ? RAIN.pastTheRoof : RAIN.open },
    ...roof && { [`rain-${roof}`]: RAIN.roof },
  }
}

const wind: Change = (loops, room) => ({ ...loops, wind: Math.min(WIND.most, (loops.wind ?? 0) + (rooms[room].outside ? WIND.outdoors : WIND.indoors)) })

const snow: Change = (loops, room) =>
  Object.fromEntries(Object.entries(loops).map(([name, level]) => [name, level * (rooms[room].outside ? SNOW.outdoors : SNOW.indoors)]))

const fog: Change = loops => loops.sea === undefined ? loops : { ...loops, sea: loops.sea * FOG.sea }

const CHANGES: Record<Weather, Change> = { dry: loops => loops, rain, wind, snow, fog }

/** Bees stay in when it is wet, and all winter. */
function withoutBees({ bees: _, ...loops }: PlaceSound['loops']): PlaceSound['loops'] {
  return loops
}

function work({ loops, gulls }: PlaceSound, room: RoomId, { month, weather }: Sky): PlaceSound {
  const hasBees = !areBeesIn(month) && (weather === 'dry' || weather === 'wind')
  const calling = weather === 'snow' ? undefined : weather === 'fog' && gulls ? gulls * FOG.gulls : gulls
  return { loops: CHANGES[weather](hasBees ? loops : withoutBees(loops), room), ...calling !== undefined && { gulls: calling } }
}

const known = new Map<string, PlaceSound>()

/** What a room sounds like under a sky. The same one is the same object every time, so nothing starts again for no reason. */
export function soundUnder(room: RoomId, area: AreaId, sky: Sky): PlaceSound {
  const name = `${room} ${area} ${sky.month} ${sky.weather}`
  const found = known.get(name) ?? work(soundOf(room, area), room, sky)
  known.set(name, found)
  return found
}
