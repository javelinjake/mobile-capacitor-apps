import type { Save } from '../rules/types'
import type { Thing } from './types'
import { hasTheCup } from '../games/regatta'
import { bigDayOn } from '../rules/big-days'
import { yearOf } from '../rules/calendar'
import { tiles } from './types'

/** The cup from the Regatta. It is on top of the cupboard in your room until the next one, when it goes back to the quay to be won. */

export const isCupAtHome = (save: Pick<Save, 'bigDays' | 'day'>): boolean => hasTheCup(save) && (bigDayOn(save.day)?.id !== 'regatta' || save.bigDays.regatta?.year === yearOf(save.day))

export const yourCup: Thing = {
  id: 'your-cup',
  at: tiles(1, 6),
  tap: tiles(1, 4, 1, 2),
  when: isCupAtHome,
  use: {
    kind: 'look',
    label: 'Look at the cup',
    says: [
      'The Regatta cup. You can see your whole room in it, upside down, and tidier.',
      'On the bottom it says “MADE FOR ONE EGG”. You’re keeping that to yourself.',
    ],
  },
}
