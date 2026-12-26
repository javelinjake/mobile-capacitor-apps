import type { ClueKind, CushionThing, PrizeId, StallId } from '../../games/fete'
import type { Who } from '../../rules/types'
import type { Line } from '../types'
import { tell, voice } from '../say'

/** What is said at the three stalls at the Fete: Len and his cushion, Wren and the hoopla, and Mrs Lall and the bear. */

const len = voice('Len')
const wren = voice('Wren')
const lall = voice('Mrs Lall')
const sunita = voice('Sunita')
const bex = voice('Bex')
const pat = voice('Pat')
const dev = voice('Dev')

/** Guess the length. */
export const cushionWords: { things: Record<CushionThing, { name: string, says: Line }>, eye: Line, won: Line, lost: Line } = {
  things: {
    key: { name: 'a very big key', says: len('That’s the key to the church, that is. So don’t be long. They’re all stood outside.') },
    trowel: { name: 'a trowel', says: len('Trowel, that is. Pat’s. It’s been missing since March, and I’d sooner you didn’t say.') },
    candle: { name: 'a candle', says: len('Candle. It was longer yesterday. I had it lit, to look for the tape.') },
    spoon: { name: 'a wooden spoon', says: len('Spoon, that is. Sunita wants it back by three. There’s a soup waiting on it.') },
    comb: { name: 'a comb for a horse', says: len('That’s a comb, that is. For a horse. No horse has been in to ask for it.') },
    whistle: { name: 'a tin whistle', says: len('Tin whistle. It was Dad’s. It knows one tune, and it’s been asked not to.') },
    rock: { name: 'a stick of rock', says: len('Stick of rock, that is. It says ROCK all the way through. That’s how you know.') },
    hammer: { name: 'a toffee hammer', says: len('Toffee hammer, that is. Big one. You should have seen the toffee.') },
  },
  eye: len('You’ve measured a few things this year. You’ll have an eye by now. I’ve pencilled in where it’s looking.'),
  won: len('That’s nearest, that is. By eye. I’ve known tapes do worse.'),
  lost: len('Not far off. You’re not a tape. Somebody’s got to be a person.'),
}

/** The hoopla. */
export const hooplaWords: {
  prizes: Record<PrizeId, { name: string, won: Line }>
  blows: { left: Line, right: Line }
  leaning: Line
  missed: Record<'left' | 'right' | 'short' | 'long', Line>
  all: Line
  won: Line
  lost: Line
} = {
  prizes: {
    teapot: { name: 'the teapot', won: wren('You got the TEAPOT! It hasn’t got a lid! It’s still the best one!') },
    jam: { name: 'the jam', won: wren('That’s the jam! You won JAM! It’s only a bit open!') },
    duck: { name: 'the rubber duck', won: wren('The DUCK! He’s called Sir. You have to call him Sir.') },
    rock: { name: 'the stick of rock', won: wren('Rock! I only licked it to see what it said!') },
    tin: { name: 'the tin of travel sweets', won: wren('That’s travel sweets. You have to go somewhere now. It’s the rule on the tin.') },
    plant: { name: 'the plant', won: wren('The plant! Pat did that one. It’s a stick, but it’s going to be a plant!') },
    ball: { name: 'the ball', won: wren('My ball! I mean YOUR ball. You can come and visit me with it.') },
    mug: { name: 'the mug', won: wren('That mug says “World’s Best Tram”. Len gave it. He looked at it for ages first.') },
    bear: { name: 'the little bear', won: wren('That’s the big bear’s cousin! Don’t tell Mrs Lall. It hasn’t got a name either!') },
    gnome: { name: 'the gnome', won: wren('The gnome! He’s been on that peg since ten o’clock. He never moved ONCE.') },
  },
  blows: {
    left: wren('The wind pushes them LEFT. One step for the near pegs and two for the far one. I measured it!'),
    right: wren('The wind pushes them RIGHT. One step for the near pegs and two for the far one. I measured it!'),
  },
  leaning: wren('You’re allowed to lean in. Grown-ups all lean in. Mum’s practically on the table.'),
  missed: {
    left: wren('Too far left! It’s gone under the table. That’s where all of Mum’s are!'),
    right: wren('Too far right! It’s all right, a dog’s bringing it back! No. He isn’t.'),
    short: wren('It didn’t get there! You have to do it like you’re CROSS with it!'),
    long: wren('Too hard! It nearly got a seagull! He says he wasn’t even playing!'),
  },
  all: wren('ALL THREE! Nobody gets all three! I’ve run out of what to do! I’m just going to jump!'),
  won: wren('Two! That’s a rosette! I made them. That’s why there’s so much glue.'),
  lost: wren('It’s three rings, and then it’s somebody else’s turn. There isn’t anybody else. But it’s the rule.'),
}

