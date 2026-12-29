import type { QuestWords } from './types'
import { tell, voice } from '../say'

const dev = voice('Dev')

export const darkStop: QuestWords = {
  name: 'The dark stop',
  asks: [
    dev('You know the bus stop, by the shop? There’s no light on it. I get the last bus from there.'),
    dev('Last week I got on, sat down and said good evening. It was the shelter. It wasn’t even the bus.'),
  ],
  asksAgain: [dev('That stop’s still dark, by the way. I said good evening to a hedge last night.')],
  about: 'The last bus goes from a stop with no light, and Dev has been sitting in the wrong things.',
  yes: [dev('Thanks. Have a look at it. It’s easier to see when you can see it.')],
  notNow: [dev('No problem. I’ve got a torch. It’s in the dark somewhere.')],
  steps: [
    {
      kind: 'look',
      label: 'Look up at the lamp',
      next: 'Look at the bus stop, in the high street',
      waiting: 'It’s the one by the shop. It’s got a timetable. I’ve only ever felt it.',
      says: [
        tell('There is a lamp. It works, too. It’s just got no shade, so it lights up the sky and a moth.'),
        tell('Down here there’s a bench, and a path that goes off round the corner without telling anybody.'),
      ],
    },
    {
      kind: 'choose',
      question: 'A shade would send the light down. It can be over the bench, or along the path.',
      next: 'Tell Dev where the light should go',
      waiting: 'Is it better to see where you are, or where you’re going? I’ve been up a while.',
    },
    {
      kind: 'make',
      part: 'stop-lamp-shade',
      thing: 'the stop’s lamp',
      carry: 'the shade',
      where: 'at the bus stop',
      broken: 'A lamp on a pole, giving all it’s got to one moth.',
      waiting: 'It’s only the top bit. You can stand on the bench. I’ve lain on it. It’s solid.',
      measured: 'One round rim, up a pole, out in whatever comes in off the sea. It’ll never see the inside of anything.',
      fitted: [tell('It goes on with a click. The light comes down. The moth comes down with it.')],
      cracked: 'The shade’s split, and the moth’s got its sky back. It looks pleased. Could we do another?',
      looksWrong: { droops: 'The shade’s drooping. The light has slid down a bit, as if it’s looking for something it dropped.' },
    },
  ],
  answers: {
    bench: {
      label: 'Over the bench',
      about: 'Somewhere to wait that looks waited in',
      says: [dev('The bench. Then I could read. I’ve had a book in this pocket since March.')],
      ends: [
        dev('I’m on chapter four. I’ve missed two buses. I looked up, and they’d just gone round me.'),
        dev('There was a lady there last night, knitting. She doesn’t even get the bus.'),
      ],
      after: 'A bench in a pool of light. Somebody’s left a cushion, a book, and half a scarf still on its needles.',
    },
    path: {
      label: 'Along the path',
      about: 'All the way to the corner',
      says: [dev('The path. Yes. It’s not the waiting that’s dark, is it? It’s the bit after.')],
      ends: [
        dev('I walked home and I could see my own feet, all the way. I’d forgotten I had the odd shoes on.'),
        dev('Marta leaves her curtain open now. She says it’s like somebody’s left a light on for you.'),
      ],
      after: 'A long strip of light, from the stop to the corner. People walk along it as if it’s a carpet.',
    },
  },
}
