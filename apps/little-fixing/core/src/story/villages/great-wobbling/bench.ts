import type { VillagePerson } from '../../../rules/types'
import type { Looks, Says } from '../../mistakes/types'
import { voice } from '../../say'

const morwenna = voice('Morwenna')
const stan = voice('Stan')
const dot = voice('Dot')

/** What there is to see on each of the eleven, for everything that can go wrong with it. */
export const looks: Record<string, Looks> = {
  'table-feet': { droops: 'The feet have gone flat. The tables have started to creep. They stop when you look round.' },
  'coat-hooks': {
    droops: 'The hooks are bending. The coats have all sunk to their knees. It looks like the end of a long party.',
    snapped: 'One of the hooks is tied on with string. The coat on it’s holding very still, so as not to be a bother.',
  },
  'ski-lift-gate': {
    droops: 'The gears are sagging. The gate opens half way, and has a think, and you go through sideways.',
    backwards: 'The gate’s shut when you’re on the pedal, and open when you aren’t. People take a run at it.',
  },
  'handrail-joints': {
    droops: 'The joints are drooping. The handrail goes down in the middle. It’s turning into a slide.',
    snapped: 'There’s string round one of the joints, with a bow on it. Dot’s been out and done the bow twice.',
  },
  'snow-shovel-edge': { droops: 'The edge has gone wavy. It clears the snow in stripes. The goat thinks it’s a great improvement.' },
  'cocoa-tap': {
    'droops': 'The tap’s bending over. The cocoa comes out sideways. They’ve moved the mug to where it lands.',
    'too-tight': 'The tap squeaks, on and off. There’s a mallet beside it. You can hear when anybody has a cocoa.',
  },
  'telescope-clamp': {
    droops: 'The clamp’s sagging. The telescope’s looking at the middle of the mountain. It’s mostly a sheep.',
    snapped: 'The telescope’s tied to its post with string. It’s got a very good view of the string.',
  },
  'cable-car-strap': {
    droops: 'The strap’s stretched. Tall people hold it by the elbow.',
    snapped: 'The strap’s in two bits, with string in between. It’s longer than it was. Children are delighted.',
  },
  'picnic-box-latch': {
    'droops': 'The latch is going soft. The lid opens a crack, now and then, as if there’s somebody in there.',
    'sticks-out': 'There’s a bit sticking out of the latch. It’s exactly the right shape for hanging a teaspoon on.',
  },
  'stilt-braces': {
    droops: 'The braces are bending. It isn’t a lean. It’s more of a slouch. The mop’s standing by.',
    snapped: 'One of the braces is held on with string. It’s a great deal of string. Nobody’s mentioned it to Dot.',
  },
  'cable-car': {
    'droops': 'The big gear’s sagging. The car goes up as if it’s got a heavy bag in each hand.',
    'too-tight': 'The big gear squeaks, all the way round. There’s a mallet beside it. Morwenna’s humming in the same key.',
    'backwards': 'You pull the lever for up, and the car at the top comes down to see what you want. Then it takes you.',
  },
}

/** What they say when it goes wrong while they are looking at it. */
export const says: Record<string, Says> = {
  'coat-hooks': { snapped: stan('Oh, one’s come off. Never mind. I’ve got string. We’ve got more string here than anywhere.') },
  'handrail-joints': { snapped: dot('Oh. It’s fine! It’s gone, but it’s fine. I’ll do it a bow. I’m getting very good at a bow.') },
  'telescope-clamp': { snapped: stan('It’s nodded off. And so’s the clamp. I’ll put a bit of string round it. I’ll see some of the top.') },
  'cable-car-strap': { snapped: morwenna('There it goes. I’ll tie a knot in it. It’s got a knot now, so you can tell which end’s yours.') },
  'picnic-box-latch': { 'sticks-out': dot('There’s a little bit sticking out. Is it for a spoon? I’m going to say that it’s for a spoon.') },
  'stilt-braces': { snapped: stan('One’s gone. I’ve got string. I’ve got a lot of string. Don’t tell Dot how much string.') },
}

/** When it could not have come out better. */
export const neat: Record<Extract<VillagePerson, 'Morwenna' | 'Stan' | 'Dot'>, readonly string[]> = {
  Morwenna: [
    'Well, look at that. I’ve hummed at a lot of things. I’ve never hummed at anything as good as that.',
    'I can’t see a thing wrong with it, and I’ve been up and down it twice. I go up and down everything.',
    'I hummed the whole of the tune at it. I don’t do the last bit for just anybody.',
    'That’s as straight as a cable. Straighter. Ours goes down a bit in the middle. Hmm hmm hmm.',
  ],
  Stan: [
    'That’s perfect. Even Dot couldn’t worry about that. I’ll go and see if Dot’s worrying about it.',
    'I’ve been all round it, looking for something to be nervous about. For Dot. There isn’t anything.',
    'I’ve put it down on the table, and it stayed there out of respect. That table never lets anything stay.',
    'It’s so good that I’ve been worrying what’s wrong with it. That’s me, that is. It isn’t the thing.',
  ],
  Dot: [
    'Oh, that’s beautiful. I shall sleep like a log tonight. So will Stan, which is the main thing.',
    'It’s so neat that I had to go and hold the counter. That was happiness. It wasn’t anything else.',
    'I turned it over, to see what was wrong with the back. It’s got two fronts.',
    'There. I’ve breathed out. I hadn’t noticed that I was holding it. Don’t tell Stan.',
  ],
}
