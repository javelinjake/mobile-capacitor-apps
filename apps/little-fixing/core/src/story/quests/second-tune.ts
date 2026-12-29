import type { QuestWords } from './types'
import { tell, voice } from '../say'

const lall = voice('Mrs Lall')
const dov = voice('Dov')

export const secondTune: QuestWords = {
  name: 'The second tune',
  asks: [
    lall('There were two drums with my music box. One played. The other I lent to Dov, in 1998.'),
    lall('I have not mentioned it since. I did not wish to seem to be keeping count. It has been a while.'),
  ],
  asksAgain: [lall('I do not like to bring up the second drum. I have now brought it up.')],
  about: 'Mrs Lall’s music box has a second drum. Dov has had it since 1998.',
  yes: [lall('You are kind. Do not say that I sent you. Say it if he asks.')],
  notNow: [lall('Naturally. It is only a tune. One has waited this long.')],
  steps: [
    {
      kind: 'hear',
      next: 'Ask Dov about the drum, at the harbour',
      waiting: 'Dov will say that it is for sale. Do not pay him. Nod, and hold out your hand.',
      says: [
        dov('This? This isn’t for sale. She lent it me when I was poorly. I’ve been meaning to say thank you.'),
        dov('It never played. I never told her. I sat there and looked at it, and I got better.'),
        tell('He wraps it in a yard of good rope. He doesn’t charge for the rope.'),
      ],
    },
    {
      kind: 'make',
      part: 'drum-gears',
      thing: 'the second drum',
      carry: 'the gears',
      where: 'at Mrs Lall’s, in the flats',
      broken: 'A little brass drum with bumps on. It’s waiting for something to turn it.',
      waiting: 'It is on the small table. I have moved the doily, so as to see it.',
      measured: 'Two little gears are missing. They’ll be rubbing along together for as long as anybody winds it.',
      fitted: [
        tell('They drop in, one, two, and the drum makes three. It turns. It’s a dance, and rather a fast one.'),
        lall('Good heavens. I had quite forgotten I was like that.'),
      ],
      mended: 'The second drum. It goes round so fast that the bumps are a blur.',
      cracked: 'I am sorry to say it has slipped a gear. It has become a march. One found oneself marching.',
      looksWrong: {
        droops: 'One of the little gears is sagging. The tune sits down for a moment in the same place every time.',
        backwards: 'The tune starts with the last note. By the end of it you know exactly where you are.',
      },
    },
    {
      kind: 'choose',
      question: 'It’s too good a tune for a drawer. She looks at the window, and then at the wall Wren’s behind.',
      next: 'Help Mrs Lall decide about the tune',
      waiting: 'I had thought of the window. Or there is a child next door who takes things apart.',
    },
  ],
  answers: {
    street: {
      label: 'Play it for the street',
      about: 'Window up, every day at four',
      says: [
        lall('With the window up? What would people think? Yes. Let us find out.'),
        tell('She winds it, and opens the window. Down in the street, somebody’s shopping starts to dance.'),
      ],
      ends: [lall('Len is dancing with a lamp post. I have always said he had good posture.')],
      after: 'The second drum, on the sill. At four o’clock the whole street finds a reason to be under the window.',
    },
    wren: {
      label: 'Teach it to Wren',
      about: 'She’ll want to see how it works',
      says: [
        lall('I shall need four cushions, a biscuit, and somebody to hide the screwdrivers.'),
        tell('Wren plays it on the edge of the table, with a spoon. It’s nearly right. She does it until teatime.'),
      ],
      ends: [lall('She asked me what it was for. I said it was for this. I do not know when I have been so tired.')],
      after: 'The second drum, and a small chair next to it. There’s a timetable: “WREN, 4 o’clock. SCALES. BISCUIT.”',
    },
  },
}