/** What the bear makes of each name as you try it on. It never lets on, and neither does Mrs Lall. */
const tries: Record<string, string> = {
  Admiral: 'You try “Admiral” on it. It sits up as if a ship had come in.',
  Barry: 'You try “Barry”. It looks as if it might come round and look at your boiler.',
  Betty: 'You try “Betty”. It looks as if it would know where you’d left your keys.',
  Biscuit: 'You try “Biscuit”. Somewhere behind you, Dev looks round.',
  Buttons: 'You try “Buttons”. It has two, and they’re its eyes. It takes it personally.',
  Captain: 'You try “Captain”. The chair suddenly looks a good deal more like a boat.',
  Colin: 'You try “Colin”. You could tell a bear called Colin anything.',
  Crumpet: 'You try “Crumpet”. It looks warm, and a bit damp in the middle.',
  Duchess: 'You try “Duchess”. It doesn’t move, but it does it in a grander way.',
  Eileen: 'You try “Eileen”. It has the look of somebody who does the flowers.',
  Gravy: 'You try “Gravy”. It’s the right colour, and it’s been nowhere near the quay.',
  Jelly: 'You try “Jelly”. You give it a little push, to see. It wobbles.',
  Keith: 'You try “Keith”. It looks like a Keith. But then, once you’ve said it, so does everything.',
  Kipper: 'You try “Kipper”. A seagull lands on the awning and pretends it was going to anyway.',
  Monday: 'You try “Monday”. Its shoulders go down a bit.',
  Norman: 'You try “Norman”. You can see it in a cardigan. You can’t stop seeing it in a cardigan.',
  Pickle: 'You try “Pickle”. It has the face of a bear who’s been in one.',
  Pudding: 'You try “Pudding”. It looks down at its own tummy, as if you’d said something.',
  Susan: 'You try “Susan”. It seems to have been expecting you.',
  Toast: 'You try “Toast”. It’s brown on one side. You’ve not seen the other side.',
  Trevor: 'You try “Trevor”. It looks as if it’s about to tell you which road it took.',
  Tuesday: 'You try “Tuesday”. Mrs Lall looks up, and then at the sea, and then back at the bear.',
}

/** Name the bear. Each thing there is to know about a name is told to somebody who would remember it. */
export const bearWords: { tries: Record<string, string>, asks: Line, clues: Record<ClueKind, { so: Line, not: Line }>, right: Line, wrong: Line, also: Partial<Record<Who, Line>> } = {
  tries,
  asks: lall('It has a name already. It is in this envelope. I have told three people one thing each, in confidence.'),
  clues: {
    food: {
      so: sunita('She told me you could eat it, love. The name. Not the bear. I did check.'),
      not: sunita('It isn’t anything you’d eat, love. That’s all I know, and I’m not to tell you.'),
    },
    person: {
      so: bex('It’s a proper person’s name, love. I’ve very likely washed a shirt for one.'),
      not: bex('Well, it’s not a person’s name, love. You’d not call a baby it. You’d call a boat it.'),
    },
    long: {
      so: wren('It’s got SIX letters, or more than six! I’m not allowed to say which! I’ve gone red!'),
      not: wren('It’s five letters or not even five! I counted on this hand, and I had enough hand!'),
    },
    e: {
      so: pat('I’m saying nothing. There’s an E in it. That’s all the nothing I’m saying.'),
      not: pat('I’m saying nothing. There’s no E in it. You notice an E, on an envelope.'),
    },
    double: {
      so: len('There’s a pair in it. Same letter twice, one behind the other. Like a double-decker.'),
      not: len('No doubles, she says. No letter next to its twin. All single-deckers.'),
    },
    early: {
      so: dev('It starts with something in the first half of the alphabet. A to M. I was awake for that half.'),
      not: dev('It starts with something from the second half. N to Z. The half with the Zs. My half.'),
    },
  },
  right: lall('That is what it says. The bear has been told, and it is taking it very well.'),
  wrong: lall('That is not what it says. The bear would like it known that it was very nearly flattered.'),
  also: {
    'Dev': dev('That’s what I put! I looked at it, and it looked at me, and I put that, and had a lie down.'),
    'Wren': wren('That’s what I said! I said that! We’re the SAME!'),
    'Len': len('I put that. That’s a good plain bear’s name, that is.'),
    'Pat': pat('I put that as well. Best handwriting, and the full postcode.'),
    'Marta': voice('Marta')('That’s mine. I said it without thinking. It’s the only way I get anything said.'),
    'Bex': bex('Oh, that’s what I put, love! We’ll have to share. I’ll do the winters.'),
    'Sunita': sunita('I put that one, love. It’s got a look about it of somebody who has two sugars.'),
  },
}

/** From the next stall along, once you have had your go at this one. */
export const waves: Record<StallId, Line> = {
  length: len('Over here, when you’re done. No rush. It’s not getting any longer.'),
  hoopla: wren('Over HERE! It’s your go! It’s been your go for AGES!'),
  bear: lall('When you are quite ready. The bear has been very patient.'),
}

/** All of it, for `check`. */
export const stallLines: Record<string, Line[]> = {
  length: [...Object.values(cushionWords.things).map(({ says }) => says), cushionWords.eye, cushionWords.won, cushionWords.lost],
  hoopla: [...Object.values(hooplaWords.prizes).map(({ won }) => won), ...Object.values(hooplaWords.blows), hooplaWords.leaning, ...Object.values(hooplaWords.missed), hooplaWords.all, hooplaWords.won, hooplaWords.lost],
  bear: [bearWords.asks, ...Object.values(bearWords.clues).flatMap(({ so, not }) => [so, not]), bearWords.right, bearWords.wrong, ...Object.values(bearWords.also), ...Object.values(tries).map(tell)],
  waves: Object.values(waves),
}
