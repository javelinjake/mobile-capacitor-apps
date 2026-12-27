import type { ChapterStory } from '../types'
import { looks, says } from './bench'
import { finale } from './finale'
import { parts } from './parts'
import { atHome, neat, people } from './people'
import { scenes } from './scenes'

/** Everything said in The Other Light. What the light itself says is in `messages.ts`. */
export const otherLight: ChapterStory = {
  words: {
    name: 'The Other Light',
    before: 'On a clear night in January, there’s something to see from the lens room.',
    during: 'There’s another light, across the water. It’s saying something, and it’s waiting to hear.',
    after: 'Merrin came over from the Skerry light, about a gate handle. They’re back every Friday.',
  },
  letter: {
    from: 'Ida',
    about: 'Something out at sea',
    says: [
      'Come up to the lens room. When it’s dark will do. Now will also do.',
      'Wren’s seen something. She should have been in bed. I’m not going to go on about it.',
      'It’s a light, and it isn’t ours. It’s a long way out. It goes on, and it goes off, and it doesn’t stop.',
      'I’d know what I was looking at if I hadn’t been so sure it was gone. Bring your callipers.',
    ],
  },
  parts,
  looks,
  says,
  neat,
  people,
  atHome,
  scenes,
  finale,
}
