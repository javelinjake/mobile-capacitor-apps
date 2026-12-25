import type { Mistake } from '../rules/types'
import type { Line } from './types'
import { tell, voice } from './say'

/**
 * What is said about the three skills past the harbour: which way up, no hole to measure, and things that move. Plain
 * records, keyed by skill, by part and by board of pegs.
 */

const arthur = voice('Arthur')
const bex = voice('Bex')
const cole = voice('Mr Cole')
const ida = voice('Ida')
const ines = voice('Ines')
const kit = voice('Kit')
const olwen = voice('Olwen')
const tomasz = voice('Tomasz')

/** Three lines the first time a job needs a skill you have not met. */
export const teachesMore: Record<'way' | 'shape' | 'gears', Line[]> = {
  way: [
    olwen('A print’s a stack of thin layers. Like acrobats, if they all lay down, one lot on top of another.'),
    olwen('Pull along the layers and it holds. Pull them apart and it goes ping. I’ve been in that pyramid.'),
    olwen('So look which way it gets pulled, and then lay it down. Not sure? Bend one and see. It’s only plastic!'),
  ],
  shape: [
    arthur('Attention please. The part you wish to measure is not here. This is due to it being lost.'),
    arthur('It will have to be drawn. There may be half of it, or a photograph, or a drawing with a smudge on it.'),
    arthur('Please hold it up when you’re done. It will say how many squares are wrong. It won’t say which.'),
  ],
  gears: [
    tomasz('Gears! Two that touch go opposite ways. This one goes this way, so that one goes that way.'),
    tomasz('If two of them touch and they both want to go the same way, that’s it. Stuck. I know the feeling.'),
    tomasz('Is it going backwards? Put one more in between, and it turns round. That took me about a year.'),
  ],
}

/**
 * What whoever asked says when it goes in with something wrong with it, by part. It is mended all the same, so nobody asks
 * for it again. One that snapped is tied up with string.
 */
export const wentWrongMore: Record<string, Partial<Record<Mistake, Line>>> = {
  // The pier. The layers came apart.
  'claw-finger': { snapped: cole('It snapped, on the bear. I’ve tied it up with string. The bear looks almost interested.') },
  'ghost-train-jaw': { snapped: cole('His jaw snapped on the first drop. He’s tied up with string now. He’s never looked worse. Thank you.') },
  'candyfloss-guard': { snapped: kit('It went ping. I’ve done it up with string. The string’s gone pink. It’s all holding, though.') },
  'helter-skelter-hooks': { snapped: olwen('One of the hooks went ping! I’ve tied it up with string. I know a good knot. I’ve hung off it.') },
  'stall-pegs': { snapped: bex('One went ping when the wind got up. It’s all right. I’ve tied it on. I always bring string.') },
  // The station and the works.
  'signal-lever-cap': { snapped: arthur('The cap on lever four has snapped. Lever four will now be running with string. All is well.') },
  'works-door-crank': { snapped: tomasz('It snapped! But it opened! I’ve tied it up with string. I ran home for the string. It still opens!') },
  // No hole to measure, and a bit sticks out.
  'guards-whistle': { 'sticks-out': tomasz('There’s a bit sticking out, so it catches on my pocket. I’ll never lose this one. PEEP!') },
  'ticket-machine-gear': { 'sticks-out': arthur('A bit of the gear sticks out. Every ninth ticket will come with a small cough. This is normal.') },
  'suitcase-wheel': { 'sticks-out': ines('There’s a bit sticking out. It clicks, once every time round. I’ve started walking in time to it.') },
  'model-train-coupling': { 'sticks-out': arthur('A bit of the coupling sticks out. The passengers have been told it’s a feature. They took it well.') },
  'pattern-drawer-pulls': { 'sticks-out': bex('There’s a bit sticking out of this one. It’s just where your thumb goes. I’d have put one there.') },
  // The fifth piece and the sixth.
  'lens-gear': {
    'snapped': ida('That one went, along the layers. I’ve bound it up with string. It’ll hold. I did the sums twice.'),
    'sticks-out': ida('There’s a corner sticking out. Leave it. In twenty years I’ll want to know which bit was yours.'),
  },
}

/** Once the props are off. */
export const propsOff: Line[] = [tell('You peel off the props. They come away in one long strip. Nobody ever tells you that’s the best bit.')]

/** What you see when the last gear goes round the wrong way, by board. It works like that, so you can leave it. */
export const goesBackwards: Record<string, Line> = {
  'belt-roller': tell('The belt runs backwards. The test sandwich comes home.'),
  'dome-wheel': tell('You push the dome one way and it goes the other. The sky’s still all there.'),
  'clothes-airer': tell('You pull down, and the airer goes up. You could get used to it.'),
  'second-tune': tell('It plays from the end to the beginning. It sounds like somebody tidying up.'),
  'sluice-handle': tell('You wind it open and it shuts. The ducks look at the gate, and then at you.'),
  'butter-churn': tell('It churns the other way round. Butter has never minded.'),
  'ferry-winder': tell('You wind the ferry in, and it goes out. It’s only eleven yards.'),
  'loom': tell('It weaves from the end to the start. Some people read books like that.'),
  'mill-wheel': tell('The wheel goes round backwards. It looks as if it’s putting the water back.'),
  'ski-lift-gate': tell('Step on, and the gate shuts. Step off, and it opens. It’s nearly manners.'),
  'cable-car': tell('The one at the top comes down, and the one at the bottom goes up. You wait for the difference.'),
  'shutter-handle': tell('Open is shut and shut is open. It’s a short dark and a long light, so it still says something.'),
  'lens-gear': tell('The light would go round the other way. No boat would ever know. Ida would.'),
}
