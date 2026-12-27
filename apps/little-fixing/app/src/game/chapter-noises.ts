import type { Shown } from './shown'
import type { SoundName } from '@/lib/sound'
import { unread, weatherOn } from '@ld/little-fixing-core'

type Moment = Pick<Shown, 'save' | 'room'>

const REED = 'fog-horn-reed'
/** Wherever you would hear a horn out on the breakwater. */
const BY_THE_SEA: Shown['room'][] = ['harbour', 'tideline', 'sandbank', 'lens-room']

/** Post coming through the door, and the fog horn: once as its reed goes in, and then whenever you go down to the sea in fog. */
export function chapterNoises(before: Moment, now: Moment): SoundName[] {
  const { save, room } = now
  const hasPost = save.letters !== before.save.letters && unread(save).length > unread(before.save).length
  const isIn = save.fitted[REED] !== undefined
  const isNew = isIn && before.save.fitted[REED] === undefined
  const isHeard = isNew || (isIn && room !== before.room && BY_THE_SEA.includes(room) && !BY_THE_SEA.includes(before.room) && weatherOn(save) === 'fog')
  return [...hasPost ? ['letter'] as const : [], ...isHeard ? ['fog-horn'] as const : []]
}
