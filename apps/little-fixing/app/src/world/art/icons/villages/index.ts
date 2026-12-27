import { GREAT_WOBBLING } from './great-wobbling'
import { MUCH_RATTLING } from './much-rattling'
import { NETHER_CREAK } from './nether-creak'

/** Everything you make down the line. A new village is a file like the other, and a line here. */
export const VILLAGE_ICONS: Record<string, readonly string[]> = {
  ...MUCH_RATTLING,
  ...NETHER_CREAK,
  ...GREAT_WOBBLING,
}
