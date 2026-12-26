import type { Save, Who } from '../rules/types'
import type { Outcome } from './outcome'
import { isPartyOn } from '../rules/party'
import { atTheParty } from '../story/party'

/** One line from everybody at the housewarming, the first time you say hello to them. */
export function partyTalk(save: Save, who: Who): Outcome | null {
  const id = `party-${who}`
  if (!isPartyOn(save) || save.seen.includes(id))
    return null
  return { save: { ...save, seen: [...save.seen, id] }, says: [{ who, words: atTheParty[who] }] }
}
