import type { Looks, Says } from './types'
import { voice } from '../say'

const arthur = voice('Arthur')
const joyce = voice('Joyce')
const marta = voice('Marta')
const olwen = voice('Olwen')

/** What there is to see on the things people only asked for because they would like one. True whichever answer you gave. */
export const questsLook: Record<string, Looks> = {
  'table-foot': { droops: 'One foot has started to sag. The soup has noticed. It’s leaning over to look.' },
  'chess-knight': { droops: 'The new piece has gone a bit limp. It looks as if it’s regretting its last move.' },
  'shelf-brackets': { droops: 'The brackets are drooping. All the books have slid down to where the thrillers are.' },
  'decoy-bird': { droops: 'The new bird has started to droop. It looks as though it’s heard the chips have finished.' },
  'bottle-stopper': {
    'droops': 'The stopper has gone soft at the top. The dog’s still dry. It looks a little bit worried.',
    'too-loose': 'The stopper rattles in the neck. The dog in the drawing looks as if it’s heard something.',
  },
  'platform-letters': {
    'droops': 'The last letter is leaning on the one next to it. They look like old friends on a long walk.',
    'sticks-out': 'A bit sticks out of one letter. There’s a wagtail sitting on it. It thinks that’s what it’s for.',
  },
  'bell-clapper': { droops: 'The clapper’s gone saggy. The bell has to think for a moment before it says anything.' },
  'owl-box-front': {
    droops: 'The front is sagging. The round door has gone oval. The owl’s started coming in sideways.',
    snapped: 'The front’s tied on with string. One end of the bow has gone. It’s probably inside, being a nest.',
  },
  'marrow-callipers': {
    'droops': 'The callipers have begun to droop. They look as if they’ve seen the size of this year’s.',
    'too-tight': 'The callipers squeak along, and there’s a mallet beside them. The marrows would rather not be next.',
    'too-loose': 'The callipers rattle when you pick them up. It’s this big, says Fitz, or it’s that big.',
  },
  'organ-card': {
    'droops': 'The new card has gone wavy. The organ gets to the end of the tune a little bit seasick.',
    'sticks-out': 'A corner of the new card sticks out. There’s an extra note in every verse. People wait for it.',
  },
  'stop-lamp-shade': { droops: 'The shade’s drooping. The light has slid down a bit, as if it’s looking for something it dropped.' },
  'drum-gears': {
    droops: 'One of the little gears is sagging. The tune sits down for a moment in the same place every time.',
    backwards: 'The tune starts with the last note. By the end of it you know exactly where you are.',
  },
  'second-ghost': { droops: 'The new ghost has started to droop. It looks like somebody’s told it something sad.' },
  'postcard-rack': { droops: 'It’s sagging in the middle, round about 2009. Ida says that’s about right.' },
  'sledge-runner': {
    droops: 'The runner’s sagging. The sledge looks as though it’s about to sit down.',
    snapped: 'The runner’s tied on with string. The horn’s been given a bow as well, so it won’t feel left out.',
  },
  'step-grips': { droops: 'One of the grips has gone soft at the edge. It looks like it’s dipping a toe in.' },
  'book-rings': {
    'droops': 'The rings are sagging. The pages lean over to one side, as if they’re reading each other.',
    'too-tight': 'The rings squeak when you turn a page. There’s a mallet next to the pen. Nobody’s signed it.',
  },
  'biscuit-cutter': { droops: 'The cutter’s started to droop. The biscuits have all got a bit of a lean on.' },
  'watch-buckle': {
    'droops': 'The buckle’s gone soft. The strap’s hanging down as if it’s had a long day.',
    'too-tight': 'The buckle squeaks on its pin. There’s a mallet next to the watch, which is keeping very still.',
  },
  'ticket-punch': { droops: 'The punch has started to droop. It nods on its chain, the way Len does.' },
}

/** What they say when it snaps, or has a bit sticking out, as it goes in. What they wanted it for goes on just the same. */
export const questsSay: Record<string, Says> = {
  'platform-letters': { 'sticks-out': arthur('A bit of one letter is sticking out. It is now the most punctual thing on the platform.') },
  'owl-box-front': { snapped: joyce('It went with a crack, dear, so I’ve tied it on with string. I’ve done a bow. Owls like a bow.') },
  'organ-card': { 'sticks-out': olwen('There’s a bit sticking out! It plays a note nobody ever wrote! We’ll call it the ENCORE!') },
  'sledge-runner': { snapped: marta('It’s snapped. It’s fine. I’ve tied it up with string. That’s how I mend most things. Things and Tuesdays.') },
}
