import type { QuestWords } from './types'
import { tell, voice } from '../say'

const sunita = voice('Sunita')

/** February, when it rains and nobody is out, so it is kept for then. */
export const biscuitCutter: QuestWords = {
  name: 'The biscuit trolley',
  asks: [
    sunita('It’s February. I had one customer yesterday, and he only wanted to know the time.'),
    sunita('So I’m doing biscuits. People will walk through rain for a biscuit. It has to be a good one, though.'),
  ],
  asksAgain: [sunita('I’m still doing round biscuits. Dev ate one and said “yes, that’s a biscuit”. That was all he said.')],
  about: 'Sunita’s baking to get people through February, and every biscuit’s round.',
  yes: [sunita('Lovely. There’s a trolley by the tea table. Have a look at it, and be honest.')],
  notNow: [sunita('Quite all right. They’ll keep. That’s rather what’s wrong with them.')],
  steps: [
    {
      kind: 'look',
      label: 'Look at the biscuits',
      next: 'Look at the biscuit trolley, in the café',
      waiting: 'It’s the trolley by the tea table. Go on. You can say it.',
      says: [
        tell('Six round biscuits, and the jam jar they were cut out with. One’s got a bit of label on it.'),
        tell('They taste very nice. They look like something that’s come off something.'),
      ],
    },
    {
      kind: 'choose',
      question: 'You can print a cutter in any shape. What would people come out for?',
      next: 'Tell Sunita what shape they should be',
      waiting: 'What’s it to be? I’ve got the oven on, and I’m only heating the kitchen.',
    },
    {
      kind: 'make',
      part: 'biscuit-cutter',
      thing: 'the trolley',
      carry: 'the cutter',
      where: 'by the tea table, in the Chipped Mug',
      broken: 'A trolley of round biscuits, and a jam jar that’s doing its best.',
      waiting: 'Measure one of the round ones. If you eat it, measure another.',
      measured: 'As wide as a biscuit, and a wall thin enough to cut. It’ll go through the hot wash every night.',
      fitted: [
        tell('It goes down, and it comes up, and there’s a biscuit. Sunita does another five without saying anything.'),
        sunita('Now that’s not only a biscuit. That’s a reason to put your boots on.'),
      ],
      cracked: 'The cutter’s split, so I’ve gone back to the jar. There’s been a letter about it. Could you do another?',
      looksWrong: { droops: 'The cutter’s started to droop. The biscuits have all got a bit of a lean on.' },
    },
  ],
  answers: {
    cat: {
      label: 'The café cat',
      about: 'Ears, a tail, and a cross face in icing',
      says: [sunita('The cat! They’ll like that. I don’t know what the cat’ll say. Something short.')],
      ends: [
        sunita('There was a queue. In February. Everybody eats the tail first, and then says sorry to the cat.'),
        sunita('Dev has the ears off first, so it can’t hear what’s coming. He says it’s kinder.'),
      ],
      after: 'Six biscuit cats, all looking at you. The real one’s on the far side of the room, looking at the wall.',
    },
    tram: {
      label: 'The tram',
      about: 'Six windows, and a bell on the front',
      says: [sunita('The tram. Oh, very good. Then they can say they came by it, and went home with it.')],
      ends: [
        sunita('Len had one with his tea. He counted the windows, and then he had to go and stand outside.'),
        sunita('Dev lines his up in a timetable. He always eats the last one home.'),
      ],
      after: 'Six biscuit trams, nose to tail. There were seven, and there’s a note: “Cancelled. Sorry. Len.”',
    },
  },
}
