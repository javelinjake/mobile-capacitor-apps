import type { Save } from '../rules/types'
import type { Thing } from './types'
import { isLantern } from '../games/lantern-walk'
import { bigDayOn } from '../rules/big-days'
import { tiles } from './types'

/** The lantern you drew for the Lantern Walk. It is on the quay that night, and by your front door from the next morning on. */

export const hangsAtHome = (save: Pick<Save, 'day' | 'lantern'>): boolean => isLantern(save.lantern) && bigDayOn(save.day)?.id !== 'lantern-walk'

export const yourLantern: Thing = {
  id: 'your-lantern',
  at: tiles(14, 6),
  tap: tiles(14, 4, 1, 2),
  when: hangsAtHome,
  use: {
    kind: 'look',
    label: 'Look at your lantern',
    says: [
      'Your lantern, from the Lantern Walk. It lights itself when it gets dark. Nobody’s owned up to that.',
      'You can see it from the corner of the lane. It’s how you know which house is yours.',
    ],
  },
}
