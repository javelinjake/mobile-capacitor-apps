import type { Scene } from '../types'
import { canGo } from '../../rules/jobs'
import { tell, voice } from '../say'

const pat = voice('Pat')

/** Pat's van, which is how you get filament without going out for it. */
export const van: Scene[] = [
  {
    // `PATS_VAN` in `rules/deliveries.ts`: nothing can be ordered until this has been said.
    id: 'pats-van',
    with: 'Pat',
    when: (village, save) => save.day >= village.rules.deliveries.fromDay && canGo(save, 'street'),
    says: [
      pat('Has anybody told you about the van? It goes at five, and it’s back by seven with whatever you asked it for.'),
      pat('Filament, for you. Threes, any mix. It’s cheaper than I am. I’ve told it what I think of that.'),
      pat('Here’s a pad of slips. The top one’s got a biscuit on it. Not a picture of one.'),
      tell('Pat’s slips are in your notebook, with the orders.'),
    ],
  },
]
