import type { AreaId, RoomId, VillageId, VillagePerson } from '@ld/little-fixing-core'
import type { Tune } from '../notes'
import type { Voice } from '../people'
import type { PlaceSound } from '../places'
import type { Roof } from '../rain'
import type { VillageSound } from './types'
import { greatWobbling } from './great-wobbling'
import { muchRattling } from './much-rattling'
import { netherCreak } from './nether-creak'

/** The villages down the line. A new one is a file like the others, and a line in each of these. Whose voices they are is checked in the second. */
const ALL: Record<VillageId, Omit<VillageSound, 'voices'>> = {
  'much-rattling': muchRattling,
  'nether-creak': netherCreak,
  'great-wobbling': greatWobbling,
}

export const villageVoices: Record<VillagePerson, Voice> = {
  ...muchRattling.voices,
  ...netherCreak.voices,
  ...greatWobbling.voices,
}

const each = Object.entries(ALL)
export const villageTunes = Object.fromEntries(each.map(([id, { tune }]) => [id, tune])) as Record<VillageId, Tune>
export const villageSounds = Object.fromEntries(each.map(([id, { place }]) => [id, place])) as Record<VillageId & AreaId, PlaceSound>
/** What the rain lands on, over each of the rooms with a roof. */
export const villageRoofs: Partial<Record<RoomId, Roof>> = Object.assign({}, ...each.map(([, { roofs }]) => roofs))
export const villageRoomSounds: Partial<Record<RoomId, PlaceSound>> = Object.assign({}, ...each.map(([, { rooms }]) => rooms))
