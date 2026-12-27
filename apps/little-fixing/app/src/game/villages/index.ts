import type { Shown } from '../shown'
import type { SoundName } from '@/lib/sound'
import { basketComing, goingOver } from './great-wobbling'
import { trainStarting } from './much-rattling'
import { settingOff } from './nether-creak'

/** What a village makes a noise about by itself, besides its tune. One that does is a file like the other, and a line here. */
const noises: ((before: Pick<Shown, 'save' | 'room' | 'page' | 'crossing'>, now: Pick<Shown, 'save' | 'room' | 'page' | 'crossing'>) => SoundName[])[] = [
  trainStarting,
  settingOff,
  goingOver,
  basketComing,
]

export const villageNoises = (before: Shown, now: Shown): SoundName[] => noises.flatMap(noise => noise(before, now))
