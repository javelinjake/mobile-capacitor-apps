import type { Scene } from '../../types'
import type { When } from '../../when'
import { isAllPutRight } from '../../../rules/sets'
import { isVillageOpen, stageOf, villageCalled } from '../../../rules/villages'
import { tell, voice } from '../../say'
import { after } from '../../when'

const morwenna = voice('Morwenna')
const stan = voice('Stan')
const dot = voice('Dot')

const here = villageCalled('great-wobbling')
/** All eleven, and not one of them drooping or cracked: nothing in the village moves in the last scene. */
const isAllMended: When = (village, save) => isAllPutRight(village, save, here.id)
/** There is a clamp, a strap and a latch, and so there is no reason not to. */
const canGoUp = after(...here.side)

/** From getting off the railcar for the first time to the village standing still, in the order they come. */
export const scenes: Scene[] = [
  {
    id: 'arriving-great-wobbling',
    rooms: ['great-wobbling'],
    cast: ['Stan', 'Dot'],
    when: (_, save) => isVillageOpen(save, 'great-wobbling'),
    says: [
      stan('Careful. Slowly. That’s it. The village leans to whichever side you’re on. It’s nothing you’ve done.'),
      dot('It’s a bit what you’ve done. We’re the café, Stan and me. We’re twins. Have you had your tea?'),
      stan('Your workbench is on a trolley. It was a cake trolley. It’ll come and find you, wherever you’ve got to.'),
      tell('Dot goes to see to a table that’s going past. Stan leans in.'),
      stan('Don’t say anything about the leaning. I’m used to it. Dot’s the nervous one.'),
      tell('Stan goes to see to the same table, coming back. Dot leans in.'),
      dot('Did Stan say anything? Only don’t bring it up. I’m fine. Stan’s the nervous one.'),
    ],
  },
  {
    id: 'about-the-top',
    with: 'Morwenna',
    when: (_, save) => stageOf(save, here) !== 'jobs' && save.fitted['picnic-box-latch'] === undefined,
    says: [
      morwenna('Thirty years I’ve driven this car. Do you know who’s never once been up in it? Stan and Dot.'),
      morwenna('Stan would go, only it’d worry Dot. Dot would go, only it’d worry Stan. I’ve heard both. Hmm hmm.'),
      morwenna('There’s always a reason. The telescope’s broken. There’s no strap. The picnic box won’t shut.'),
      morwenna('I’m only the driver. But if all three of those got mended, I’d like to see what they came up with next.'),
    ],
  },
  {
    id: 'the-view',
    rooms: ['top-station'],
    cast: ['Stan', 'Dot', 'Morwenna'],
    when: canGoUp,
    leads: 'There’s a picnic going up in the cable car',
    says: [
      tell('Stan and Dot are at the top of the mountain. They’re holding hands, quite hard.'),
      stan('I only came up because Dot wanted to.'),
      dot('I only came up because Stan did.'),
      morwenna('They both asked me to hum. They asked at the same time.'),
      tell('Nobody says anything for a bit. There’s a great deal of it to look at.'),
      stan('Has it always been here?'),
      morwenna('Every day. I did say.'),
      dot('It isn’t moving. Stan. I’m stood on it, and it isn’t moving.'),
      stan('Are you nervous?'),
      dot('No. Are you?'),
      stan('No.'),
      tell('They don’t let go.'),
      dot('Well, we’ve got sandwiches. There’s cheese, and there’s cheese. The box stayed shut the whole way.'),
    ],
  },
  {
    id: 'great-wobbling-mended',
    rooms: ['great-wobbling'],
    cast: ['Dot', 'Stan', 'Morwenna'],
    when: isAllMended,
    leads: 'They’re all on the one side, by the café',
    says: [
      morwenna('We’re all on the one deck. Every one of us. There’s nobody standing opposite.'),
      stan('I’m all right. Are you all right, Dot?'),
      dot('I’m all right. Have you got the marble?'),
    ],
    opens: { kind: 'finale', village: 'great-wobbling' },
  },
]
