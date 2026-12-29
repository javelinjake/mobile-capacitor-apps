import type { QuestWords } from './types'
import { tell, voice } from '../say'

const len = voice('Len')
const ida = voice('Ida')

/** The very last one. It waits for the light. */
export const lastTicket: QuestWords = {
  name: 'The last ticket',
  asks: [
    len('There’s one ticket left on Dad’s roll. One. I’ve looked at it every morning for twenty-two years.'),
    len('It’s Ida’s. She got her ride home, in the end, and no ticket for it. I can’t punch it. There’s no punch.'),
  ],
  asksAgain: [len('That ticket’s still on the roll. I’m only saying.')],
  about: 'There’s one ticket left on the roll, and Len knows who it’s for.',
  yes: [len('Right. Good. I’m not saying it twice. Thank you. That’s twice.')],
  notNow: [len('It’s waited twenty-two years. It won’t curl up now.')],
  steps: [
    {
      kind: 'choose',
      question: 'Every conductor had a shape of their own, so you’d know whose hole it was. Len never had one.',
      next: 'Tell Len what shape the hole should be',
      waiting: 'Dad’s was a star. I never liked to choose. You do it. You know me by now.',
    },
    {
      kind: 'make',
      part: 'ticket-punch',
      thing: 'the punch stand',
      carry: 'the punch',
      where: 'by the tram, in the high street',
      broken: 'A little brass stand, with a chain on it and nothing on the chain.',
      waiting: 'It’s the stand by the stop. It’s only had a chain on it since Dad.',
      measured: 'A hinge, and two small teeth that have to bite. It’s only got the one job. It’s got to do it well.',
      fitted: [
        tell('It goes on the chain. Len tries it on a leaf, and then on another leaf. He gets the ticket out.'),
        tell('Click. It’s a very small sound. He holds it up to the light, and then he gives it to you.'),
      ],
      cracked: 'The punch has gone. I’d been doing leaves. There’s a lot of leaves. Another one, when it suits.',
      looksWrong: { droops: 'The punch has started to droop. It nods on its chain, the way Len does.' },
    },
    {
      kind: 'give',
      label: 'Give Ida the ticket',
      next: 'Take the last ticket to Ida',
      waiting: 'Have you given it to her? No. Don’t tell me. I’ve got my good hat on, that’s all.',
      says: [
        ida('What’s this? I’ve got a pass. Oh.'),
        ida('It’s a single. All the way home. Dated the night I went up.'),
        tell('She looks at the hole in it for some time. Then she goes to find her coat.'),
      ],
    },
  ],
  answers: {
    tram: {
      label: 'A tram',
      about: 'For the driver',
      says: [len('A tram. Well. It is what I do. I’d have said it was showing off, if I’d said it.')],
      ends: [
        ida('He’s put himself on it. Silly man. It’s got the right number of windows. He’ll have counted.'),
        ida('I rode up front, to the end and back. He rang the bell for the corners. Then for no reason.'),
      ],
      after: 'The punch, on its chain. The street’s full of leaves, and every one has got a very small tram in it.',
      called: 'the punch',
    },
    lighthouse: {
      label: 'A lighthouse',
      about: 'For the passenger',
      says: [len('Ah. Yes. That’s the one. It’s her ticket. It ought to know where she’s been.')],
      ends: [
        ida('If you hold it up at night, and wait, it comes on. Every so often. He won’t have thought of that.'),
        ida('He’d thought of it. He’d sat out on that bench and tried it. He’s a very annoying man.'),
      ],
      after: 'The punch, on its chain. Hold a punched leaf up at night, and wait. There. A very small lighthouse, lit.',
      called: 'the punch',
    },
  },
}
