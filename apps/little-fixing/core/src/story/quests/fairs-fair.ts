import type { QuestWords } from './types'
import { tell, voice } from '../say'

const fitz = voice('Fitz')

export const fairsFair: QuestWords = {
  name: 'Fair’s fair',
  asks: [
    fitz('We practise for the marrow show all year, with string. String! String stretches! String has opinions!'),
    fitz('I should like callipers, to practise with. For the good of the show. No other reason. Don’t look at me.'),
  ],
  asksAgain: [fitz('I mention the callipers again, purely in the name of fairness. I wrote to Fairness. It agreed.')],
  about: 'Fitz would like some callipers to practise for the marrow show with, for reasons.',
  yes: [fitz('Splendid. Look by the shed first. Then you’ll see. Bring a hanky.')],
  notNow: [fitz('Quite right. One mustn’t rush justice. I have waited nineteen shows.')],
  steps: [
    {
      kind: 'look',
      label: 'Look at the frames',
      next: 'Look at the frames by Fitz’s shed, at the allotments',
      waiting: 'By the shed. I’ve put them out to air. I look at them when I’m feeling too well.',
      says: [
        tell('A certificate, in a frame. SECOND. Under it, in very small writing: “by half an inch”.'),
        tell('There are eighteen more, all second. The one first is at the end, turned round to face the wall.'),
      ],
    },
    {
      kind: 'choose',
      question: 'You could make a fair pair. Or a pair that’s an inch too kind, to everybody, all day long.',
      next: 'Tell Fitz what sort of callipers',
      waiting: 'I’ll leave it with you. I’ve turned my back, look, so I can’t influence anybody.',
    },
    {
      kind: 'make',
      part: 'marrow-callipers',
      thing: 'the judging table',
      carry: 'the callipers',
      where: 'by Fitz’s marrow',
      broken: 'A judging table, with a cloth, a rosette and a very stretchy bit of string.',
      waiting: 'The table’s by the marrow. Measure across. Don’t tell her what it’s for.',
      measured: 'As wide as a hand, and it has to slide. It’ll live in a drawer between practices, wrapped in a vest.',
      fitted: [tell('Fitz slides them open, and shut. He does it for quite a while. You can hear him not saying anything.')],
      cracked: 'They’ve snapped. I may have tried them on the shed. The shed’s a good size. Another pair?',
      looksWrong: {
        'droops': 'The callipers have begun to droop. They look as if they’ve seen the size of this year’s.',
        'too-tight': 'The callipers squeak along, and there’s a mallet beside them. The marrows would rather not be next.',
        'too-loose': 'The callipers rattle when you pick them up. It’s this big, says Fitz, or it’s that big.',
      },
    },
  ],
  answers: {
    fair: {
      label: 'A fair pair',
      about: 'An inch is an inch',
      says: [fitz('Fair. Yes. Of course, fair. I was about to say fair. I had my mouth open to say it.')],
      ends: [
        fitz('I’ve had a practice. And I’m second again. By a quarter of an inch! A quarter! I’m gaining!'),
        fitz('Pat’s marrow won it. Pat only grew it to hold a door open. I shook its hand.'),
      ],
      after: 'A fair pair of callipers. The label says HONEST, and under it, in pencil, “more’s the pity”.',
    },
    inch: {
      label: 'An inch too kind',
      about: 'Every marrow comes out bigger. All of them',
      says: [fitz('Everybody’s? But then I should still be second. Everybody’s. Oh, that’s rather lovely.')],
      ends: [
        fitz('We’ve had a practice. Records! All of them! Joyce had a courgette in, and it got a round of applause.'),
        fitz('I’m second. I’ve never been so big and so second in my life. I had to sit on a pumpkin.'),
      ],
      after: 'Callipers that are an inch too kind. There’s a queue. One man’s brought his own thumb.',
    },
  },
}
