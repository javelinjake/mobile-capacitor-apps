import type { Save } from '@ld/little-fixing-core'
import type { Shown } from './shown'
import type { SoundName } from '@/lib/sound'
import { lastHeard, plans, tallyOfPlans, unread, weatherOn } from '@ld/little-fixing-core'

type Moment = Pick<Shown, 'save' | 'room'>

const REED = 'fog-horn-reed'
/** Wherever you would hear a horn out on the breakwater. */
const BY_THE_SEA: Shown['room'][] = ['harbour', 'tideline', 'sandbank', 'lens-room']

/** Something for the village plans, going in: the last of it is worth more than a thud. */
function buildingNoises(before: Save, now: Save): SoundName[] {
  if (now.plans === before.plans)
    return []
  if (tallyOfPlans(now).done > tallyOfPlans(before).done)
    return ['brass']
  const hasPut = plans.some(({ id }) => now.plans[id]?.money !== before.plans[id]?.money || now.plans[id]?.prints !== before.plans[id]?.prints)
  return hasPut ? ['blocks-down'] : []
}

/** A plastic out of the book. */
const NEW_PLASTIC = ['shell-wood', 'shell-silk', 'shell-glow', 'shell-brass']
const hasNewPlastic = (before: Save, now: Save) => now.seen !== before.seen && NEW_PLASTIC.some(id => now.seen.includes(id) && !before.seen.includes(id))

/** What is rattling, from wherever you have just put your ear. The words say the same. */
function rattleNoises(before: Save, now: Save): SoundName[] {
  const how = now.small.got === before.small.got ? null : lastHeard(now)
  return how ? [`rattle-${how}`] : []
}

/** Post coming through the door, and the fog horn: once as its reed goes in, and then whenever you go down to the sea in fog. */
export function chapterNoises(before: Moment, now: Moment): SoundName[] {
  const { save, room } = now
  const hasPost = save.letters !== before.save.letters && unread(save).length > unread(before.save).length
  const isIn = save.fitted[REED] !== undefined
  const isNew = isIn && before.save.fitted[REED] === undefined
  const isHeard = isNew || (isIn && room !== before.room && BY_THE_SEA.includes(room) && !BY_THE_SEA.includes(before.room) && weatherOn(save) === 'fog')
  return [...hasPost ? ['letter'] as const : [], ...isHeard ? ['fog-horn'] as const : [], ...rattleNoises(before.save, save), ...buildingNoises(before.save, save), ...hasNewPlastic(before.save, save) ? ['brass'] as const : []]
}
