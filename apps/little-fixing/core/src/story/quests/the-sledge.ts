import type { QuestWords } from './types'
import { tell, voice } from '../say'

const marta = voice('Marta')
const wren = voice('Wren')

export const theSledge: QuestWords = {
  name: 'The sledge',
  asks: [
    marta('Wren’s done a weather forecast. It’s snow. It’s been snow every day. She’s very committed.'),
    marta('We’ve got a sledge, and it’s got one runner. It goes beautifully. In a circle.'),
  ],
  asksAgain: [marta('We’ve done the circle again. Wren’s given it a name. She’d still like a go at a straight line.')],
  about: 'Marta and Wren have a sledge with one runner. It goes in a circle.',
  yes: [marta('Thank you. It’s leaning on the flats. Wren’s been sitting on it since breakfast.')],
  notNow: [marta('Another day. We’ll do the circle again. We’re getting quite good at the circle.')],
  steps: [
    {
      kind: 'look',
      label: 'Look at the sledge',
      next: 'Look at the sledge, outside the flats',
      waiting: 'It’s outside the front door. It’s the thing with the cushion and the horn.',
      says: [
        tell('A wooden sledge, with one runner, a cushion and a bicycle horn. It says THE FAST ONE on the side.'),
        tell('The other runner’s been a sword, a bridge and a fishing rod. It isn’t coming back.'),
      ],
    },
    {
      kind: 'choose',
      question: 'A long thin runner would go like anything. One with a bend in it would go where you point it.',
      next: 'Tell Marta what sort of runner',
      waiting: 'Fast, or steering? I’ve asked Wren. Wren said “and a horn”.',
    },
    {
      kind: 'make',
      part: 'sledge-runner',
      thing: 'the sledge',
      carry: 'the runner',
      where: 'outside the flats, in the high street',
      broken: 'A sledge with one runner, leaning on a wall. It looks as if it’s been told to wait.',
      waiting: 'It’s against the wall. Measure the side that isn’t there.',
      measured: 'Half as long as the sledge, twice, with a bolt between. It’ll be rubbing on ice with two people on top.',
      watching: ['Wren'],
      fitted: [tell('Both sides touch the ground. You hardly had time to look at it. There’s somebody on it already.')],
      cracked: 'The runner’s gone. We were in the circle when we noticed. It was nice to see it again. Another?',
      looksWrong: {
        droops: 'The runner’s sagging. The sledge looks as though it’s about to sit down.',
        snapped: 'The runner’s tied on with string. The horn’s been given a bow as well, so it won’t feel left out.',
      },
      saysWrong: { snapped: marta('It’s snapped. It’s fine. I’ve tied it up with string. That’s how I mend most things. Things and Tuesdays.') },
    },
  ],
  answers: {
    fast: {
      label: 'A fast one',
      about: 'In a straight line, and quite a long way',
      says: [marta('Fast. All right. I’ll stand at the bottom. I’ll stand at the bottom with a mattress.')],
      ends: [
        wren('I went past the post office! I went past it so fast I saw Pat twice!'),
        marta('She wants me on the back. I came for a summer. Nobody said anything about this. Budge up.'),
      ],
      after: 'THE FAST ONE, on two runners. There’s a list of records on the wall. Marta holds four of them.',
    },
    steers: {
      label: 'One that steers',
      about: 'Round the lamp post, on purpose',
      says: [marta('Steering. Oh, that’s good. Then we could go round things. We’ve only ever gone to things.')],
      ends: [
        wren('I did a corner! And then I did the same corner back! Did you see it? I’ll do it again!'),
        marta('She’s doing deliveries. Mrs Lall had a pint of milk by sledge. She tipped her a button.'),
      ],
      after: 'The sledge, on two runners, one with a bend. The side says THE FAST ONE. Under it: “AND CAREFUL”.',
    },
  },
}
