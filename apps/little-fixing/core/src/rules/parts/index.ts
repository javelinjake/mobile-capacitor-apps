import type { Part } from '../types'
import muchRattling from './much-rattling.json'
import quests from './quests.json'

/**
 * Everything to mend or make that is not one of the sixty, a file to a set: your house, the side quests, the villages down
 * the line, and whatever comes after. A new chapter adds its file here, and nothing that counts the sixty hooks changes.
 */
export const extras: Part[] = [
  ...quests as unknown as Part[],
  ...muchRattling as unknown as Part[],
]
