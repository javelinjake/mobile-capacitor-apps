import type { QuestWords } from './types'
import { tell, voice } from '../say'

const dov = voice('Dov')

export const quietBell: QuestWords = {
  name: 'The quiet bell',
  asks: [
    dov('Hear that? That’s my bell. Nobody’s come in. That’s the wind. I’ve said good morning to it twice.'),
    dov('I tried to sell it a rope. It was a strong wind. I thought, there’s a customer who’ll need rope.'),
  ],
  asksAgain: [dov('The wind was in again. Didn’t buy a thing. The bell’s still there, if you’ve a minute.')],
  about: 'Dov’s shop bell rings whenever the wind blows, and Dov is very polite.',
  yes: [dov('You’ll do it? For nothing? For four pounds. You drive a hard bargain. Four pounds.')],
  notNow: [dov('Fine, fine. Me and the wind, we’ll manage. It’s a good listener.')],
  steps: [
    {
      kind: 'choose',
      question: 'It only wants a new clapper. A soft one would hush it. A shaped one would make it sing.',
      next: 'Tell Dov what the bell should do',
      waiting: 'Quiet, or nice? It’s the same price. I haven’t said what price.',
    },
    {
      kind: 'make',
      part: 'bell-clapper',
      thing: 'the shop bell',
      carry: 'the clapper',
      where: 'in Dov’s chandlery',
      broken: 'A brass bell by a door. It says ting. Nobody’s there.',
      waiting: 'By the door. When it rings, that’s either you or it isn’t.',
      measured: 'The old clapper’s a nut on a string. It wants something with some give, or it’ll never stop.',
      fitted: [tell('It hooks on inside. The wind gets up, has a go, and thinks again.')],
      cracked: 'It’s back to being a nut on a string. I sold the wind a torch this morning. Another clapper?',
      looksWrong: { droops: 'The clapper’s gone saggy. The bell has to think for a moment before it says anything.' },
    },
  ],
  answers: {
    hush: {
      label: 'Hush it',
      about: 'It rings for people, and not for weather',
      says: [dov('Quiet. Good. I can’t tell you what I’ve spent on good mornings.')],
      ends: [
        dov('Listen. Nothing! You know what that is? That’s an empty shop. I never knew I had one.'),
        dov('Then it went, and it was a real woman. I was so pleased I gave her a yard of rope.'),
      ],
      after: 'The shop bell. It keeps itself to itself. When it does ring, Dov stands up and does his collar.',
    },
    tune: {
      label: 'Tune it',
      about: 'It can at least ring nicely',
      says: [dov('A tune? For the wind? It doesn’t even buy anything. Go on. It’s a regular.')],
      ends: [
        dov('Hear that? That’s an F. Mrs Lall came down to tell me. She bought a boot, to be polite.'),
        dov('Now I leave the door open. I say it’s for the air. It’s for the F.'),
      ],
      after: 'The shop bell. A bit of a breeze, and it plays one very good note. Dov hums the next one.',
    },
  },
}
