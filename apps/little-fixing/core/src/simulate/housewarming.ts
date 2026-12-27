import type { Save, Village } from '../rules/types'
import type { Errand } from './errands'
import type { Kind } from './kinds'
import { playScene, sceneIn, sceneWith } from '../play/scenes'
import { PARTY, PARTY_ASKED } from '../rules/party'

/** Bex asking everybody round, and then being there. Only for somebody who wants what is in the tin on the table. */

/** Real seconds to be asked, and to go round and say hello. */
const PARTY_TAKES = { asked: 20, party: 120 }

export function housewarming(village: Village, save: Save, { fillsTheBook }: Kind): Errand[] {
  if (!fillsTheBook)
    return []
  const asked = sceneWith(village, save, 'Bex')
  const party = sceneIn(village, save, 'kitchen')
  return [
    ...(asked?.id === PARTY_ASKED ? [{ at: 'part-kettle-lid-knob' as const, seconds: PARTY_TAKES.asked, act: (now: Save) => playScene(village, now, asked).save }] : []),
    ...(party?.id === PARTY ? [{ at: 'part-kettle-lid-knob' as const, seconds: PARTY_TAKES.party, act: (now: Save) => playScene(village, now, party).save }] : []),
  ]
}
