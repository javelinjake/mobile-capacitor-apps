import type { DuckId } from '../games/ducks'
import type { PrizeKind } from '../games/numbers'
import type { GameId, Won } from '../rules/types'
import type { Idle } from './people'
import type { When } from './when'
import { canPlay, todaysGo } from '../games/goes'
import { whatShows } from '../rules/neat'
import { all, daysAfter, not } from './when'

/** Everything said about the two games on the pier: by the people who run them, by the page, and by a bath full of ducks. */

/** Each of the ducks. You hear it when you win them, and again when you look at your bath. */
export const duckLines: Record<DuckId, string> = {
  'duck-margaret': 'Margaret. She’s plain yellow, and she’s never wanted to be anything else. People find it restful.',
  'duck-admiral': 'The Admiral. He’s never been to sea. He talks about the bath as if it were the same thing.',
  'duck-snorkel': 'Philip. He floats, so he’s never once needed the snorkel. He likes to be asked about it.',
  'duck-scarf': 'Winnie. She knitted the scarf herself. Nobody asked how at the time, and now it’s too late to.',
  'duck-swan': 'Beryl. She says she’s a duck. Everybody has seen the neck, and nobody has said a word.',
  'duck-glasses': 'Steve. He wears them indoors. He can’t see a thing, and he’s having a lovely time.',
  'duck-pigeon': 'Keith. He’s a pigeon. He had a ring on, and a number underneath, so he counts.',
  'duck-crown': 'Your Majesty. The crown came out of a cracker. The manner, she was born with.',
  'duck-little': 'Also Margaret. She’s very small. She’s been told about the plug, and she keeps well back.',
}

/** What a thing is called when the claw is over it, or a number wins it. */
export const prizeCalled: Record<PrizeKind, string> = {
  duck: 'a duck to keep',
  egg: 'a dragon egg',
  finish: 'a small spool',
  card: 'a card for the notice board',
}

/** Where each prize has gone. */
export const prizeGoes: Record<PrizeKind, string> = {
  duck: 'On the edge of your bath, from tonight.',
  egg: 'A dragon egg, for your stall. It’s in the box.',
  finish: 'It’s on the rack with your filament.',
  card: 'It’s pinned to the notice board, by the post office.',
}

/** Whoever runs it, if they are there to see. A miss gets a kind word. */
export const theySay: Record<GameId, Record<Won, string>> = {
  'hook-a-duck': {
    duck: 'A winner! I’ve shouted that all my life, and today I get to mean it!',
    egg: 'An egg! Under a duck! It’s a dragon’s, but we won’t go into that!',
    finish: 'A whole spool! Well, a bit of a spool! It’s only a small duck!',
    card: 'That’s a job for somebody clever, that is! I’ll pin it up! It’s you!',
    nothing: 'Nobody loses here! You’ve only not won yet! They’ll be round again tomorrow!',
  },
  'claw': {
    duck: 'It held on. It never holds on. I may have to sit down.',
    egg: 'It didn’t even crack. I’d got something ready to say, and now I can’t use it.',
    finish: 'You’ve won the spool. I was keeping that spool. I don’t know what for.',
    card: 'You’ve won some work. It’s the most honest prize in here.',
    nothing: 'So close. It was beautiful. Come and be sad with me again tomorrow.',
  },
}

/** The same with nobody there. */
export const nobodySays: Record<GameId, { won: string, nothing: string }> = {
  'hook-a-duck': {
    won: 'There’s nobody about, so you shout “A winner!” yourself. Quietly.',
    nothing: 'There’s nobody about. The ducks saw, and they won’t tell. Another go tomorrow.',
  },
  'claw': {
    won: 'There’s nobody about. The bear saw it, and he’ll never be believed.',
    nothing: 'There’s nobody about, only the bear. He’s very good about it. Another go tomorrow.',
  },
}

