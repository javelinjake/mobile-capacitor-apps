import type { Showing } from '../../rules/neat'
import type { Looks, Says } from './types'
import { villageLooks, villageSays } from '../villages'
import { houseLook, houseSay } from './house'
import { questsLook, questsSay } from './quests'
import { sixty } from './sixty'

/**
 * What there is to see, and to say, when something you mended did not come out right. It works all the same, and nobody
 * minds. None of these gives away what it ought to have been made of.
 *
 * A file to a set, as the parts are, and a village keeps its own with the rest of what is said there. `check` says which lines a new one still needs.
 */
export const mistakeWords: Record<string, Looks> = { ...sixty, ...houseLook, ...questsLook, ...villageLooks }

/** The same, out loud, for the sets that keep theirs here. The sixty have theirs in `bench-more.ts`. */
export const setsSay: Record<string, Says> = { ...houseSay, ...questsSay, ...villageSays }

/** For anything that has no words of its own. */
const ANYTHING: Record<Showing, string> = {
  'droops': 'It’s drooping a bit. It’s still doing its job.',
  'too-tight': 'It squeaks, and there’s a mallet beside it.',
  'too-loose': 'It rattles. It’s holding, though.',
  'snapped': 'It’s tied up with string. It’s good string.',
  'sticks-out': 'A bit of it sticks out. You could hang a coat on it.',
}

export const mistakeLook = (id: string, showing: Showing): string => mistakeWords[id]?.[showing] ?? ANYTHING[showing]

/** What the person whose it is might say, whoever they are. Nobody is cross, and nobody is in a hurry. */
export const kindWords: Record<Showing, readonly string[]> = {
  'droops': [
    'That thing you made me has started to droop. I’ve got quite fond of it. No hurry.',
    'It’s sagging a bit, but it’s still doing its job. I’m the same by about four o’clock.',
  ],
  'too-tight': [
    'It squeaks now. I quite like it. I always know when somebody’s there.',
    'It’s a bit tight, that’s all. I’ve stopped noticing the squeak. I’d miss it.',
  ],
  'too-loose': [
    'It rattles a little. It’s nice to know it’s still there.',
    'There’s a bit of a wobble in it, but it works. You should hear it when it’s windy.',
  ],
  'snapped': [
    'It snapped, so I’ve tied it up with string. It’s good string. It hasn’t moved since.',
    'I gave it a bandage. It’s mended, as far as I’m concerned.',
  ],
  'sticks-out': [
    'There’s a bit that sticks out. I’ve hung my coat on it.',
    'I like the bit that sticks out. It says hello when I walk past.',
  ],
}
