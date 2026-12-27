import type { MessageId } from '../../../rules/other-light'

/** What you can say back to each thing the light says, what it says to that, and what you make of it. All of them are good answers. */

export interface LightAnswer {
  /** What goes out, in flashes. */
  words: string
  /** What comes back. */
  reply: string
  /** Said once it has. */
  after: string
}

export interface MessageWords {
  /** What you make of it, once it has been read. */
  read: string
  answers: readonly [LightAnswer, LightAnswer, LightAnswer]
}

export const messageWords: Record<MessageId, MessageWords> = {
  'hello': {
    read: 'It’s been saying hello since January. It must have been saying it for a while.',
    answers: [
      { words: 'HELLO', reply: 'HELLO HELLO', after: 'It says it twice. It’s had thirty years to save them up.' },
      { words: 'GOOD EVENING', reply: 'IT IS NOW', after: 'It says it slowly, so that you don’t miss any of it.' },
      { words: 'SORRY WE ARE LATE', reply: 'ONLY THIRTY YEARS', after: 'Then it goes on and off, very fast, for no reason. You think it’s laughing.' },
    ],
  },
  'who-is-that': {
    read: 'It’s a fair question. You look down at the village, and have a think.',
    answers: [
      { words: 'THE VILLAGE', reply: 'ALL OF YOU', after: 'You count the windows with a light in. Yes. More or less all of you.' },
      { words: 'ONLY US', reply: 'ONLY ME', after: 'So there’s one of them. You leave the shutter open a bit longer than you need to.' },
      { words: 'THE PRINTER', reply: 'HEARD OF YOU', after: 'You read it again, to be sure. That’s what it says.' },
    ],
  },
  'ours-broke': {
    read: 'It doesn’t say what. It just says it, and then it waits.',
    answers: [
      { words: 'SO DID OURS', reply: 'WHO MENDED IT', after: 'Everybody did. That’s a lot of letters. You point the light at the village instead.' },
      { words: 'WHAT BROKE', reply: 'MOST OF IT', after: 'There’s a long gap, and then a bit more. It says PUMP FIRST.' },
      { words: 'CAN WE HELP', reply: 'HEARD YOU MIGHT', after: 'Somebody’s been talking. You think of Pat. Even Pat isn’t that loud.' },
    ],
  },
  'coming-over': {
    read: 'You read it twice. Then you go and find a chair, and read it again sitting down.',
    answers: [
      { words: 'MIND THE ROCKS', reply: 'THEY ARE MY ROCKS', after: 'That’s you told.' },
      { words: 'KETTLE IS ON', reply: 'TWO SUGARS', after: 'You tell Bex. Bex has got a mug out before you’ve finished the sentence.' },
      { words: 'WHEN', reply: 'SATURDAY', after: 'It doesn’t say which one.' },
    ],
  },
}

export const answerCalled = (id: MessageId, words: string): LightAnswer | undefined => messageWords[id].answers.find(answer => answer.words === words)
