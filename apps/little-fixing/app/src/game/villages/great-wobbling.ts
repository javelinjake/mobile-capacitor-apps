import type { Shown } from '../shown'
import type { SoundName } from '@/lib/sound'

/** The village goes over to your side, with you and everything else on it. */
export function goingOver(before: Pick<Shown, 'save' | 'room'>, now: Pick<Shown, 'save' | 'room'>): SoundName[] {
  return now.room === before.room && now.save.leans !== before.save.leans ? ['leaning'] : []
}
