import { greatWobbling } from './great-wobbling'
import { muchRattling } from './much-rattling'
import { netherCreak } from './nether-creak'

/** Every village’s maps, and everybody’s day. A new one is a file beside this and a line in each of these. */
export const villageRooms = {
  ...muchRattling.rooms,
  ...netherCreak.rooms,
  ...greatWobbling.rooms,
}

export const villageDays = {
  ...muchRattling.people,
  ...netherCreak.people,
  ...greatWobbling.people,
}
