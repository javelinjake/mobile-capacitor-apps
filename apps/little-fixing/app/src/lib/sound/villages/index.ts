import type { AreaId, RoomId, VillageId, VillagePerson } from '@ld/little-fixing-core'
import type { Tune } from '../notes'
import type { Voice } from '../people'
import type { PlaceSound } from '../places'
import type { VillageSound } from './types'
import { muchRattling } from './much-rattling'

/** The villages down the line. A new one is a file like the others, and a line in each of these. */
const ALL: Record<VillageId, VillageSound> = {
  'much-rattling': muchRattling,
}

export const villageVoices: Record<VillagePerson, Voice> = {
  ...muchRattling.voices,
}

const each = Object.entries(ALL)
export const villageTunes = Object.fromEntries(each.map(([id, { tune }]) => [id, tune])) as Record<VillageId, Tune>
export const villageSounds = Object.fromEntries(each.map(([id, { place }]) => [id, place])) as Record<VillageId & AreaId, PlaceSound>
export const villageRoomSounds: Partial<Record<RoomId, PlaceSound>> = Object.assign({}, ...each.map(([, { rooms }]) => rooms))
