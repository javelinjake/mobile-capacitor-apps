import type { BigDayWords } from './types'
import { tell, voice } from '../say'
import { LANDS_ON, obstacleWords, raceWords, rivalWords } from './pancake-race-game'

const sunita = voice('Sunita')
const bex = voice('Bex')
const marta = voice('Marta')

/** February. Six people, six pans and one street. It has never once been about the pancakes, and Marta has never once lost. */
export const pancakeRace: BigDayWords = {
  news: {
    Sunita: [
      'It’s the Pancake Race on Tuesday, love, from eleven. Up the high street, and back along the front.',
      'It’s all in the grip. A thick one hangs on. A thin one’s quick, but it slides. Print the one that’s you.',
      'If you’d sooner walk it, walk it. There’s no shame in walking. There’s a fair bit in running, with a pan.',
    ],
    Wren: [
      'The Pancake Race is on TUESDAY. Eleven o’clock, outside. You run with a pancake and you’re not told off.',
      'You need a grip for your pan. Thick’s for not dropping it. Thin’s for WINNING. Except only Marta wins.',
    ],
    Len: [
      'Pancake Race, Tuesday, eleven. Up the street, back along the front. Two hundred and twelve steps, that is.',
      'You’ll want a grip on that pan. Thick for steady, thin for quick. I’d go home. But if not, I’d go thick.',
    ],
    Marta: [
      'It’s the Pancake Race on Tuesday, at eleven. I only do it for the ten minutes on my own.',
      'Print yourself a grip for the pan. Thick if you like to hang on to things, and thin if you’re in a hurry.',
    ],
    Pat: [
      'You’ll have heard about Tuesday. Pancakes, eleven o’clock, up the street. I’ve heard who’s going to win it.',
      'Some print a thick grip, and some print a thin one. I couldn’t possibly say who’s got what. I could, though.',
    ],
  },
  morning: 'It’s the Pancake Race today, from eleven, right outside on the high street. You can smell it from here.',
  starts: 'Take a pan',
  next: 'The Pancake Race is on, on the high street',
  asks: [
    sunita('There you are, love! Up the street, round the end, and home along the front. Five chalk marks, five flips.'),
    sunita(raceWords.line),
  ],
  brought: [sunita('And that’s your own grip on it. Look at that. You’ve come to a pancake race with equipment.')],
  lent: [bex('You’ve no grip on that, love! Here, have mine. It’s a nice thick one. It’s seen a lot of breakfasts.')],
  things: {
    pans: {
      label: 'Look at the pans',
      before: 'Six pans on a barrel, and six pancakes, keeping flat. One pan says MARTA on it, and a lot of small stars.',
      after: 'Five pans on a barrel. Marta’s taken hers home with her. She needs it for the tea.',
    },
    griddle: {
      label: 'Look at the griddle',
      before: 'Bex’s griddle, with a jug, and lemons, and a heap of pancakes with a tea towel over it. It’s breathing.',
      after: 'The heap’s gone down a lot. There’s one lemon left. It looks as if it knows.',
    },
  },
  ends: {
    second: {
      inShort: 'Second, by a pancake.',
      says: [
        tell('Second, which is as near as anybody’s ever been. Sunita shakes your hand, and then the pan’s.'),
        marta('That was close. I nearly put my bag down.'),
      ],
      after: {
        Sunita: 'Second! I’ve been watching this race for years and years, love, and I’ve never seen Marta look round.',
        Marta: 'I heard you, behind me. I thought, oh, that’s nice. Somebody’s keeping up.',
        Len: 'Second. By a pancake. I had the tape on it. A small pancake, that is.',
      },
      nextDay: {
        Pat: 'Second, I hear. By a pancake. I heard it from the pancake’s side as well, and it’s the same story.',
        Tomasz: 'You were SECOND! I was watching! From behind! From quite a long way behind!',
      },
      lastYear: {
        Sunita: 'You had her by a pancake, last year. She’s been taking the stairs two at a time ever since.',
        Marta: 'You were right behind me last year. I’ve been carrying the big shop home, for practice. As if I’d a choice.',
      },
    },
    third: {
      inShort: 'Third, and that’s a good third.',
      says: [
        tell('Third. There’s a sort of podium. It’s a crate, a smaller crate, and Len’s toolbox. You’re on the toolbox.'),
        sunita('That’s a lovely third, love. You looked as if you knew where you were going the whole time.'),
      ],
      after: {
        Sunita: 'Third’s the one to be. Nobody asks you to make a speech, and you’re first in the queue for the lemon.',
        Len: 'That’s my toolbox, that is, that you were third on. I’ll not dust it.',
        Wren: 'You were THIRD. That’s bronze. I’ve got you one. It’s a two pence. It’s bronze-ish.',
      },
      nextDay: {
        Len: 'There’s a footprint on my toolbox. I’ve drawn round it, and written “third”.',
        Pat: 'Third! It’s all down the street. I started it at one end, and it had got to the other before I did.',
      },
      lastYear: {
        Sunita: 'You came third, last year. There’s only the one place left to go, love. We don’t count Marta’s.',
        Len: 'Third, last year. I’ve got the toolbox out, if it’s wanted.',
      },
    },
    fifth: {
      inShort: 'Fifth, with a pigeon.',
      says: [
        tell('Fifth. The pigeon’s put down as sixth. It asks for nothing, and it’s given a pancake.'),
        sunita('You saw a lot more of the street than the ones at the front did, love. That’s what I always say.'),
      ],
      after: {
        Sunita: 'Fifth’s about where I’d be, love, if I ran. I don’t run. I’ve got a perfectly good griddle.',
        Bex: 'You dropped them so nicely, love. Some people just let go. You always looked where it went.',
        Mags: 'FIFTH! That’s a good solid place! My knees would give their other knee for a fifth!',
      },
      nextDay: {
        Sunita: 'That pigeon’s been at the door since seven, love. I think it’s in training.',
        Dev: 'Did you lose a pancake? One landed on me. I thought I’d ordered it.',
      },
      lastYear: {
        Sunita: 'It was you and that pigeon, last year. It’s put a bit of weight on. I’d say this is your chance.',
        Len: 'Fifth, last year. Good safe place, that is. Nobody’s ever been tripped up by a sixth.',
      },
    },
    last: {
      inShort: 'Last, to the biggest cheer of the day.',
      says: [
        tell('Whoever’s last gets the spoon, and whoever gets the spoon gets the bowl. There’s a lot left in the bowl.'),
        tell('The other five stand and look at you with the bowl. Nobody’s ever wanted so much to have lost.'),
      ],
      after: {
        'Sunita': 'I always do a bit too much batter, love. It wouldn’t be fair, otherwise. Don’t tell the ones that ran.',
        'Marta': 'I’ve won this every single year, and I’ve never had the bowl. Was it good? No. Don’t tell me.',
        'Kit': 'Basically, I could have been last. I’ve been thinking about it. I just got carried away.',
        'Mrs Lall': 'One has seen a great many people come last. One has seldom seen it done so thoroughly. I stood up.',
      },
      nextDay: {
        Wren: 'How do you come last? I mean on PURPOSE. I’m asking properly. I’ve got a whole year to learn it.',
        Sunita: 'I’ve washed the bowl, love. Well. I looked at it, and there wasn’t anything to wash.',
      },
      lastYear: {
        Sunita: 'You had the bowl, last year. There’s talk of three of them trying for it, this time. Watch your back.',
        Marta: 'I might come last this year. I’ve thought about that bowl since. I don’t know if I’d know how.',
      },
    },
  },
  left: [sunita('You go and sit down, love. You’ve done the hard part. The rest’s only the same again, in the other direction.')],
  before: {
    'Sunita': 'I’ve got forty eggs in for Tuesday, love. I’ve told the hens it’s for charity. It isn’t. It’s for pancakes.',
    'Marta': 'I’ve won it every year since I came. I only came for the summer. Nobody’s told me how you stop.',
    'Wren': 'I’ve been practising with a slice of cheese on a tennis racket. Don’t tell Sunita. Or Len. It’s Len’s racket.',
    'Kit': 'I’m basically an athlete. I had chips for breakfast. That’s what they call loading.',
    'Fitz': 'I’ve a new pan for Tuesday. I showed it to the marrow, and she went very quiet. She’s thinking of the oil.',
    'Tomasz': 'Tuesday! I’ve run for a bus every day for nine years! I’ve been in TRAINING! I just didn’t know!',
    'Arthur': 'Attention please. There will be a race on Tuesday. It will leave on time. I can’t say when it’ll arrive.',
    'Bex': 'I do the griddle on Tuesday, love. The secret’s to throw the first one away. I’ve never thrown one away.',
    'Pat': 'Five people have told me that this is the year for beating Marta. I told Marta. She said “aw”.',
    'Mrs Lall': 'I shall have my washing out on Tuesday. I am aware that there is a race. The washing was here first.',
    'Dev': 'It’s at eleven. In the morning. That’s the middle of the night. I’ll come, but I’ll be in a dressing gown.',
    'Mags': 'Tuesday! I do the far corner! I SHOUT at people as they come round it! It’s the best job there is!',
    'Noor': 'It’s a public highway, so there’s a form for Tuesday. It’s one page. It’s a very good page.',
    'Joyce': 'I’m bringing the honey on Tuesday. It says on the jar whose it is. They like to be told that it went well.',
    'Len': 'Tuesday. I hold the tape at the end. They run through it. Then I wind it back in, and check it.',
  },
  during: {
    'Sunita': 'Whenever you’re ready, love. They’re all doing their stretches. I don’t know what Fitz is stretching.',
    'Marta': 'I’m just going to stand here with nobody hanging off me until somebody says go. Take your time.',
    'Wren': 'I’ve licked my pancake, so nobody can swap it. Have you licked yours? You’ve got to lick yours.',
    'Kit': 'I’ve basically got a tactic. You run, and then you stop. I’m still working on the middle.',
    'Fitz': 'I’ve put a bit of a curl on the edge of mine. It’s for the wind. Pat says that it’s burnt. Pat would.',
    'Tomasz': 'I got here so early that I’ve already run it twice! I won one of them!',
    'Arthur': 'Attention please. This is a race announcement. Mind the gap between the pan and the pancake.',
    'Bex': 'I’ve got plenty here, love. If you drop yours, just shout, and hold the pan out, and don’t move.',
    'Pat': 'I’ve hung the flags up. Some people say that they’re low. Some people can read them, though.',
    'Mrs Lall': 'I have the opera glasses. I saw a pancake go past a second floor window in 1987. One lives in hope.',
    'Dev': 'I’m not asleep. I’m just resting this bit. Wake me up if anything comes down near me, with sugar on.',
    'Mags': 'You come round the end, HERE, and I SHOUT! I’ve been saving it up! I’ve got one with your name in it!',
    'Noor': 'You’re allowed to run on a pavement, for this, until noon. I looked it up. I was very pleased for everybody.',
    'Joyce': 'I’ve picked a spot where one’s sure to come down. I’ve got a plate. It’s only a matter of time.',
    'Len': 'Tape’s up. That’s the end, that is. You’d be surprised how many ask.',
  },
  after: {
    'Sunita': 'You sit down, love. There’s one with your name on it. It’s lemon. It’s only a small name.',
    'Marta': 'I’ve got four minutes until I’m needed. I’m having a pancake, sitting down, with both hands. Look at me.',
    'Wren': 'I dropped mine and it’s still good. There’s a rule about it. It’s five seconds, or if nobody’s looking.',
    'Kit': 'I’ve had six. Basically, I didn’t lose. I just did it in a different order.',
    'Fitz': 'It was the sugar that slowed me. It’s a heavy sugar. I’ll be having a word with the marrow about her advice.',
    'Tomasz': 'I went the wrong way round for a bit! I met everybody! It was lovely!',
    'Arthur': 'Attention please. All pancakes have now arrived. Would the owner of the one on the lamp please come forward.',
    'Bex': 'Come here, love, you’ve sugar on your nose. There. No, there’s more. There. How did you get it there?',
    'Pat': 'There’s a pancake in my post box. It’s got a stamp on it. I’ve not asked. It’ll have to go.',
    'Mrs Lall': 'One pillowcase will never be the same again. I find that I do not mind. It smells of lemon.',
    'Dev': 'Is it over? I was awake for the whole of the first bit. You were going really well in the first bit.',
    'Mags': 'I’ve no VOICE left! What? I said, I’ve no VOICE left!',
    'Noor': 'Nobody was hurt, and only one gull was involved. I’ve had to ask for a bigger box on the form.',
    'Joyce': 'Three, I got, on the one plate. I didn’t even have to stand up.',
    'Len': 'Tape’s back in. Bit of batter on the forty. I’ll leave it. That’s history, that is.',
  },
  nextDay: {
    'Marta': 'They had pancakes for tea, and they asked who won. I said I did. They said “at what?”',
    'Kit': 'I can’t look at a pancake. Basically, I’m going to give it until lunch.',
    'Noor': 'There’s still one on the lamp. It isn’t against anything. I’ve looked. I think it might be nice to leave it.',
    'Bex': 'I found one in my pocket this morning, love. I don’t remember putting it there. I had it with my tea.',
    'Mrs Lall': 'I have ironed the pancake off. One could frame it.',
  },
  missed: {
    Sunita: 'You missed the pancakes, love. Marta won. I’ve kept you a lemon.',
    Marta: 'You didn’t miss much. I won. Then I went home, and did the washing up.',
    Wren: 'You missed the RACE. You’d have beaten Kit. Kit stopped to eat it.',
    Len: 'We ran it without you. Two hundred and twelve steps, still. I like to check.',
    Bex: 'We’d a pan there for you, love. It’ll be there next year. It’s got no plans.',
  },
  prints: {
    'grip-thick': { carry: 'the thick grip', about: 'For the Pancake Race, on Tuesday. It hangs on. The first one that ought to fall off won’t.' },
    'grip-thin': { carry: 'the thin grip', about: 'For the Pancake Race, on Tuesday. It’s quick, and it slides. You’ve time to go back for one.' },
  },
  also: {
    ...Object.fromEntries(Object.entries(obstacleWords).map(([id, { ahead, well, dropped }]) => [id, [tell(ahead), tell(well), tell(dropped)]])),
    rivals: Object.values(rivalWords).flat().map(tell),
    race: Object.values(raceWords).map(tell),
    landsOn: LANDS_ON.map(([, says]) => tell(says)),
  },
}
