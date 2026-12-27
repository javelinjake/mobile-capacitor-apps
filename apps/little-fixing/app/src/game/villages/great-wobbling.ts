import type { Shown } from '../shown'
import type { SoundName } from '@/lib/sound'
import { onTheStep, rooms } from '@ld/little-fixing-core'

/** The village goes over to your side, with you and everything else on it. */
export function goingOver(before: Pick<Shown, 'save' | 'room'>, now: Pick<Shown, 'save' | 'room'>): SoundName[] {
  return now.room === before.room && now.save.leans !== before.save.leans ? ['leaning'] : []
}

const byCable = ({ save }: Pick<Shown, 'save'>) => onTheStep(save).filter(({ minute }) => minute !== undefined).length

/** A basket has come down the cable to your garden. You hear its bell if you are at home, and it waits if you are not. */
export function basketComing(before: Pick<Shown, 'save' | 'room'>, now: Pick<Shown, 'save' | 'room'>): SoundName[] {
  return now.save !== before.save && rooms[now.room].area === 'home' && byCable(now) > byCable(before) ? ['basket'] : []
}
