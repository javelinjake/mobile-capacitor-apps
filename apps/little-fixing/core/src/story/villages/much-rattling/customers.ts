import type { Customer } from '../../types'

/** Who else stops at the table in the lane on a Wednesday, besides whoever is on a day out. There is one of each kind. */
export const customers: Customer[] = [
  {
    id: 'cyril',
    name: 'Cyril',
    kind: 'neighbour',
    says: 'Whose was it, before? I like a thing that’s been introduced.',
    does: 'He’s turned it over, and he’s holding it up to his ear.',
    best: '{who}’s? How do you do, {who}. I’ll have it.',
    other: 'Then that’s me settled. I’ll find out on the way up.',
  },
  {
    id: 'bea',
    name: 'Bea',
    kind: 'unsure',
    says: 'Which way up do you hit {thing}?',
    does: 'She’s got it upside down, and she’s hit it to find out.',
    best: 'Yes! Everybody come and hear this! It does it both ways up!',
    other: 'I’m going to hit it all the way home. It isn’t far.',
  },
  {
    id: 'changed-trains',
    name: 'A man who has missed his train',
    kind: 'bargain',
    says: 'I’ve an hour to fill. How much would {thing} be, to fill it with?',
    does: 'He’s reading the ticket as if there might be more on the back.',
    best: 'Two, then. One for each half of the hour.',
    other: 'Another time. I’ll miss it again next week.',
  },
  {
    id: 'missed-it-as-well',
    name: 'A woman who has missed the same train',
    kind: 'collector',
    says: 'They told me there was {thing} here. What number is it?',
    does: 'She’s had her gloves on since Ixing, to be ready.',
    best: 'Quite right. It was worth missing it for.',
    other: 'Oh. Then I’ll only have missed the train.',
  },
]
