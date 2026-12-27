import type { Thing } from '../how'
import { GREAT_WOBBLING } from './great-wobbling'
import { MUCH_RATTLING } from './much-rattling'
import { NETHER_CREAK } from './nether-creak'

/** What there is to measure down the line. A new village is a file like the other, and a line here. */
export const VILLAGE_THINGS: Record<string, Thing> = {
  ...MUCH_RATTLING,
  ...NETHER_CREAK,
  ...GREAT_WOBBLING,
}
