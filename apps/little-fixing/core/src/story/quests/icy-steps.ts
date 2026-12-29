import type { QuestWords } from './types'
import { tell, voice } from '../say'

const noor = voice('Noor')

export const icySteps: QuestWords = {
  name: 'The icy steps',
  asks: [
    noor('The harbour steps are lethal. I’ve filled in a form about it. I slipped, taking the form down.'),
    noor('The form came back. It says I must ask a competent person. I’ve ticked the box marked you.'),
  ],
  asksAgain: [noor('The form about the steps has come back again. It was asking after you.')],
  about: 'The harbour steps are slippery, and there is a form about it.',
  yes: [noor('Noted, with thanks. Please inspect the steps. Hold the wall. The wall’s been told.')],
  notNow: [noor('That’s quite in order. The form doesn’t expire. I asked it.')],
  steps: [
    {
      kind: 'look',
      label: 'Look at the steps',
      next: 'Look at the steps up to the old quay, at the harbour',
      waiting: 'They’re on the left. Please don’t run. Please don’t do whatever Kit does.',
      says: [
        tell('Stone steps, worn smooth. On each one there’s a neat sign: MIND THIS STEP. They’re numbered.'),
        tell('At the bottom there’s a small pile of the signs. They slipped.'),
      ],
    },
    {
      kind: 'choose',
      question: 'Rubbery grips, one to a step. They can have any pattern you like. The form doesn’t mention patterns.',
      next: 'Tell Noor which pattern the grips should have',
      waiting: 'There’s a box for “pattern”. I drew it in myself. I’d like something to put in it.',
    },
    {
      kind: 'make',
      part: 'step-grips',
      thing: 'the steps',
      carry: 'the grips',
      where: 'up to the old quay, at the harbour',
      broken: 'The steps up to the old quay. A gull’s going down them sitting down.',
      waiting: 'Measure the third one. It’s the most average. I checked.',
      measured: 'As deep as a boot, with a screw at each corner. Whatever goes there has to hold on, and be stood on.',
      fitted: [tell('One to a step. Noor walks up. Noor walks down. Noor does it again, a little bit faster.')],
      cracked: 'The grips have parted. I’ve put the signs back. Two of them have already gone. Another set, please.',
      looksWrong: { droops: 'One of the grips has gone soft at the edge. It looks like it’s dipping a toe in.' },
    },
  ],
  answers: {
    waves: {
      label: 'Waves',
      about: 'All going the same way: up',
      says: [noor('Waves. Appropriate. They’d have to be regular waves. Good. I’ve written “regular”.')],
      ends: [
        noor('Nobody’s slipped. I’ve no accidents to file. I’ve had to file that there weren’t any.'),
        noor('I stood on the middle one at high tide. For a moment it was all waves. I didn’t write it down.'),
      ],
      after: 'Six steps, with a wave on each. At high tide you can’t tell where the harbour stops.',
    },
    fish: {
      label: 'Fish',
      about: 'One each, and no two the same',
      says: [noor('Fish? On a safety surface? I’ll have to look it up. It doesn’t say no. It doesn’t say no!')],
      ends: [
        noor('Children are using the steps on purpose. They say hello to each fish. It’s very orderly.'),
        noor('The fourth one looks like the harbour inspector. I’ve said so on the form. Under “Comments”.'),
      ],
      after: 'Six steps, with a fish on each. They’ve all been named, on a small official list.',
    },
  },
}
