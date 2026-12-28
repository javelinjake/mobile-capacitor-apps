import type { VillagePerson } from '../../../rules/types'
import type { Looks, Says } from '../../mistakes/types'
import { voice } from '../../say'

const osk = voice('Osk')
const jory = voice('Jory')

/** What there is to see on each of the eleven, for everything that can go wrong with it. */
export const looks: Record<string, Looks> = {
  'sluice-handle': {
    droops: 'The handle’s bending. The spoon has been taken down off its nail, and polished.',
    backwards: 'You wind it up to let the gate down. There’s an arrow chalked on it now, and an apology.',
  },
  'ferry-bell-bracket': {
    droops: 'The bracket’s sagging. The bell’s looking at the grass. It rings when it’s going to rain.',
    snapped: 'The bell’s tied on with string. It doesn’t ring any more. It sort of mentions it.',
  },
  'bobbin-ends': { droops: 'The ends have gone wavy. The wool’s got as far as the door, and is looking both ways.' },
  'butter-churn': {
    droops: 'The gears have gone soft. It’s making butter. It’s also making a face.',
    backwards: 'The paddle goes round the other way. She says the butter tastes a bit more thoughtful.',
  },
  'oar-collar': {
    'droops': 'The collar’s sagging. The oar goes in at one angle and comes out at another. So does Osk.',
    'too-tight': 'The oar squeaks on every stroke. There’s a mallet in the boat. The frogs have started joining in.',
  },
  'shutter-dog': {
    'droops': 'The dog’s drooping. The shutter’s half shut, and he looks as if he knows he’s done it.',
    'sticks-out': 'The dog’s got a bit sticking out at the back. Everybody’s decided that it’s his tail.',
  },
  'ferry-winder': {
    droops: 'The winder’s sagging. The ferry gets there in the end. It stops for a think on the way.',
    backwards: 'The drum goes round the other way. The ferry gets there backwards. It likes to see where it’s been.',
  },
  'loom': {
    'backwards': 'It weaves from the end to the start. The scarf’s got its fringe already, and no middle.',
    'droops': 'The teeth are bending. The scarf’s got a ripple in it, like a pond with a duck gone by.',
    'sticks-out': 'One of the teeth sticks out. There’s a stripe in everything it weaves. People ask for the stripe.',
  },
  'flag-clips': { droops: 'The clips are sagging. The flag hangs a bit low. It looks sorry, which is very nearly right.' },
  'mill-wheel-paddles': { droops: 'The paddles have started to droop. It’s less like a wheel, and more like a wet hedgehog.' },
  'mill-wheel': {
    'droops': 'The big gear’s sagging. Everything in the village has slowed down. The waltz has gone very sad.',
    'too-tight': 'The big gear squeaks, all the way round. There’s a mallet beside it. It’s quite a creak, for Nether Creak.',
    'backwards': 'It goes round backwards. The waltz does too. Osk says you can still dance to it, if you start sitting down.',
  },
}

/** What they say when it goes wrong while they are looking at it. */
export const says: Record<string, Says> = {
  'ferry-bell-bracket': { snapped: osk('Oh, it’s gone. Not to worry. I’ve got string. A ferry’s mostly string, when you look into it.') },
  'shutter-dog': { 'sticks-out': jory('It’s got a bit on the back. Is that meant to be his, er. Handle? I like it. He looks pleased.') },
  'loom': { 'sticks-out': jory('One of the teeth’s sticking out. It’ll put a stripe in. I love a stripe. They’re very, er. Loud.') },
}

/** When it could not have come out better. */
export const neat: Record<Extract<VillagePerson, 'Perpetua' | 'Osk' | 'Jory'>, readonly string[]> = {
  Perpetua: [
    'Now that’s how a thing should be made. I’m going to show that to the mill. I shan’t say anything.',
    'I’ve looked it all over for something to say about it. I’ve got nothing. I’m quite put out.',
    'I’ve put it next to one of mine, to compare. I’ve moved mine.',
    'I’d have been pleased with that. I’d have told everybody. You go on. I’ll tell them for you.',
    'I ran my thumb all round it, and it came off with nothing on it but my thumb. Beautiful.',
  ],
  Osk: [
    'That’s a lovely bit of work. I’d row that over the pond for nothing. I’d go slowly.',
    'I’ve counted the things that are wrong with it. None. I counted twice. I’m sure of that one.',
    'I showed it to the frogs. You could have heard a frog drop.',
    'It’s so smooth that I put it down, and picked it up again. Then I did that for a while.',
  ],
  Jory: [
    'It’s perfect. I can’t think of anything to, er. No. I really can’t. That’s how good it is.',
    'If I’d woven that, I’d have it on the wall. I’d take down my certificate for, er. Walls.',
    'That’s so good that I’ve gone all, er. It’s when your knees do it. Trousers.',
    'Not one bump on it. It’s as smooth as a, er. They live in the pond. No. Butter.',
  ],
}
