import type { BigDayWords } from './types'
import { tell, voice } from '../say'
import { stallLines } from './fete-stalls'

const lall = voice('Mrs Lall')

/** July. Three stalls along the prom, a rosette at each, and Mrs Lall has opened it. */
export const fete: BigDayWords = {
  news: {
    'Wren': [
      'It’s the FETE on Saturday! One o’clock! Along the front! I’m doing the hoopla and I’m in CHARGE of it!',
      'There’s Len’s cushion as well, and a bear. If you win you get a rosette. I’m making them. It’s mostly glue.',
      'We need three rings to throw. Could you print them? Mum’s are a jam jar lid, a bracelet and a doughnut.',
    ],
    'Pat': [
      'You’ll have had the notice about the Fete. No? I was meaning to bring it. Saturday, one o’clock, on the front.',
      'It’s three stalls. Guess the length, hoopla, and Mrs Lall has a bear that wants naming.',
      'They’re short of three rings for the hoopla. If you’ve a printer standing about.',
    ],
    'Bex': [
      'It’s the Fete on Saturday, love, from one till five. Three stalls and a cake table. I’m the cake table.',
      'Somebody ought to print three rings for the hoopla. Last year it was my bangles, and I’ve still only got two.',
    ],
    'Len': [
      'Fete, Saturday. One o’clock. I’ve a thing on a cushion, and you say how long it is. No callipers.',
      'Wren’s after three rings for the hoopla. Size of a saucer. You’d do it between trams.',
    ],
    'Mrs Lall': [
      'The Fete is on Saturday at one. I open it. I have a pair of scissors that does nothing else all year.',
      'There are three stalls. For the hoopla, somebody might print three rings. I say somebody. I am looking at you.',
    ],
  },
  morning: 'It’s the Fete today, along the front, from one o’clock. Somebody’s already practising with a megaphone.',
  starts: 'Have a go',
  next: 'The Fete’s on, along the front',
  asks: [
    lall('You find us open. I cut the ribbon at one. Then I cut it again, for those at the back.'),
    lall('Len has a cushion, Wren has the hoopla, and I have a bear. One has a go at each. There are rosettes.'),
  ],
  brought: [tell('You hand over your three rings. Wren puts all of them on, like bangles, and has to be asked for them back.')],
  lent: [lall('You have no rings for the hoopla? Then you will throw my bangles. They have been thrown before.')],
  things: {
    length: {
      label: 'Look at the cushion',
      before: 'A velvet cushion with something long on it, and a sign: “HOW LONG?” Len’s crossed out “DON’T KNOW”.',
      after: 'Only the cushion now. There’s a dent in it. You could tell anybody how long the dent is.',
    },
    hoopla: {
      label: 'Look at the hoopla',
      before: 'Five pegs, five prizes, and a line on the ground in chalk. There’s a second line, for if you’re Dev.',
      after: 'Wren’s packing up the pegs, by throwing rings at them until they fall over.',
    },
    bear: {
      label: 'Look at the bear',
      before: 'A very large bear, on a very small chair. It has the look of somebody waiting to be introduced.',
      after: 'The bear’s got a label round its neck now. It’s sitting up straighter.',
    },
    cakes: {
      label: 'Look at the cakes',
      before: 'Bex’s cake table. There’s a sign that says “Take one, love”. It’s in the voice as well.',
      after: 'Crumbs, and one rock cake. Nobody’s sure that it’s cake.',
    },
  },
  ends: {
    three: {
      inShort: 'You came home with all three rosettes.',
      says: [
        lall('Three rosettes. That has only been done once before. I was the judge that year, and I also won.'),
        tell('She pins them on you in a row, dead straight. You look like a very good horse.'),
      ],
      after: {
        'Mrs Lall': ['Do stand up straight. You are wearing the entire Fete.', 'I shall be telling people I knew you when you had no rosettes at all. It was lunchtime.'],
        'Wren': 'You got ALL of them! I’ve only got glue left! I’m out of rosettes till NEXT YEAR!',
        'Len': 'Three. That’s a full set, that is. You want to keep them out of the sun.',
        'Kit': 'I bet Olwen you’d get two. So that’s a bag of chips. You’re basically costing me money.',
        'Olwen': 'Three from three! Roll up, I said, and somebody finally rolled! Come and work for me. I’ll pay you in ducks.',
      },
      nextDay: {
        'Mrs Lall': 'I have seen people this morning who are talking about the rosettes. I may have begun it.',
        'Wren': 'I’ve still got glue on my elbow from your rosettes. I’m KEEPING it.',
        'Bex': 'I’d wear all three to breakfast, love. I’d wear them till they dropped off.',
      },
      lastYear: {
        'Mrs Lall': 'One recalls that you took everything last year. One has made the pins longer.',
        'Wren': 'You got all three last year! I’ve moved the pegs! I’m not saying where! They’re further apart!',
        'Len': 'You had the lot, last year. I’ve been through the drawer for something harder.',
      },
    },
    two: {
      inShort: 'You came home with two rosettes.',
      says: [
        lall('Two rosettes. Two is exactly right. Three would only be somebody showing off, and I ought to know.'),
        tell('She pins one on each side, so that you don’t go round in circles.'),
      ],
      after: {
        'Mrs Lall': 'You are very well balanced. I refer to the rosettes. It may also be true in general.',
        'Wren': 'Two’s LOADS! I made them out of a curtain. Don’t tell Mum. She thinks it’s still on the rail.',
        'Len': 'Two out of three. That’s better than the buses, that is.',
        'Kit': 'I said you’d get two. I actually said it. I’m having my chips off Olwen, and I’m having them slowly.',
      },
      nextDay: {
        'Mrs Lall': 'Two rosettes, and you said please at every stall. One notices the please.',
        'Marta': 'I’ve found out where my curtain went. You’re wearing it. It suits you.',
      },
      lastYear: {
        'Mrs Lall': 'You left one rosette behind last year. It has been kept in a drawer. It has not been sulking.',
        'Wren': 'You got two last year, so you only need one more, and then you’ve got THREE!',
      },
    },
    one: {
      inShort: 'You came home with a rosette.',
      says: [
        lall('One rosette. One is what people actually wear. Three is a hat.'),
        tell('She pins it on you, steps back, and looks at it for longer than anybody has ever looked at your coat.'),
      ],
      after: {
        'Mrs Lall': 'It suits you. I would not say so of everybody. I said nothing at all to Dov.',
        'Wren': 'You’ve got a rosette! Turn round! No, the other way! Everybody has to see it!',
        'Len': 'One’s plenty. I got one in 1974. It’s still going.',
      },
      nextDay: {
        'Mrs Lall': 'You were wearing it on the way home. I happened to be at the window. I happen to be there a good deal.',
        'Pat': 'I hear you got a rosette. I hear it’s blue. I hear it’s made of curtain.',
      },
      lastYear: {
        'Mrs Lall': 'I trust you still have last year’s rosette. It will be glad of the company.',
        'Bex': 'You got a lovely rosette last year, love. I’ve ironed a place for another one.',
      },
    },
    none: {
      inShort: 'You came home with the coconut.',
      says: [
        tell('No rosettes. Mrs Lall looks in the box, and under the box, and then behind the bear.'),
        lall('There is a prize for not winning anything. It is a coconut. Nobody has ever got into it. Do try.'),
        tell('It’s been won eleven times. There’s a list on it, in pencil. You’re between Dev and a Mr Dev.'),
      ],
      after: {
        'Mrs Lall': 'You carried off that coconut with great style. Most people hide it under a coat.',
        'Wren': 'You got the COCONUT! That’s the best one! I’ve been trying to lose properly for YEARS!',
        'Len': 'I had a go at that coconut in ’98. Vice. Drill. It’s not a coconut, that. It’s a decision.',
        'Dev': 'That was my coconut. Twice. It’s good company. It doesn’t ring, for one thing.',
        'Kit': 'Nobody bet on the coconut. So nobody’s lost anything. You’ve basically saved the village money.',
      },
      nextDay: {
        'Mrs Lall': 'I take it that the coconut spent a comfortable night. It prefers a shelf.',
        'Len': 'How’s the coconut? Still shut? That’s it, then. That’s its whole act.',
        'Bex': 'I heard a bang last night, love, and I thought, that’ll be the coconut. Did it win?',
      },
      lastYear: {
        'Mrs Lall': 'The coconut has been returned, polished, and put back. It speaks well of you.',
        'Dev': 'You had the coconut last year. We ought to have a tie, us coconut people. Or a badge.',
      },
    },
  },
  left: [lall('Off so soon? The Fete will manage. It has a bear.')],
  before: {
    'Mrs Lall': ['I shall be opening the Fete on Saturday. I have been practising on doors.', 'The bear arrives on Friday. It has its own chair. It is to be spoken to politely.'],
    'Len': 'I’m picking what goes on the cushion. You want a thing with a bit of length to it. Not too much.',
    'Wren': ['I’ve made a hundred rosettes! I’ve made four rosettes. But it FELT like a hundred.', 'I’ve got five pegs and I’m allowed to pick what goes on them and Mum said NOT the kettle.'],
    'Marta': 'Wren’s doing the hoopla on Saturday. I’m the wall behind the hoopla. I’ve been told not to move.',
    'Bex': 'I’ve made nine cakes for Saturday, love, and I’ve only sat on the one. It’s a tray bake now.',
    'Pat': 'I’ve entered the Fete by post. All of it. I live forty yards away. It’s the principle.',
    'Sunita': 'I’ll be at the Fete, love, on the outside of a cake for once, instead of underneath it.',
    'Dev': 'It’s one in the afternoon, the Fete. That’s breakfast. I can do breakfast.',
    'Kit': 'I’m going up for the Fete on Saturday. As a customer. I’ve never been one. I’ve been practising in the queue.',
    'Dov': 'I offered to sell tickets for the Fete. She said it was free. I had to ask her to say it again.',
    'Olwen': 'An amateur hoopla on the high street! I shall attend in a hat. I shall say nothing. I may say one thing.',
    'Fitz': 'I shall be naming a bear on Saturday. I named a marrow, and look how that turned out. Magnificently.',
  },
  during: {
    'Mrs Lall': 'Do not let me hurry you. I am only the person who is waiting.',
    'Len': ['It’s on the cushion. Have a look. Have a good look. Then have a guess, and don’t look at Pat’s.', 'You can’t touch it. It’s not that it’s precious. It’s that Dev touched it, and it took ages to find.'],
    'Wren': 'You have to stand BEHIND the line! Everybody has to! Even if they’re ninety! I had to tell a man!',
    'Marta': ['I’ve had four goes and won my own teapot.', 'I’m a wall, today. It’s lovely. Nobody ever asks a wall where their other shoe is.'],
    'Bex': 'Take a cake, love. Take two. The second one’s so the first one isn’t lonely.',
    'Pat': 'I’ve put my guess in. I’m saying nothing. It’s a good one. It’s got a decimal in it.',
    'Sunita': 'I’ve been told to stand here and be served, love. I’ve wiped the table twice. I couldn’t help it.',
    'Dev': 'I’ve been looking at that bear for ten minutes. I think one of us is asleep.',
    'Kit': 'I’ve got a system for the hoopla. It’s basically throwing it harder. The system’s got a few holes in.',
    'Dov': 'I said it was three quid. He said no, how LONG is it. I said, for three quid, how long do you want it?',
    'Olwen': 'The rings actually fit over the pegs! I’ve been in hoopla thirty years, and I’ve never SEEN such a thing.',
    'Fitz': 'I gave it a name. It was the second name anybody had put down. I am told that is no reflection on it.',
  },
  after: {
    'Mrs Lall': 'I close the Fete at five. There is no ribbon for closing. One simply stands very still, and they go.',
    'Len': 'Everybody’s been. Nobody’s fallen off anything. That’s a good Fete, that is.',
    'Wren': 'I’ve been in charge for a whole DAY. I’m so tired. Can I be in charge tomorrow?',
    'Marta': ['I stood in the sun and held a teapot. If somebody asks what I did today, that’s what I did.', 'Wren’s asleep standing up. I’m going to leave it a minute. It’s so quiet.'],
    'Bex': 'All gone but the rock cake. It’s the same rock cake as last year, love. I bring it for luck.',
    'Pat': 'I’ve been right round it twice, and I’ve not delivered a thing. I feel quite light.',
    'Sunita': 'Four cakes, love. Four. And somebody else is washing the plates. I hardly know who I am.',
    'Dev': 'I’m going to stay up and see what the evening’s like. I’ve heard it’s the bit after this.',
    'Kit': 'It’s all right, this street. I’d miss it. I’m not saying I’m not leaving. I’m saying I’d wave.',
    'Dov': 'I put a pound in the box. Nobody asked me to. I’ve been watching the box ever since.',
    'Olwen': 'Everybody won something and nobody was shouted at. It’ll never make money. I had a wonderful time.',
    'Fitz': 'The bear and I had a long talk. It has no opinions on marrows. It listens beautifully.',
  },
  nextDay: {
    'Mrs Lall': 'The bear has gone back to its other chair. The flat is rather quiet. I gave it the window seat.',
    'Len': 'Took the flags down. Put them away in the box marked “flags”. That’s how you do that.',
    'Wren': 'Is it the Fete again today? How many sleeps is it? HOW many?',
    'Marta': 'I found a hoopla ring in the bath this morning, round the tap. So that’s still going on.',
    'Sunita': 'I went to put my apron on this morning, love, and I almost asked somebody for a scone.',
  },
  missed: {
    'Mrs Lall': 'You were not at the Fete. I opened it regardless. It will be opened again next year, and so will the door.',
    'Wren': 'You missed the hoopla! I did all your goes for you! I got NONE! You owe me none!',
    'Bex': 'We had the Fete without you, love. I put a cake by. It’s only a rock cake, but it keeps.',
    'Len': 'Missed a good Fete. Never mind. It’ll be the same length next year.',
    'Pat': 'You weren’t at the Fete. I’m saying nothing. There was a bear. It asked.',
  },
  prints: {
    'hoopla-rings': { carry: 'the hoopla rings', about: 'Three rings the size of a saucer, for Wren’s hoopla at the Fete on Saturday. They’ll be dropped.' },
  },
  also: stallLines,
}
