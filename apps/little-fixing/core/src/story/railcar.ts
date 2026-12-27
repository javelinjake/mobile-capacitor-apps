import type { VillageId } from '../rules/types'
import type { Line } from './types'
import type { When } from './when'
import { railcar, rideTakes } from '../rules/villages'
import { voice } from './say'
import { seen } from './when'

const arthur = voice('Arthur')

/** Something Arthur says over the railcar’s own loudspeaker. It is a metre from his mouth, and it works beautifully. */
export interface Announcement {
  id: string
  /** On the way to this village and nowhere else. Nothing here means any ride but the one home. */
  to?: VillageId
  /** Only on the way home. */
  isHome?: true
  when?: When
  /** Said before any of the others, and only the once. */
  isNews?: true
  says: Line[]
}

/** One to a ride. Each is said once before any of them comes round again. */
export const announcements: Announcement[] = [
  {
    id: 'rail-first',
    isNews: true,
    when: (_, save) => !save.seen.some(id => id.startsWith('rail-')),
    says: [
      arthur('This is your driver. This is also your ticket inspector, and your buffet. I’ve got one flapjack.'),
      arthur('We’ll be passing sheep on the left. Please don’t wave. They get ideas.'),
    ],
  },
  { id: 'rail-hill', says: [arthur('We are now going up a hill. We apologise for the hill.')] },
  { id: 'rail-cow', says: [arthur('We’re being held by a cow. She’ll move when she’s ready. I respect that in a cow.')] },
  { id: 'rail-tunnel', says: [arthur('We’re about to enter a tunnel. It’s a short one. You can hold your breath, if you’d like. I do.')] },
  { id: 'rail-sheep', says: [arthur('Sheep on the left. The same sheep on the right. I don’t know how they do it.')] },
  { id: 'rail-rattling', to: 'much-rattling', says: [arthur('Next stop, Much Rattling. Please hold on to anything you’re fond of.')] },
  { id: 'rail-rattling-quiet', to: 'much-rattling', when: seen('much-rattling-mended'), says: [arthur('Next stop, Much Rattling. I’m told you can hear the clock. I’m going to turn the engine off and see.')] },
  { id: 'rail-creak', to: 'nether-creak', says: [arthur('Next stop, Nether Creak. Change there for the other side of Nether Creak.')] },
  { id: 'rail-creak-turning', to: 'nether-creak', when: seen('nether-creak-mended'), says: [arthur('Next stop, Nether Creak. It’s all going round, so please step off in the direction of travel.')] },
  { id: 'rail-wobbling', to: 'great-wobbling', says: [arthur('Next stop, Great Wobbling. Please get off one at a time, and spread yourselves out.')] },
  { id: 'rail-wobbling-still', to: 'great-wobbling', when: seen('great-wobbling-mended'), says: [arthur('Next stop, Great Wobbling. It isn’t, any more. They’re keeping the name. The sign was paid for.')] },
  {
    // On the way back from the first look round, with things to mend there and nothing to mend them on.
    id: 'rail-bench',
    isNews: true,
    isHome: true,
    when: (_, save) => !save.seen.includes('rail-bench') && !save.printers.some(({ kind }) => kind === 'travelling'),
    says: [
      arthur('This is your driver. There’s a workbench out there with a socket and nothing on it.'),
      arthur('Dov does a printer you can carry. It goes on the luggage rack. I’ve measured.'),
    ],
  },
  { id: 'rail-home', isHome: true, says: [arthur('This is the service home. It’s calling at home. Mind the gap, and mind how you go.')] },
  { id: 'rail-home-tea', isHome: true, when: (_, save) => rideTakes(save) === railcar.takes, says: [arthur('Home in an hour. The kettle went on when we left. That’s timetabling.')] },
  // With a seat by the window it goes by a great deal quicker.
  { id: 'rail-home-quick', isHome: true, when: (_, save) => rideTakes(save) < railcar.takes, says: [arthur('Home in twenty minutes. The kettle won’t have boiled. I’ve apologised to it.')] },
  { id: 'rail-home-window', isHome: true, says: [arthur('If you look out on the right, you’ll see the sea. It’s still there. We check.')] },
]
