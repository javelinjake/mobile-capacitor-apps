import type { BigDayWords } from './types'
import { tell, voice } from '../say'

const mags = voice('Mags')
const kit = voice('Kit')
const noor = voice('Noor')
const dov = voice('Dov')
const len = voice('Len')
const sunita = voice('Sunita')
const joyce = voice('Joyce')
const fitz = voice('Fitz')

/** June. Eight tables down the middle of a quay that slopes, and one jug of gravy. */
export const longTable: BigDayWords = {
  news: {
    Bex: [
      'It’s the Long Table on Saturday, love. Down on the quay, at six. Everybody brings a table and something hot.',
      'No two tables are the same height, and the quay slopes. Every year the gravy ends up in somebody’s lap.',
      'If a printer’s got nothing on, twelve rings to go under the legs would save a lot of trousers.',
    ],
    Len: [
      'Long Table, Saturday. Six o’clock, on the quay. That’s supper, that is, for whoever’s about.',
      'It wants levelling. Rings, under the legs. Twelve’s the number. If you’ve a printer going spare.',
    ],
    Sunita: [
      'You’ll come on Saturday, love? The Long Table. Six o’clock on the quay. I’m doing the potatoes.',
      'Last year I put a bowl of peas down at one end and never saw it again. The quay slopes, you see.',
      'Twelve rings, for under the table legs. That’s all it wants. If you’re passing a printer.',
    ],
    Mags: [
      'LONG TABLE! SATURDAY! Six o’clock! Right here! Everybody comes! Bring a spoon! Bring two!',
      'Quay slopes! Tables don’t match! Peas go everywhere! Print us twelve rings for the legs and we’re laughing!',
    ],
    Noor: [
      'Supper is permitted on the quay on Saturday, from six. It is the only day it is. I signed it myself.',
      'The tables are to be level. They have never been level. Twelve printed rings would be within the rules.',
    ],
  },
  morning: 'It’s the Long Table tonight. Supper for everybody, down on the quay, at six.',
  starts: 'Level the tables',
  next: 'The Long Table’s on, down on the quay',
  asks: [
    mags('There you are! Eight tables, eight heights, and the quay’s on the slant! Level her up and I’ll pour!'),
    mags('Use the marble! It never lies! It rolled into the sea in 2011, and it was RIGHT!'),
  ],
  brought: [tell('You put your twelve rings down on the end of the table. They look like a very serious necklace.')],
  lent: [dov('Twelve washers. I’ve counted them out. I’ll be counting them back in, but I’ll do it with a smile.')],
  things: {
    table: {
      label: 'Look at the tables',
      before: 'Eight tables, end to end, and no two the same height. There’s a gap in the sea wall just where the peas go.',
      after: 'Eight tables, and everybody at them. Somebody’s saved you the end with the potatoes.',
    },
    pot: {
      label: 'Look at the pot',
      before: 'A pot of gravy the size of a dustbin. It’s very clean, and it was a dustbin.',
      after: 'The pot’s empty. Somebody’s been round it with a crust, and then with another crust.',
    },
  },
  ends: {
    gravy: {
      inShort: 'The gravy got all the way.',
      says: [
        tell('It goes the whole way down. Past the potatoes, past the peas, past everybody, and stops at the last plate.'),
        tell('Nobody says anything at all. Then the whole quay cheers a jug of gravy.'),
        mags('ALL THE WAY! Twenty-six years! It’s never gone all the way! Sit DOWN! EAT!'),
      ],
      after: {
        Mags: ['I’m not crying! It’s the gravy! It’s very good gravy!', 'Level as a millpond! Leveller! I’ve SEEN millponds!'],
        Kit: 'I bet against it. I’ve never been so happy to lose a bag of chips.',
        Noor: 'I put a spirit level on it. I then put the spirit level away, and had some potatoes.',
        Dov: 'You could sell that. A level table. I don’t know how. Give me till pudding.',
        Len: 'That’s level, that is.',
      },
      nextDay: {
        Bex: 'Not one pair of trousers in the wash this morning. I hardly knew what to do with myself.',
        Mags: 'I went down at dawn to look at where it was! Still level! There’s no tables there! Still level!',
        Kit: 'I told my mum about the gravy. She asked if I was eating properly. I said, well, yes.',
        Pat: 'I hear it went all the way. I hear most things. That one I heard from up here.',
      },
      lastYear: {
        Mags: 'All the way, last year! I’ve told everybody! I told a SEAL!',
        Kit: 'Last year it went all the way. So it can’t do it twice. That’s basically maths.',
        Bex: 'Remember the gravy, last year? I still think about it when I’m wiping down.',
      },
    },
    mats: {
      inShort: 'It was close enough, with beer mats.',
      says: [
        mags('Close enough! Shift over! I’ve got a beer mat for every one of these, and I know their names!'),
        tell('She folds them in half, and in half again, and goes down the row on her knees. Nothing rolls anywhere.'),
        mags('There! Been doing it like that since before you were built! Sit down! Pass the peas!'),
      ],
      after: {
        Mags: 'Beer mat! Best tool there is! You can’t put your pint on a spanner!',
        Kit: 'We passed the gravy along by hand, so nobody won the bet. I’m having the chips anyway.',
        Noor: 'A folded beer mat isn’t in the regulations. I’ve written it in. There was a space.',
        Dov: 'Those mats are four for a pound, normally. I’ve let it go. It’s a party.',
        Len: 'Dad levelled a tram with a beer mat, once. Got it to Gannet Point and back.',
      },
      nextDay: {
        Bex: 'I found a beer mat in my shoe this morning. It’s made the hall much more level.',
        Mags: 'I’ve been round picking up the mats! Got nine back! I put down eight! That’s profit!',
        Kit: 'Supper was good. I sat between a man who smelled of rope and a woman who smelled of bees.',
      },
      lastYear: {
        Mags: 'Got my mats ready, same as last year! Not that we’ll NEED them! I’ve brought thirty!',
        Bex: 'It was all beer mats last year, and it was lovely. Nobody ate any less for it.',
      },
    },
    spilt: {
      inShort: 'The gravy went its own way.',
      says: [
        tell('Gravy goes where gravy likes, which is down, and along, and then in a circle round somebody’s chair.'),
        tell('There’s a silence. Then somebody laughs, and then somebody gets the bread out.'),
        mags('BREAD! Everybody get some bread! It’s not spilt! It’s SERVED!'),
      ],
      after: {
        Mags: ['Best end of the table, that! Look at them! Not a drop wasted!', 'I’ve never seen gravy go uphill before! Well, sideways!'],
        Noor: 'Spillages are to be reported to the harbour office. I have reported it. I had seconds of it.',
        Dov: 'It got my cuff. I’m not washing it. I’ll have that on toast on Monday.',
        Joyce: 'It’s made that end very popular. They’ve had to bring more chairs.',
        Len: 'That’s a run-off, that is. You want a gutter.',
      },
      nextDay: {
        Bex: 'I’ve done nine shirts this morning, and every one of them smelled lovely.',
        Mags: 'There’s a gull down there been licking the quay since five! He says thank you!',
        Kit: 'Somebody’s drawn round it in chalk, on the quay. It looks like Wales.',
        Pat: 'Six people have told me about the gravy. In every one it’s got bigger. It’s at the lifebelt now.',
      },
      lastYear: {
        Mags: 'I’ve put bread out at every table this year! We learn! We’re LEARNERS!',
        Kit: 'You can still see where it went, last year, if it’s rained.',
        Bex: 'I’ve got my old skirt on for Saturday. No reason. It’s only that I remember last year.',
      },
    },
    left: {
      inShort: 'You left it to Mags and a beer mat.',
      says: [tell('Mags takes the last of the rings off you, puts them on her fingers, and gets out her beer mats.')],
      after: {
        Mags: 'Off you went! Quite right! I did it with mats! There’s a plate for you under a plate!',
        Kit: 'Bet’s off, Mags says. She did it all with beer mats, and nobody can bet on a beer mat.',
      },
      nextDay: {
        Mags: 'I kept your potatoes warm! Then I kept them warm in ME! There’ll be more next year!',
        Bex: 'I brought you a plate home last night. Then I gave it to a gentleman on the tram.',
      },
      lastYear: {
        Mags: 'You had to dash off, last year! There’s still a table wants doing! I kept it for you!',
      },
    },
  },
  left: [mags('Off somewhere? Go on! I’ve got mats! There’s always a plate, whenever you’re back!')],
  before: {
    'Mags': ['Gravy’s been on since Thursday! You can stand a spoon in it! You can stand on the SPOON!', 'Everybody brings a table! Nobody brings the same table! That’s the FUN!'],
    'Kit': ['I’ve got a bet on the gravy. Every year I say which table it stops at. I’ve never been right.', 'I’m doing chips for eighty. I’ve done the sums. It’s basically all the chips.'],
    'Noor': 'I’ve measured the slope of the quay for Saturday. I’d rather not say. It isn’t the quay’s fault.',
    'Dov': 'I’m lending a table for Saturday. Lending. I’ve had to lie down and say the word to the ceiling.',
    'Joyce': 'I’m bringing honey on Saturday, and one bee, but only because she’s asked.',
    'Fitz': 'I shall attend on Saturday. She won’t. She’s a marrow, and she knows what goes on at suppers.',
    'Len': 'I’ll take the kitchen table down on the tram, Saturday. Pay for its own seat, it will.',
    'Sunita': 'Forty pounds of potatoes, love, and that’s only for Dev and whoever sits near him.',
    'Bex': 'I’ve put a tablecloth by for Saturday. And a spare. And a spare for if somebody’s cold.',
    'Mrs Lall': 'I shall bring my own chair on Saturday. It has met the others.',
  },
  during: {
    'Mags': 'Get those legs level! I’ve got gravy here with nowhere to GO!',
    'Kit': 'I’ve picked my table. I’m not saying it’s going to stop there. I’m only standing there with a spoon.',
    'Noor': ['I’ve brought a spirit level. I shan’t get it out until you’ve finished. It would only be rude.', 'You may lean on the table. Everybody does. It’s part of the trouble.'],
    'Dov': 'That one’s mine, with the good legs. It’s not for sale. Unless you like it.',
    'Joyce': 'There’s no hurry. Potatoes hold their heat better than most people.',
    'Fitz': 'I put my fork down, and it left. I should like it noted that I was not told about the slope.',
    'Len': 'That’s a slant, that is. That’s not the tables. That’s the quay. It’s always been the quay.',
    'Sunita': 'Hold that dish for me, love. No, higher that end. There. That’s how I’ve stood for ten minutes.',
    'Bex': 'I’ve got one hand on the bread and one foot on the peas. You take your time.',
    'Mrs Lall': 'I am holding on to my glass. It is not anxiety. It is experience.',
  },
  after: {
    'Kit': 'Best night of the year, this. I’m still leaving. I’m just not leaving before pudding.',
    'Joyce': ['Look at that light. It’s nine o’clock, and the bees are only just thinking about it.', 'Somebody at the far end’s singing. I don’t think they know the song. I don’t think it’s a song.'],
    'Fitz': 'I ate a courgette. I looked it in the eye first. We came to an understanding.',
    'Len': 'I’ve sat next to somebody. Didn’t mean to. Had a nice time.',
    'Sunita': ['Sit down, love, you’ve not had anything. I know. I’ve been counting.', 'Not one potato left. I could weep. I shan’t. I’ll do more next year.'],
    'Bex': 'Everybody in one place, and all of them eating. I could stand here till it got dark. Whenever that is.',
    'Mrs Lall': 'I have had three helpings. If anybody asks, it was the young man on my left.',
    'Noor': 'I’ve asked for the sunset to be held for ten minutes. I think they’re doing it.',
    'Dov': 'I put my hand in my pocket to pay, and she wouldn’t have it. I’ve kept it there. It’s warm.',
  },
  nextDay: {
    'Sunita': 'They’ve all been in for a glass of water and a sit down, love. That’s how you know it was good.',
    'Len': 'Took the table home on the first tram. It got a seat. I stood.',
    'Dev': 'I slept through supper, and somebody left a bowl of it outside my door. It was still warm.',
    'Noor': 'The quay has been swept. I found four spoons, a sock, and somebody’s bee. All are at the office.',
    'Mrs Lall': 'I believe I sang. If you heard it, I should be grateful if you had not.',
  },
  missed: {
    Mags: 'You missed the Long Table! Doesn’t matter! It’s a year long, that table, if you wait at the end of it!',
    Bex: 'That was the Long Table, love, and you weren’t at it. I’ve kept you a potato. It’s in the blue bowl.',
    Kit: 'The gravy stopped at table two. I’d said table six. I’m getting closer, if you do it backwards.',
    Sunita: 'We missed you at the Long Table, love. Not in a sad way. In a there’s-plenty-left way.',
    Noor: 'You weren’t at supper. It isn’t compulsory. I checked, because I’d have liked it to be.',
  },
  prints: {
    'table-rings': { carry: 'the table rings', about: 'Twelve rings, a finger thick, to go under the legs at the Long Table on Saturday.' },
  },
  // At your elbow while you are at it, for what is so just now: one for this year, and one for the next.
  also: {
    gull: [noor('The gull sits where the gravy’s going. He isn’t allowed.'), joyce('He sits on whoever’s next for gravy. Clever bird.')],
    kit: [kit('He’s on my head. That’s my table. Nobody move.'), kit('He’s picked me. I’ve never been picked for anything.')],
    high: [len('That one’s too high now. It’s got above itself.'), fitz('That one’s proud. I know proud. I grow marrows.')],
    allOut: [dov('That’s twelve out. One’s on the wrong leg. No refunds.'), noor('That is all twelve out. One of them is out of order.')],
    nearly: [sunita('Only the one now, love. Don’t look at it too hard.'), joyce('Just the one left. It’s gone quiet. I like it quiet.')],
    level: [mags('Is that LEVEL? Nobody BREATHE! Where’s my jug?'), mags('That’s FLAT! That’s flatter than my singing! JUG!')],
  },
  answers: {
    kit: [
      kit('It stopped at MY table. I said that table. I actually said it. Did somebody write it down?'),
      noor('I wrote it down.'),
    ],
    nobody: [kit('That’s me out one bag of chips. Worth it. Basically worth it.')],
  },
}
