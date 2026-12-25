import type { Shown } from '../shown'
import type { SoundName } from '@/lib/sound'
import { isRattling, isTrainOver, rooms } from '@ld/little-fixing-core'

type Moment = Pick<Shown, 'save' | 'room' | 'page'>

/** A train is going over your head. */
const isUnderOne = ({ save, room }: Moment) => rooms[room].area === 'much-rattling' && isTrainOver(save)

/** A train as it starts to go over, or as you get off under one, and everything else with it until the pads are in. */
export function trainStarting(before: Moment, now: Moment): SoundName[] {
  // The last scene has a train of its own, and brings it on when it is wanted.
  if (now.page?.kind === 'finale' || !isUnderOne(now) || isUnderOne(before))
    return []
  return isRattling(now.save) ? ['train', 'rattle'] : ['train']
}
