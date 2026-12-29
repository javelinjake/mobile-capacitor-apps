import type { QuestWords } from './types'
import { tell, voice } from '../say'

const ines = voice('Ines')

export const guestBook: QuestWords = {
  name: 'The guest book',
  asks: [
    ines('People came to see the place I wrote about. So I put a book out for them to sign.'),
    ines('It’s come apart. I turned to page nine on the sea wall, and page nine went without me.'),
  ],
  asksAgain: [ines('Page nine’s still out there, if you feel like a walk. It’ll have seen more than I have by now.')],
  about: 'Ines’s visitors’ book has come apart, and page nine has gone off on its own.',
  yes: [ines('Would you? It went along the harbour wall. It looked as though it had plans.')],
  notNow: [ines('Of course. It’s a page about visiting. It can visit for a bit longer.')],
  steps: [
    {
      kind: 'find',
      label: 'Pick up the page',
      next: 'Find page nine, up on the sea wall',
      waiting: 'It was on the sea wall, near where I sit. A gull was reading it.',
      says: [
        tell('Page nine, under a stone. Somebody’s been past and kept it safe. The stone’s been washed.'),
        tell('It’s full of names. At the top, in different ink: “Ines. Just passing through.”'),
      ],
    },
    {
      kind: 'make',
      part: 'book-rings',
      thing: 'the visitors’ book',
      carry: 'the rings',
      where: 'by Ines’s table, in The Chipped Mug',
      broken: 'A fat book with no back to it. It’s being held together by good manners.',
      waiting: 'It’s on the stand, by my table. It would only come to the café in pieces.',
      measured: 'Three rings, as wide as the book is fat. Everybody who comes in hauls it open to see who else did.',
      fitted: [
        tell('Three rings go through, and turn. Page nine goes back between eight and ten, and lies down flat.'),
        ines('There it is. Everybody who came. And there’s me, at the top. That was a while ago.'),
      ],
      mended: 'The visitors’ book, on three rings. It’s open at page nine.',
      cracked: 'One of the rings has snapped. It was a coach party. They signed for their dogs as well. Another set?',
      looksWrong: {
        'droops': 'The rings are sagging. The pages lean over to one side, as if they’re reading each other.',
        'too-tight': 'The rings squeak when you turn a page. There’s a mallet next to the pen. Nobody’s signed it.',
      },
    },
    {
      kind: 'choose',
      question: 'After every name there’s a box, and everybody’s put VISITOR in it. Hers is empty. She’s holding the pen.',
      next: 'Help Ines with the box on page nine',
      waiting: 'It’s only one box. I’ve been looking at it for an hour. What do I put?',
    },
  ],
  answers: {
    visitor: {
      label: 'Put VISITOR',
      about: 'For as long as you like',
      says: [
        ines('Yes. I like being one. You look at everything twice. I don’t want to stop doing that.'),
        tell('She writes VISITOR, and then the date, and then a dash, and after the dash she leaves it blank.'),
      ],
      ends: [ines('It turns out there isn’t a limit. I asked Arthur. He looked for the form.')],
      after: 'The visitors’ book. By Ines, page nine says VISITOR. Somebody’s added, in pencil: “our favourite”.',
    },
    blank: {
      label: 'Leave it empty',
      about: 'Nobody asks Sunita to sign it',
      says: [
        ines('Leave it. Yes. Sunita hasn’t signed it. Pat hasn’t. You don’t, do you, if you live here?'),
        tell('She looks at the empty box for a bit. Then she puts the lid back on the pen.'),
      ],
      ends: [ines('I unpacked another drawer. That’s all of them. I had to go and buy something to put in it.')],
      after: 'The visitors’ book. By Ines, on page nine, there’s an empty box. She’s the one who refills the pen.',
    },
  },
}
