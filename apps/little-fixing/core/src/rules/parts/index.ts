import type { Part } from '../types'
import away from './away.json'
import greatWobbling from './great-wobbling.json'
import house from './house.json'
import muchRattling from './much-rattling.json'
import netherCreak from './nether-creak.json'
import otherLight from './other-light.json'
import quests from './quests.json'

/**
 * Everything to mend or make that is not one of the sixty, a file to a set: your house, the side quests, the villages down
 * the line, and whatever comes after. A new chapter adds its file here, and nothing that counts the sixty hooks changes.
 */
export const extras: Part[] = [
  ...house as unknown as Part[],
  ...quests as unknown as Part[],
  ...muchRattling as unknown as Part[],
  ...netherCreak as unknown as Part[],
  ...greatWobbling as unknown as Part[],
  ...otherLight as unknown as Part[],
  ...away as unknown as Part[],
]
