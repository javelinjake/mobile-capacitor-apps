import type { QuestWords } from './types'
import { tell, voice } from '../say'

const joyce = voice('Joyce')

export const owlBox: QuestWords = {
  name: 'The owl box',
  asks: [
    joyce('Something’s living in my shed. It isn’t a bee. I’d know. They introduce themselves.'),
    joyce('It’s had one of my gloves. I don’t mind that. I just like to know who I’m lending to.'),
  ],
  asksAgain: [joyce('It’s had the other glove now, dear. I’ve left the shed on the latch, for whenever you’re passing.')],
  about: 'Something is living in Joyce’s shed, and it has borrowed a glove.',
  yes: [joyce('Go in quietly, then. If it’s a badger, say you’re with me.')],
  notNow: [joyce('No hurry, dear. It’s got my glove to be going on with.')],
  steps: [
    {
      kind: 'look',
      label: 'Look in the shed',
      next: 'Look in Joyce’s shed, at the allotments',
      waiting: 'Top shelf, by the sound of it. Behind the good jars.',
      says: [
        tell('It’s dark. You wait. On the top shelf, two big round eyes are waiting as well.'),
        tell('An owl, sitting in a glove. It turns its head all the way round, in case you’re behind it.'),
      ],
    },
    {
      kind: 'choose',
      question: 'It can’t stay in with the honey. Joyce has most of a box. Which way should the front door look?',
      next: 'Tell Joyce which way the box should face',
      waiting: 'You’d want a nice view, if you were up all night. I would.',
    },
    {
      kind: 'make',
      part: 'owl-box-front',
      thing: 'the owl box',
      carry: 'the front',
      where: 'by Joyce’s hives',
      broken: 'Most of a box, on a pole. It’s got a floor, a roof, and a draught.',
      waiting: 'It’s up on its pole. It’s only a front it wants. I’ve put the glove in.',
      measured: 'A wide thin front with a round door. It’ll be up there in all weathers, and somebody heavy will land on it.',
      fitted: [tell('It slides on. You both go and stand behind a hive, and look at something else.')],
      cracked: 'The front’s come off in the night. It’s back in my shed, dear. It’s had the other glove. Another?',
      looksWrong: {
        droops: 'The front is sagging. The round door has gone oval. The owl’s started coming in sideways.',
        snapped: 'The front’s tied on with string. One end of the bow has gone. It’s probably inside, being a nest.',
      },
      saysWrong: { snapped: joyce('It went with a crack, dear, so I’ve tied it on with string. I’ve done a bow. Owls like a bow.') },
    },
  ],
  answers: {
    moor: {
      label: 'Facing the moor',
      about: 'All that dark, and most of the mice',
      says: [joyce('The moor. Yes. It’ll be able to see the whole of its work.')],
      ends: [
        joyce('It’s gone straight in, dear. It’ll be off out tonight, like somebody on a night shift. I’ll wave.'),
        joyce('Dev’s seen it. They nod. I think they’re the only two up.'),
      ],
      after: 'The owl box, facing the moor. The owl’s out. There’s a glove hung on the front, drying.',
    },
    bees: {
      label: 'Facing the bees',
      about: 'Company, and something going on',
      says: [joyce('The bees? It’ll like that. They come home just as it’s getting up.')],
      ends: [
        joyce('They’ve been past to say hello. All of them, one at a time. It took most of the evening.'),
        joyce('It sits and watches the hives, all night long. We’ve never had security before.'),
      ],
      after: 'The owl box, facing the hives. The owl’s in. It’s watching forty thousand bees as if it’s counting them.',
    },
  },
}
