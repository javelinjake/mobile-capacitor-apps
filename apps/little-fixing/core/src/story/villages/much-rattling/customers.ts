import type { Customer } from '../../types'

/** Who else stops at the table in the lane on a Wednesday, besides whoever is on a day out. */
export const customers: Customer[] = [
  {
    id: 'cyril',
    name: 'Cyril',
    says: 'Would {thing} be any use to a clock, do you think?',
    does: 'He’s holding it up to his ear. The ticket says {price}.',
    yes: 'Then that’s me settled. I’ll find the use on the way up.',
    no: 'I’d better not. She’s very particular, the clock.',
    whose: '{who} has one? I’ll have it, then. I like a thing that’s been introduced.',
  },
  {
    id: 'bea',
    name: 'Bea',
    says: 'If you hit {thing}, what noise does it make?',
    does: 'She has hit it, to save you the trouble. The ticket says {price}.',
    yes: 'Yes! I’m going to hit it all the way home. It isn’t far.',
    no: 'That’s all right. I’ve got a drum, and a gate.',
    whose: 'Does {who} hit theirs? No? I’ll have to show them.',
  },
  {
    id: 'changed-trains',
    name: 'A man who has missed his train',
    says: 'I’ve an hour to fill. I hadn’t thought of filling it with {thing}.',
    does: 'He’s reading the ticket as if there might be more on the back. It says {price}.',
    yes: 'Good. I’ll tell them it’s what I came for.',
    no: 'Another time. I’ll miss it again next week.',
    whose: 'It’s got a {who} in its history? I’ve only got a sandwich in mine. Yes, please.',
  },
]
