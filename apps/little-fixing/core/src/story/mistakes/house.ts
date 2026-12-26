import type { Looks, Says } from './types'
import { voice } from '../say'

const bex = voice('Bex')

/** The rest of your house, when something in it did not come out quite right. It all works, and Bex has grown to like it. */
export const houseLook: Record<string, Looks> = {
  'kettle-lid-knob': { droops: 'The knob’s gone soft in the steam. It’s leaning over to hear what the kettle’s saying.' },
  'curtain-rail-end': { droops: 'The end of the rail is drooping. The curtain’s looking at it, and having ideas.' },
  'door-stop': {
    'droops': 'The door stop has gone flat. It’s been slammed into once too often, and it’s lying down.',
    'too-loose': 'The door stop rattles across the floor. The door has to go and find it.',
  },
  'window-box-brackets': {
    droops: 'The brackets are sagging. The marble’s rolled to one end, and so has most of the earth.',
    snapped: 'One of the brackets is tied on with string. The string has a leaf on it. It thinks it’s a stem.',
  },
  'bath-plug': {
    'droops': 'The plug’s gone out of shape. The bath still fills, but it sounds unsure about it.',
    'too-tight': 'It squeaks going in, and there’s a mallet on the edge of the bath for getting it out.',
    'too-loose': 'The plug rattles about. The bath goes down very slowly, and the duck goes with it.',
  },
  'cat-flap-hinge': {
    droops: 'The hinge is sagging. The cat’s started coming in underneath, as if it was always going to.',
    snapped: 'The hinge is tied on with string. There was more string than that. The cat’s got the rest.',
  },
  'clothes-airer': {
    droops: 'One of the wheels is sagging. The washing goes up, has a think, and comes down an inch.',
    backwards: 'Pull the rope, and the washing comes down. Let go, and up it goes. Bex just lets go of it now.',
  },
  'landing-lamp': {
    'droops': 'The new half’s drooping. The light comes out sideways, as if it’s looking for the stairs.',
    'sticks-out': 'A bit sticks out of the new half. It makes a shadow on the ceiling like a very small duck.',
  },
}

export const houseSay: Record<string, Says> = {
  'window-box-brackets': { snapped: bex('That went ping. I’ve tied it up with string. It’s a window box. It likes a bit of string.') },
  'cat-flap-hinge': { snapped: bex('It snapped, so I’ve tied it on with string. The cat thinks the string’s for the cat. It is now.') },
  'landing-lamp': { 'sticks-out': bex('There’s a bit that sticks out. Look at the ceiling, though. It’s a duck. Leave it.') },
}
