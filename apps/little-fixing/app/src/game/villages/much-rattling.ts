import type { Shown } from '../shown'
import type { SoundName } from '@/lib/sound'
import { isRattling, isTrainOver, rooms } from '@ld/little-fixing-core'

type Moment = Pick<Shown, 'save' | 'room' | 'page'>

/** A train is going over your head. */
const isUnderOne = ({ save, room }: Moment) => rooms[room].area === 'much-rattling' && isTrainOver(save)

/** Not before Cyril has heard it for the first time. It is his. */
const canHearItStrike = (save: Shown['save']) => save.seen.includes('much-rattling-mended') && !isRattling(save)

/** A train as it starts to go over, or as you get off under one, and everything else with it until the pads are in. And ever after, the clock. */
export function trainStarting(before: Moment, now: Moment): SoundName[] {
  // The last scene has a train of its own, and brings it on when it is wanted.
  if (now.page?.kind === 'finale' || !isUnderOne(now) || isUnderOne(before))
    return []
  if (isRattling(now.save))
    return ['train', 'rattle']
  return canHearItStrike(now.save) ? ['train', 'bong'] : ['train']
}