/** What there is to see when you have had today's go, by what came of it. They take turns, day by day. */
export const afterAGo: Record<GameId, Record<Won, string[]>> = {
  'hook-a-duck': {
    duck: ['The ducks have moved up to fill the gap. They’re all pretending they haven’t noticed.', 'One duck fewer. The rest go round a little faster, in case it’s catching.'],
    egg: ['The ducks go round. Every one of them has said the egg wasn’t hers.', 'They’re going round again. One of them keeps looking back at where the egg was.'],
    finish: ['The ducks go round. The one that had your spool is telling all the others.', 'They’re going round again, a bit higher in the water without that spool.'],
    card: ['The ducks go round. One of them had a job for you, and looks relieved.', 'They’re going round again. Olwen’s pin is on the edge, and there’s a duck guarding it.'],
    nothing: ['That was today’s go. The ducks go round as if it never happened. It’s good of them.', 'They’re going round again. One of them goes by with its eyes shut, so as not to rub it in.'],
  },
  'claw': {
    duck: ['The claw’s resting. The bear has moved over into the space, and hasn’t said a word.', 'There’s a dent in the case the shape of a duck. The bear’s looking at it.'],
    egg: ['The claw’s back by the chute. It looks as surprised as anybody.', 'The claw’s resting. It’s holding its fingers as if there were still an egg in them.'],
    finish: ['The claw’s back by the chute, stretching. A spool is a lot to ask of three fingers.', 'The claw’s resting. The bear’s wondering what anybody wants with a spool.'],
    card: ['The claw’s back by the chute. The bear had been reading that card.', 'The claw’s resting. It’s never found anybody work before.'],
    nothing: ['That was today’s go. The claw’s back where it began, and so is everything else.', 'The claw’s resting. The bear has seen a great deal of “nearly”. He gave that one an eight.'],
  },
}

/** Along the edge of the bath. The first is for one of them, and the last for all nine. */
export const bathOf = {
  one: 'There’s a duck on the edge of the bath. It was very pleased to be asked.',
  some: 'Ducks, along the edge of the bath, in a row. They’ve left room for more.',
  all: 'Nine ducks, and no room for a tenth. Bex has started asking them if they’ve finished in here.',
}

/** You have had today's go, and this is what came of it. */
const had = (game: GameId, came: Won): When => (_, save) => todaysGo(save, game)?.won === came
const isWaiting = (game: GameId): When => (village, save) => canPlay(village, save, game) && !todaysGo(save, game)
const isFingerPoor: When = (village, save) => whatShows(village, save, 'claw-finger') !== null
const hasEveryDuck: When = (_, save) => Object.keys(duckLines).every(id => save.finds[id])

/** What the two of them say about it afterwards. The last of these that is so is the newest thing they know. */
export const gameTalk: Record<'Olwen' | 'Mr Cole', Idle[]> = {
  'Olwen': [
    { when: all(daysAfter('hook-a-duck-rings', 1), isWaiting('hook-a-duck')), says: 'You’ve not had your go on the ducks! It’s free! I’ve told everybody else it’s a pound!' },
    { when: hasEveryDuck, says: 'You’ve got all nine! I’ve been through the ones I’ve got left, and they’re only ducks!' },
    { when: had('hook-a-duck', 'duck'), says: 'That’s one of the good ones, that duck! I can tell by the ring! I can’t! I like saying it!' },
    { when: had('hook-a-duck', 'egg'), says: 'Put that egg on your stall! Tell them it came off a duck! It’s nearly true!' },
    { when: had('hook-a-duck', 'finish'), says: 'That’s a lovely bit of spool you won! I’d have a go myself, but the ducks know me!' },
    { when: had('hook-a-duck', 'card'), says: 'That card’s from me! I’d have asked you anyway, but this way there’s a duck in it!' },
    { when: had('hook-a-duck', 'nothing'), says: 'It’s all timing! And if you’ve got no timing, hold the water still! I always do!' },
  ],
  'Mr Cole': [
    { when: all(daysAfter('claw-finger', 1), isWaiting('claw')), says: 'Your go on the claw’s waiting. It’s free. I can’t bring myself to charge for hope.' },
    { when: had('claw', 'duck'), says: 'That duck has gone to a good home. I told the bear. He asked if it had stairs.' },
    { when: had('claw', 'egg'), says: 'That was a good egg you won. I don’t often get to say that. I’ve said it to three people.' },
    { when: had('claw', 'finish'), says: 'Somebody won a spool in here today. It was you. I’ve still written it down.' },
    { when: had('claw', 'card'), says: 'I’ve never been so pleased to give somebody more to do. I may do it again.' },
    { when: all(had('claw', 'nothing'), not(isFingerPoor)), says: 'It slipped. It does that, even with a good finger. I keep a chair for people it does that to.' },
    { when: all(had('claw', 'nothing'), isFingerPoor), says: 'It slipped. That finger’s not quite right, you see. A neat one would hold on. Imagine that.' },
  ],
}
