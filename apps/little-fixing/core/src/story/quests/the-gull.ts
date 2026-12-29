import type { QuestWords } from './types'
import { tell, voice } from '../say'

const kit = voice('Kit')

export const theGull: QuestWords = {
  name: 'The gull',
  asks: [
    kit('That gull’s stealing chips. It isn’t just grabbing them, either. It’s got a system.'),
    kit('I’ve got a system too, but mine’s mostly dropping things. I think it’s learning from me.'),
  ],
  asksAgain: [kit('That gull’s had my chips again. I moved them. It had already moved.')],
  about: 'A gull is stealing Kit’s chips, and it’s better organised than Kit is.',
  yes: [kit('Watch it for a minute. Look casual. Not that casual, it’ll know.')],
  notNow: [kit('No, that’s fair. It’s mostly the small chips.')],
  steps: [
    {
      kind: 'look',
      label: 'Watch the gull',
      next: 'Watch the gull, by Kit’s chips',
      waiting: 'It’s on the roof. Don’t point. It hates that.',
      says: [
        tell('It walks up and down until everybody’s used to it. Then it coughs. Everybody looks round.'),
        tell('One chip. It doesn’t even eat it. It takes it up on the roof, and looks out to sea.'),
      ],
    },
    {
      kind: 'choose',
      question: 'A plastic owl would frighten it off. Though it did look as if it was saving that chip for somebody.',
      next: 'Tell Kit what sort of bird to put up',
      waiting: 'I keep thinking about its face. Do gulls have a face?',
    },
    {
      kind: 'make',
      part: 'decoy-bird',
      thing: 'the empty perch',
      carry: 'the bird',
      where: 'by Kit’s chips, at the harbour',
      broken: 'The end of Kit’s counter, and a pole with nobody on it.',
      waiting: 'There’s a pole at the end of the counter. Measure that. Act natural.',
      measured: 'One pole. It’s the sunniest, windiest bit of the whole quay, and it’ll be there all year.',
      fitted: [tell('The bird goes on the pole. The gull looks at it for a very long time.')],
      cracked: 'The bird’s come off its pole. The gull’s just standing there, holding a wing. Could we have another?',
      looksWrong: { droops: 'The new bird has started to droop. It looks as though it’s heard the chips have finished.' },
    },
  ],
  answers: {
    owl: {
      label: 'An owl, to frighten it',
      about: 'Two big eyes, and no blinking',
      says: [kit('An owl. Brilliant. I’m a bit frightened already, and I know it’s coming.')],
      ends: [
        kit('It’s gone up on the lamp. It’s having a think. That’s nine chips I’ve still got!'),
        kit('I’ve started leaving it one, at the end. On the far wall. The owl can’t see that far.'),
      ],
      after: 'A plastic owl. The gull keeps its distance now, and gets one chip at closing, by arrangement.',
      called: 'the plastic owl',
    },
    gull: {
      label: 'Another gull, for company',
      about: 'Somebody to share a chip with',
      says: [kit('Oh. OH. It’s lonely. It’s been getting takeaway for two.')],
      ends: [
        kit('It put the chip down. In front of the plastic one. It’s just waiting, really politely.'),
        kit('I’m doing them a small portion. It’s basically a date. I’ve given them a napkin.'),
      ],
      after: 'Two gulls, side by side. One of them’s plastic. The other one hasn’t mentioned it.',
      called: 'the two gulls',
    },
  },
}
