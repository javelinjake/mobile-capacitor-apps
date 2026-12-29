import type { QuestWords } from './types'
import { tell, voice } from '../say'

const dev = voice('Dev')

export const missingKnight: QuestWords = {
  name: 'The missing knight',
  asks: [
    dev('Do you play chess? I play by post. I’ve been on the same game since the clocks went back.'),
    dev('I’m a knight short. I’ve been using a boiled sweet. I got peckish, and now I’m losing.'),
  ],
  asksAgain: [dev('I’m still a knight short. I tried a grape. It rolls.')],
  about: 'Dev’s chess set is a knight short, and nobody knows what it looked like.',
  yes: [dev('Brilliant. It’s by the bed. Mind the bishops, they’re light sleepers.')],
  notNow: [dev('That’s fine. It’s not my move till Thursday.')],
  steps: [
    {
      kind: 'look',
      label: 'Look at the chess set',
      next: 'Look at Dev’s chess set, in the flats',
      waiting: 'It’s by the bed. The board’s the one with toast on it.',
      says: [
        tell('An old wooden chess set. One white knight, looking left, as if somebody’s just called its name.'),
        tell('Where the other one goes, there’s a sticky ring, and a note: “I was a horse.”'),
      ],
    },
    {
      kind: 'choose',
      question: 'You could copy the knight that’s left. Or it could be anything. Dev does like the cat.',
      next: 'Tell Dev what the knight should be',
      waiting: 'I’m easy. It was a boiled sweet for a month.',
    },
    {
      kind: 'make',
      part: 'chess-knight',
      thing: 'the empty square',
      carry: 'the knight',
      where: 'on Dev’s chessboard, in the flats',
      broken: 'A chessboard, with one square that’s stickier than the others.',
      waiting: 'Measure the sticky square. Then maybe wash your hands.',
      measured: 'One small square. It never leaves the bedroom, and nobody does anything rough in chess.',
      fitted: [tell('You put it down on its square. The bishops shuffle up.')],
      cracked: 'He’s come off his base. He went bravely. Well, he went under the bed. Another, maybe?',
      looksWrong: { droops: 'The new piece has gone a bit limp. It looks as if it’s regretting its last move.' },
    },
  ],
  answers: {
    copy: {
      label: 'Copy the other knight',
      about: 'A pair, looking left',
      says: [dev('A twin. He’ll be made up. He’s been looking left for his brother all this time.')],
      ends: [
        dev('Oh, look at them. I’ve turned that one round, so they’re looking at each other.'),
        dev('That’s cost me the game. I don’t mind. He’ll be opening the post in Norway now, all pleased.'),
      ],
      after: 'Two knights, nose to nose. Dev’s lost the game twice over, sooner than move one of them.',
      called: 'the chess set',
    },
    cat: {
      label: 'Make it a cat',
      about: 'It moves like a knight, when it moves',
      says: [dev('A cat. Yes. A cat would go two along and one to the side. That’s how they get anywhere.')],
      ends: [
        dev('That’s him. That’s his actual face. I’m going to win this, you know.'),
        dev('He’s just knocked a pawn off. I didn’t touch him. That’s allowed. I’m allowing it.'),
      ],
      after: 'A chess set with a cat in it. It’s taken a rook, a bishop and somebody’s toast.',
      called: 'the chess set',
    },
  },
}
