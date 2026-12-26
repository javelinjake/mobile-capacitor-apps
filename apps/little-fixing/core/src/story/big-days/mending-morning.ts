import type { Line } from '../types'
import type { BigDayWords } from './types'
import { BREAKS } from '../../games/breaks'
import { THINGS } from '../../games/mending-morning'
import { tell, voice } from '../say'
import { mendingRemarks } from './mending-morning-remarks'
import { mendingThings } from './mending-morning-things'

const sunita = voice('Sunita')
const len = voice('Len')
const lall = voice('Mrs Lall')

/** May. Two tables on the pavement outside the café, and everybody with something broken in a bag. */
export const mendingMorning: BigDayWords = {
  news: {
    Sunita: [
      'It’s Mending Morning on Saturday, love. Nine o’clock, on the pavement. I put the tables out, and I do the tea.',
      'Everybody brings something broken, in a bag. You look at how it went, and say what to make the next one of.',
      'Len lends his magnifying glass, but the handle’s off. If a printer’s doing nothing, love, it wants a new one.',
    ],
    Bex: [
      'It’s Mending Morning on Saturday, love, outside the café. From nine. Bring a coat. It can be a broken one.',
      'You look at what’s broken, and say how, and what to make the next one of. You’d be good. You look at things.',
      'There’s a magnifying glass, but it’s got no handle. It’s only a small print, if a printer’s free.',
    ],
    Len: [
      'Mending Morning, Saturday. Nine till twelve, by the café. You look at a break. It tells you what did it.',
      'I’ve a good glass for looking with. No handle on it. If you’re passing a printer.',
    ],
    Pat: [
      'Saturday’s Mending Morning. Nine o’clock, by the café. Everybody brings something in a bag, and won’t say.',
      'I know what they all are. I’ve seen the bags. Len’s glass wants a handle, if you’ve a printer going spare.',
    ],
  },
  morning: 'It’s Mending Morning. There are tables out on the pavement by the café, from nine till twelve.',
  starts: 'See what’s in the bags',
  next: 'Mending Morning’s on, by the café',
  asks: [
    sunita('There you are, love! Eight of us, eight bags. Have a look at how each one broke, and tell us what did it.'),
    sunita('Then say what the next one’s to be made of. There’s no rush. I’ve got a very big urn.'),
  ],
  brought: [len('That’s my glass, with your handle on. Fits. I had it on a wooden spoon. We’ll say no more about the spoon.')],
  lent: [lall('One may borrow these. They are for the opera. They have only ever been used for the neighbours.')],
  things: {
    table: {
      label: 'Look at the table',
      before: 'A cloth, a tin of odd screws, and a card in Sunita’s writing: “Broken things this end. Cake that end.”',
      after: 'There’s one screw left over. There always is. Len’s put it in the tin with the others.',
    },
    tea: {
      label: 'Look at the tea',
      before: 'An urn, eleven mugs, and a cake that’s been guarded. There’s a small piece gone, about the size of Wren.',
      after: 'You have a mug of tea and the corner of the cake. It’s the best corner. Sunita kept it back.',
    },
  },
  ends: {
    all: {
      inShort: 'You read all eight.',
      says: [
        tell('That’s eight bags empty, and eight out of eight. Somebody starts to clap. It’s Dev, who may be asleep.'),
        len('Eight. I got seven once. I’ve told people it was eight.'),
      ],
      after: {
        'Len': 'Eight. You don’t look at the thing, you look at the break. Took me thirty years. Took you a morning.',
        'Sunita': 'All eight, love. I’m putting you in the window. Not you. Your name. Well, you can sit there too.',
        'Mrs Lall': 'You did not guess once. I was watching, through the opera glasses. One missed them.',
      },
      nextDay: {
        Bex: 'Eight things mended, and I had nobody to feel sorry for all evening. I fed them anyway.',
        Pat: 'Three people told me about your eight before I’d got my bag on. I acted surprised for all of them.',
        Wren: 'You got them all right. Is there a harder one? Can I break something harder?',
      },
      lastYear: {
        Len: 'Eight out of eight, last year. No pressure. I’ve told everybody.',
        Sunita: 'We’ve all been trying to break things more cleverly this year, love. After last time.',
      },
    },
    most: {
      inShort: 'You read nearly all of them.',
      says: [
        sunita('That’s all of them, love, and hardly any tape! Sit down. I’ve kept you the corner of the cake.'),
        len('Six is a good morning. I’d have said six if it was five.'),
      ],
      after: {
        Len: 'Nearly the lot. The ones you miss are the ones you remember. I’ve a drawer of those.',
        Sunita: 'Look at them all, love, going home with it out of the bag. That’s how you can tell.',
      },
      nextDay: {
        Bex: 'It went ever so well, love. People keep showing me their things. I’ve had to put my glasses on for some of it.',
        Pat: 'I delivered to all eight today, and every one of them had it out on the table, being looked at.',
      },
      lastYear: {
        Sunita: 'You had nearly the lot, last year. I’ve got a feeling, love. I get them in my elbow.',
        Len: 'You only missed one or two last year. I won’t say which. It was the one with the tape on.',
      },
    },
    half: {
      inShort: 'You and Len did half each.',
      says: [
        tell('It comes out about even: half with new parts on, and half with Len’s tape on. Everybody goes to look at both.'),
        len('Half each. That’s a firm, that is. That’s how a firm starts.'),
      ],
      after: {
        'Len': 'Half yours, half mine. Yours’ll last. Mine’ll peel. They come back, though, with mine. It’s company.',
        'Sunita': 'That’s a proper morning’s work, love, between the two of you. I’ve sent for more cake.',
        'Mrs Lall': 'One got the hang of it about half way along. One could see it happen. It was in the eyebrows.',
      },
      nextDay: {
        Bex: 'There’s a lot of tape about this morning, love. It’s cheerful. It looks like it’s somebody’s birthday.',
        Dev: 'I dreamed about broken things all day. They were all fine. It was a good dream.',
      },
      lastYear: {
        Len: 'We did half each last year. I’ve a new roll in, in case. I’d as soon take it home again.',
        Sunita: 'You’d got your eye in by the end, last year, love. It’ll still be in there.',
      },
    },
    some: {
      inShort: 'It was mostly tape.',
      says: [
        tell('By the end Len has got through a whole roll. From the back, everybody looks as if they’ve been posted.'),
        len('Look at the edges. That’s all it is. Round’s worn, rough’s snapped. You’ll get your eye in.'),
      ],
      after: {
        Len: 'I’d a full roll at nine. That’s a compliment to the breaks, that is. Tricky lot this year.',
        Sunita: 'Nobody minds, love. Look at them. They came for the cake. They’d have broken something specially.',
        Marta: 'I had a sit down and a hot drink, both at once. I’d have broken two things if I’d known.',
      },
      nextDay: {
        Bex: 'I’ve had tape on my elbow since yesterday, love, and nobody said. I’ve been to the shops.',
        Pat: 'Everybody’s things went by me this morning, all taped up. I nearly put stamps on them.',
      },
      lastYear: {
        Len: 'I’ve bought two rolls, after last year. Prove me wrong. I’d like that. I’d keep the tape.',
        Wren: 'Last year it was nearly all tape and that was the BEST one. Can we do that again?',
      },
    },
    few: {
      inShort: 'Len did it all with tape.',
      says: [
        tell('Len does the lot with tape. By twelve he’s taped seven things, two bags, and his own sleeve to the table.'),
        sunita('Well, I’ve never laughed so much, love. Sit down before he tapes you. Have some cake.'),
      ],
      after: {
        'Len': 'Best Mending Morning in years. I don’t often get a run at it.',
        'Sunita': 'I’ve had him unstuck from my tablecloth, love. It’s taken the pattern off one end. I like it.',
        'Mrs Lall': 'I have been taped to a chair for ten minutes. I did not like to interrupt.',
        'Wren': 'Can we do it all with tape every time? Why does anybody do it any other way?',
      },
      nextDay: {
        Bex: 'Len was in for his breakfast, love. He’s still got a fork stuck to him. He’s ever so happy.',
        Pat: 'I heard about the tape. I was there, and I still heard about it nine times.',
      },
      lastYear: {
        Sunita: 'I’ve hidden half the tape this year, love. Only half. I wouldn’t want him to be sad.',
        Len: 'I did the lot last year. Lovely, it was. But it’s your turn. Go on.',
      },
    },
  },
  left: [sunita('You get off, love. Len’ll do the rest. He’s been stood there holding that tape all morning, hoping.')],
  before: {
    'Sunita': ['I’ve asked everybody to bring one broken thing, love. One. Wren’s got eleven. We’ve had a word.', 'I’ve borrowed the good tablecloth for Saturday, love. From myself. I’ve told me to be careful with it.'],
    'Bex': 'I’ve got something for Saturday. It’s in a bag. It’s a surprise, love. It was a surprise to me when it went.',
    'Len': 'Look at the edges, Saturday. Round, rough, runny, or not there. That’s all there is. Four.',
    'Pat': 'I’m carrying my thing for Saturday about with me, so I don’t forget it. I’ve nearly delivered it twice.',
    'Wren': 'I’m only allowed to bring one. So which is the most broken? How do you measure broken?',
    'Marta': 'I’ve got it down as “Saturday, nine: sit down”. That’s how I think of it. I’ll bring a thing as well.',
    'Dev': 'It’s at nine in the morning, on Saturday. That’s my midnight. I’ll be there. I may not be there there.',
    'Mrs Lall': 'I shall attend on Saturday. I have an article in a bag. One does not discuss it in the street.',
  },
  during: {
    'Sunita': 'Whenever you’re ready, love. They’re all standing there with their bags. It’s like the doctor’s, with cake.',
    'Bex': 'I’ve got my bag. I shan’t peep in anybody else’s, love. Only Pat’s. And I’ve finished doing that.',
    'Len': 'Edges first. Then turn it over. There’s always a bit on the back that somebody forgot to tell you.',
    'Pat': 'I’ve been told I’m third. Or fifth. We keep swapping, to be polite, and now nobody knows.',
    'Wren': 'Is it my turn? Is it my turn now? What about now? I’ve only asked eight times.',
    'Marta': 'Don’t hurry on my account. I’m standing still, in the sun, and nobody’s holding on to me.',
    'Dev': 'I’m awake. I’m resting my eyes for when it’s my turn.',
    'Mrs Lall': 'I am not in the queue. I am standing in a place, and there are people on both sides of me.',
  },
  after: {
    'Sunita': 'I’ve sold nothing all morning, love, and it’s been the best morning of the month.',
    'Bex': 'Everybody stops to talk, once a thing’s mended. When it’s broken they walk a bit faster.',
    'Len': 'That’s that lot. There’ll be more. There’s always more. It’s the best thing about it.',
    'Pat': 'I’ve got a parcel for the harbour, and I’ve been standing here since ten. It’s a cushion. It won’t mind.',
    'Wren': 'I’ve already thought what I’m bringing next year. It isn’t broken yet.',
    'Marta': 'I had cake with a fork. On a plate. At a table. I’m going to be telling people about it.',
    'Dev': 'I’ve stayed up till dinner time. I feel like a different person. I feel like two of them.',
    'Mrs Lall': 'I have had the cake. I have also had Pat’s cake. Pat was talking, and the cake was not.',
  },
  nextDay: {
    Sunita: 'I’ve found four odd gloves and a spanner under the tables, love. They’re in lost property. It’s a teapot.',
    Len: 'Quiet, after a do. I’ve been round picking up screws. Got five. There were only four things with screws in.',
    Marta: 'I looked at a broken cup this morning and I thought, snapped. I felt like a doctor.',
    Wren: 'I’ve looked at everything in our house. Most of it’s worn. I told Mum she was too.',
  },
  missed: {
    'Sunita': 'We had Mending Morning without you, love. It isn’t the same. It was still good. It’ll come round again.',
    'Bex': 'I kept you a slice from Saturday. It’s in the tin with the picture of a different cake on.',
    'Len': 'Mending Morning. Did the lot with tape. Nobody stopped me. You ought to have stopped me.',
    'Wren': 'You weren’t there and Len mended everything with tape and it was BRILLIANT. Are you coming next year?',
    'Mrs Lall': 'One looked for you on Saturday. One had one’s opera glasses with one.',
  },
  prints: {
    'glass-handle': { carry: 'the magnifying glass handle', about: 'A handle for Len’s magnifying glass, for looking at breaks on Mending Morning. That’s Saturday.' },
  },
  // What is said over the table, and the four things there are to say about a break, so that they are looked over with the rest.
  also: {
    ...Object.fromEntries(THINGS.map(({ id, who }): [string, Line[]] => {
      const { brings, sign, clue, right, taped } = mendingThings[id]
      return [id, [tell(sign), ...[brings, clue, right, taped].map(words => ({ who, words }))]]
    })),
    breaks: BREAKS.map(kind => tell(kind.tell)),
    remarks: mendingRemarks.flatMap(({ right, taped }) => [...right, ...taped]),
  },
}
