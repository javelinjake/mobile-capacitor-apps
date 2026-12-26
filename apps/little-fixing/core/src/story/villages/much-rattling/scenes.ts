import type { Scene } from '../../types'
import type { When } from '../../when'
import { hasCracked } from '../../../rules/jobs'
import { isFinished, isVillageOpen, partsOf, stageOf, villageCalled } from '../../../rules/villages'
import { tell, voice } from '../../say'
import { after, all, between } from '../../when'

const hilda = voice('Hilda')
const cyril = voice('Cyril')
const bea = voice('Bea')

const here = villageCalled('much-rattling')
/** And nothing that has cracked since: a train goes over in the last scene, and not a thing may rattle. */
const isAllMended: When = (village, save) => isFinished(save, here) && !partsOf(here).some(part => hasCracked(village, save, part))

/** From getting off the railcar for the first time to the clock striking, in the order they come. */
export const scenes: Scene[] = [
  {
    id: 'arriving-much-rattling',
    rooms: ['much-rattling'],
    cast: ['Hilda'],
    when: (_, save) => isVillageOpen(save, 'much-rattling'),
    says: [
      hilda('HELLO! YOU’LL BE THE ONE WITH THE PRINTER!'),
      tell('A train goes over. Everything in the village that can rattle, does.'),
      hilda('Sorry. There. That’s it gone. Welcome to Much Rattling. That was the late one. The rest are on the hour.'),
      hilda('Have a look round. If it’s come loose, it’s ours. If it hasn’t, give it a minute.'),
    ],
  },
  {
    id: 'did-it-strike',
    with: 'Cyril',
    when: (_, save) => stageOf(save, here) !== 'jobs',
    says: [
      cyril('Can I ask you something? You’ve got good ears. Does it strike?'),
      cyril('I’ve wound that clock every morning for forty years. It’s meant to strike the hour.'),
      cyril('But there’s a train goes over on the hour. So I’ve never actually heard it.'),
      tell('You think about it. You’ve never heard it either.'),
      cyril('I expect it does. I’d just like to know.'),
    ],
  },
  {
    id: 'that-was-it',
    rooms: ['much-rattling'],
    cast: ['Bea', 'Cyril'],
    when: all(after(...here.side), between(0, 24)),
    leads: 'Bea’s waving her drumsticks at you',
    lastsUntil: 'the-hour',
    says: [
      bea('Stand there. No, there. Now wait. I can feel it winding itself up.'),
      tell('The hour. A train goes over, and you can’t hear a thing. But Bea starts to drum.'),
      tell('Dum. Dum. Dum. As steady as you like. Cyril is counting on his fingers.'),
      cyril('That was it? That was it going?'),
      bea('That was it going.'),
      cyril('Forty years. It’s been going the whole time.'),
      cyril('I don’t suppose. No. It’s silly. I was going to say, I’d love to hear it.'),
    ],
  },
  {
    id: 'much-rattling-mended',
    rooms: ['much-rattling'],
    cast: ['Cyril', 'Bea', 'Hilda'],
    when: all(isAllMended, between(0, 24)),
    leads: 'Everybody’s out by the clock tower',
    lastsUntil: 'the-hour',
    says: [
      hilda('It’s nearly on the hour. Come and stand with us. I’ve brought a cup of tea out.'),
      bea('I’m not going to drum. I’m going to sit on my hands.'),
      cyril('It might not strike. It doesn’t matter if it doesn’t. Shh.'),
    ],
    opens: { kind: 'finale', village: 'much-rattling' },
  },
]
