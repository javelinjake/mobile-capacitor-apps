import { greatWobbling } from './great-wobbling'
import { muchRattling } from './much-rattling'
import { netherCreak } from './nether-creak'

/** Every room down the line. A new village is a folder like the other, and a line here. */
export const villagePlaces = {
  ...muchRattling,
  ...netherCreak,
  ...greatWobbling,
}
