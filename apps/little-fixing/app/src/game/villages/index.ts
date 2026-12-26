import type { Shown } from '../shown'
import type { SoundName } from '@/lib/sound'
import { trainStarting } from './much-rattling'

/** What a village makes a noise about by itself, besides its tune. One that does is a file like the other, and a line here. */
const noises: ((before: Pick<Shown, 'save' | 'room' | 'page'>, now: Pick<Shown, 'save' | 'room' | 'page'>) => SoundName[])[] = [
  trainStarting,
]

export const villageNoises = (before: Shown, now: Shown): SoundName[] => noises.flatMap(noise => noise(before, now))
