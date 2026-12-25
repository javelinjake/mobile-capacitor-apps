import type { Look } from '@ld/two-point-two-core'
import type { OneShot } from '@/lib/sounds/one-shots'
import { isAway, NUT_CLICKS } from '@ld/two-point-two-core'
import { haptics } from '@/lib/haptics'
import { CLICKS } from '@/lib/sounds/one-shots'
import { playSound } from '@/lib/sounds/sounds'

/** Something that happened between two frames, to be heard and felt. */
export interface Noise {
  sound: OneShot
  feel?: 'light' | 'medium' | 'heavy' | 'error'
}

const isTurning = ({ nut }: Look) => nut.state === 'loosening' || nut.state === 'tightening'

/** What happened between one frame and the next. Never what is about to: a click is the nut’s own, not a hint of one. */
export function noisesBetween(before: Look, after: Look): Noise[] {
  const noises: Noise[] = []
  const add = (sound: OneShot, feel?: Noise['feel']) => noises.push(feel ? { sound, feel } : { sound })
  const [was, now] = [before.stop, after.stop]

  if (after.isPenalty && !before.isPenalty)
    add('tooSoon', 'error')
  if (was.upAt === null && now.upAt !== null)
    add('clank', 'medium')
  // The last click is the nut coming loose or going tight, which have sounds of their own.
  if (isTurning(after) && after.nut.clicks > (was.job === now.job ? before.nut.clicks : 0))
    add(CLICKS[after.nut.state === 'tightening' ? after.nut.clicks - 1 : NUT_CLICKS - after.nut.clicks]!, 'light')
  if (was.job === 'nutOff' && now.job !== 'nutOff')
    add('loose', 'heavy')
  if (was.oldOffSince === null && now.oldOffSince !== null)
    add('whip')
  if (was.job === 'swap' && now.job !== 'swap')
    add('thud', 'medium')
  if (was.job === 'nutOn' && now.job !== 'nutOn')
    add('tight', 'heavy')
  if (!isAway(was) && isAway(now)) {
    add('drop', 'heavy')
    add('leave')
  }
  if (!was.lost && now.lost) {
    add('drop', 'error')
    add('leave')
    add('bounce')
  }
  return noises
}

export function make(noises: readonly Noise[]) {
  for (const { sound, feel } of noises) {
    playSound(sound)
    if (feel === 'error')
      haptics.buzz('error')
    else if (feel)
      haptics.tick(feel)
  }
}
