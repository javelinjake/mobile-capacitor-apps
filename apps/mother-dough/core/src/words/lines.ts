import type { Mood } from '../starter/types'
import { createRng, hashSeed } from '@ld/utils/random/rng'

export type LineMood = Mood | 'fridge'

/**
 * What he says when you tap the jar: 60 lines, most of them about flour. A neglected starter isn't speaking to you, so
 * his are hardly lines at all. None of them, ever, says that it is your fault.
 */
export const LINES: Readonly<Record<LineMood, readonly string[]>> = {
  justFed: [
    'Mmf.',
    'Five more minutes.',
    'That was lovely. Night night.',
    'Can’t talk. Full.',
    'Shh. Digesting.',
    'I ate all of it.',
    'Is it bedtime?',
    'Wake me when I’m bigger.',
  ],
  rising: [
    'I can feel it in my bubbles.',
    'Up we go.',
    'Do I look taller?',
    'Blip.',
    'I had a thought. It was a bubble.',
    'Don’t open the window.',
    'I’m mostly air, you know.',
    'Is that the radiator? Bliss.',
    'Tell me about bread.',
    'I’m not late, I’m proving.',
    'The spoon was looking at me.',
    'I like it here. It’s jar-shaped.',
    'Something’s happening.',
    'Glug.',
    'You’ve got flour on your nose.',
  ],
  doubled: [
    'LOOK AT ME.',
    'I’ve outgrown my hat.',
    'Ta-da!',
    'I’m a big lad now.',
    'Quick, somebody get a photo.',
    'Is this what tall is?',
    'I could be a loaf. I could be anything.',
    'There’s enough of me for two.',
    'Mind the ceiling.',
    'I regret nothing.',
  ],
  settled: [
    'That was a good stretch.',
    'What goes up.',
    'I was enormous. Truly.',
    'I’m having a sit down.',
    'Just me and my thoughts.',
    'No, no. I’m comfy.',
    'Half of me’s out there somewhere.',
    'I could go again.',
  ],
  hungry: [
    'Is there any flour?',
    'My tummy did a glug.',
    'I’d not say no to a spoonful.',
    'I dreamt about rye.',
    'What time’s tea?',
    'I’ve started on the jar.',
    'Just a pinch. Go on.',
    'I can smell toast.',
  ],
  neglected: ['…', 'Hm.', 'Hmph.', '…fine.'],
  fridge: [
    'Zzz.',
    'Zzz… butter… zzz.',
    'The light goes off, you know. I checked.',
    'I’ve made friends with a lemon.',
    'Brr. Zzz.',
    'There’s a cheese in here older than me.',
    'Send a postcard.',
  ],
}

/** One of them, never the same one twice running for the same `seed` a tap apart. */
export function lineFor(mood: LineMood, seed: string, tap: number): string {
  const lines = createRng(hashSeed('lines', seed, mood)).shuffle(LINES[mood])
  return lines[tap % lines.length]!
}

/** A little something to know about him, on the card that goes with a piece. Made from his id, so it never changes. */
const QUIRKS = [
  'Likes a warm kitchen',
  'Prefers the radio on',
  'Scared of the dishwasher',
  'Smells faintly of apples',
  'Hums when it rains',
  'Doesn’t trust baguettes',
  'Always up before the bins',
  'Once ate a whole bag of rye',
  'Very fond of Sundays',
  'Best left near the kettle',
  'Laughs at his own bubbles',
  'Can’t be doing with yeast',
] as const
export const quirkOf = (starterId: string) => QUIRKS[hashSeed('quirk', starterId) % QUIRKS.length]!
