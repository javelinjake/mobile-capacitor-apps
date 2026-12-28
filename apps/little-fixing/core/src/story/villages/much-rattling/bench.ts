import type { VillagePerson } from '../../../rules/types'
import type { Looks, Says } from '../../mistakes/types'
import { voice } from '../../say'

const hilda = voice('Hilda')

/** What there is to see on each of the eleven, for everything that can go wrong with it. */
export const looks: Record<string, Looks> = {
  'cup-rail-caps': {
    'droops': 'The caps have begun to sag. The cups get to the end, look over, and think better of it.',
    'too-loose': 'The caps rattle. It’s hard to say which is the caps and which is the cups.',
  },
  'teapot-lid-ring': {
    'droops': 'The ring’s gone a bit soft on one side. The lid sits at an angle, like a hat at a wedding.',
    'too-tight': 'The lid squeaks when it lifts. There’s a mallet beside the teapot, under a tea towel.',
    'too-loose': 'The lid rattles again, only more quietly. It’s muttering.',
  },
  'window-wedges': {
    'droops': 'The wedges are sagging. They look like four people asleep on a train.',
    'too-loose': 'The wedges rattle in the gap. The window does the humming, and they do the tapping.',
  },
  'drum-foot': { droops: 'The foot’s drooping at one side. The drum leans over, as if it’s trying to see past you.' },
  'lamp-post-collar': {
    'droops': 'The collar has started to sag. The lamp’s looking at its own feet. It’s only shy.',
    'too-loose': 'The collar rattles. The lamp doesn’t nod any more. It shakes its head.',
  },
  'shop-sign-hook': {
    droops: 'The hook has begun to droop. The teapot’s tipping again, very slowly, like a good waiter.',
    snapped: 'The sign’s held up with string. There’s a bow on it, and some icing.',
  },
  'ear-trumpet': { droops: 'The wide end has started to droop. It hears everything from slightly underneath.' },
  'bell-rope-guide': {
    'droops': 'The guide has sagged. The rope comes through with a bend in it, like somebody ducking under a door.',
    'too-tight': 'The rope squeaks up and down through the guide. There’s a mallet beside it, and a saucer for the mouse.',
    'too-loose': 'The guide rattles when the rope runs. It sounds like a mouse in a much bigger pipe.',
  },
  'drumstick-tips': {
    'droops': 'The tips are drooping. The drumsticks look as though they’ve been asked to keep it down.',
    'too-loose': 'The tips rattle on the sticks. There are two bangs for every one. She’s very pleased.',
  },
  'bell-clapper-collar': {
    'droops': 'The collar’s begun to sag. The clapper hangs a bit low, like a head over a newspaper.',
    'too-tight': 'The collar squeaks, and there’s a mallet beside it. The pigeons have moved along one.',
  },
  'viaduct-pads': { droops: 'The pads are sagging at the corners. The viaduct looks as if it’s found a good armchair.' },
}

/** What they say when it goes wrong while they are looking at it. */
export const says: Record<string, Says> = {
  'shop-sign-hook': { snapped: hilda('SNAPPED! Never mind! I’ve tied it up with string. It’s off a cake box. It smells lovely.') },
}

/** When it could not have come out better. */
export const neat: Record<Extract<VillagePerson, 'Hilda' | 'Cyril' | 'Bea'>, readonly string[]> = {
  Hilda: [
    'OH, THAT’S LOVELY! Sorry. I meant it, though. I’ll say it again quietly. That’s lovely.',
    'There isn’t a gap in it anywhere, love. I’ve had my glasses on and off twice, looking.',
    'I’ve had a good look at that through the bottom of a jam jar. It’s perfect. The jar wasn’t.',
    'LOOK AT THE EDGE ON THAT! Sorry. There was a train. No, there wasn’t. I was just pleased.',
  ],
  Cyril: [
    'That’s as neat as the inside of a clock. I’ve spent forty years inside one, so I’d know.',
    'I’d sign that, if I’d made it. I’d sign it where nobody would look, and then I’d show everybody.',
    'I’ve listened to it, and I can’t hear a thing the matter with it. Then again, there was a train.',
    'I shall wind it anyway. I know that it doesn’t wind. It’s how I say thank you.',
    'If everything was made like that, I’d have nothing to do but wind. I do like to wind.',
  ],
  Bea: [
    'It’s so good it doesn’t look mended. It looks like it was never broken. That’s nearly cheating.',
    'I’d give it ten. I’d give it eleven, but then what would I do with the next one?',
    'Can you do one a bit wrong next time? Then I’d have something to practise my face on.',
    'I showed it to the pigeons. One of them said “coo”, and I think that it meant it.',
  ],
}
