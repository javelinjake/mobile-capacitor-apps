import type { SkillId, Who } from '../rules/types'
import type { Line } from './types'
import { chapterNeat } from './chapters'
import { tell, voice } from './say'
import { isOrAre } from './told'
import { villageNeat } from './villages'

/** What is said about the bench: what teaches you each skill, a job done neatly, and what comes of a first layer. */

const dov = voice('Dov')
const pat = voice('Pat')
const joyce = voice('Joyce')
const cole = voice('Mr Cole')
const arthur = voice('Arthur')
const tomasz = voice('Tomasz')

/** Three lines the first time a job asks for each, wherever you are: it is what they told you, and not where they are. */
export const teaches: Record<SkillId, Line[]> = {
  fit: [
    dov('Print it the same size as the hole and it won’t go in. I’ll tell you that one for nothing.'),
    dov('So leave some room. A bit if it stays on, more if it comes off, and more again if it turns.'),
    dov('Not sure? Print a ring and try it. One print of plastic, that costs. I’d charge you two.'),
  ],
  layer: [
    pat('I saw one of these start, through your window. I was passing. It’s all in the first line.'),
    pat('Hold to bring the nozzle down. Let go, and it comes up. You want the line flat, like an envelope.'),
    pat('If it won’t stick, start another. Or do the corners first. Nobody ever rushed a corner.'),
  ],
  plate: [
    joyce('Bees never leave a gap in a frame. One trip, everything in, and nothing wasted.'),
    joyce('Your printer can do the same. Put on as many as will go, and start them all together.'),
    joyce('If it’s a puzzle, it’ll fill itself. It won’t be as neat as a bee. Nothing is.'),
  ],
  way: [
    cole('A print is a stack of thin layers. Pull along them and it holds. Pull them apart, and, well.'),
    cole('So look which way it gets pulled, and lay it down to suit. I wish somebody had told me that.'),
    cole('If a bit hangs over nothing, it needs props. One way never does. There’s always one. It’s a comfort.'),
  ],
  shape: [
    arthur('Attention please. There is no hole to measure. The old part has left, and taken its size with it.'),
    arthur('You will have to draw it. There may be half of it, or a photograph, or a drawing with a number gone.'),
    arthur('Hold it up to the gap as often as you like. It will say how many squares are wrong. Not which.'),
  ],
  gears: [
    tomasz('Two gears that touch turn opposite ways. Add another, and you’re back where you started.'),
    tomasz('Three in a ring won’t turn at all. They all wait for each other, like people at a door.'),
    tomasz('So go from the one that turns to the one that should. Then turn it, and see who’s stuck.'),
  ],
}

/** The line at the bottom, for a job with something still to settle before it prints. `carry` is "the catch". */
export const settleIt: Record<SkillId, (carry: string) => string> = {
  fit: carry => `Decide how much room ${carry} ${isOrAre(carry) === 'are' ? 'need' : 'needs'}`,
  layer: carry => `Print ${carry}`,
  plate: carry => `Fill the plate with ${carry}`,
  way: carry => `Decide which way up to print ${carry}`,
  shape: carry => `Draw ${carry}`,
  gears: carry => `Work out how ${carry} ${isOrAre(carry) === 'are' ? 'turn' : 'turns'}`,
}

/** From whoever it was for, when the plastic and everything at the bench was right. A different one each time. */
export const neatWords: Record<Who, readonly string[]> = {
  'Bex': [
    'That’s not just mended, that’s done properly. I’m going to stand here and open and shut it.',
    'You can’t see where it was ever broken. I’ve looked. I’m still looking.',
  ],
  'Len': ['That’s tidy work, that is. I did say I wouldn’t say it twice.'],
  'Pat': [
    'Now that’s neat. I shall have to tell somebody, and you know I don’t tell people things.',
    'Not a wobble in it. I’ll have to find something else to talk about.',
  ],
  'Wren': [
    'It’s PERFECT. I checked it with my screwdriver. I didn’t undo anything.',
    'It’s so good I can’t see how to take it apart. I’ll keep trying.',
  ],
  'Marta': ['It’s just right. Nothing’s ever just right. Give me a second.'],
  'Dev': ['That’s beautiful, that is. I’d say more, but I’ve only just got up. Or I’m just off to bed.'],
  'Mrs Lall': ['It is exact. I had forgotten that things could be. I am quite put out.'],
  'Sunita': ['Oh, that’s lovely work, love. That’s a second biscuit, that is.'],
  'Noor': [
    'I have no notes. I always have notes. I shall file a blank page.',
    'It passes everything. I made up two more tests, and it passed those.',
  ],
  'Mags': ['Fits like the sea fits the harbour! Look at that! Not a gap! Well, a small one! For boats!'],
  'Dov': ['That’s good work. I’d charge double for that. Don’t tell anyone. No, do. Tell everyone.'],
  'Kit': [
    'That’s properly neat. I do neat as well, sometimes. Mostly on Tuesdays.',
    'That’s better than the one it came with. The gull’s seen it. He’s gone very quiet.',
  ],
  'Fitz': [
    'Exquisite. I showed the marrow. She said nothing, which from her is a great deal.',
    'A perfect piece of work. I wept a little. I had an onion with me, but it was mostly the work.',
  ],
  'Joyce': ['That’s as neat as a honeycomb. I don’t often say that about people.'],
  'Arthur': [
    'Attention please. This is excellent. That is the end of the announcement.',
    'We are pleased to announce that there is nothing to apologise for.',
  ],
  'Tomasz': ['It’s perfect, and it’s on time. I didn’t know you could have both.'],
  'Ines': ['That’s the best work I’ve seen, and I’ve been to quite a lot of places.'],
  'Olwen': [
    'Ladies and gentlemen, THAT is how it’s done! Nobody’s here? I’m telling them anyway!',
    'All my years in the business, and I’ve never seen one go in like that. Sweet as a nut.',
    'I’d put that on a poster. ROLL UP. SEE IT FIT. FITS EVERY TIME.',
  ],
  'Mr Cole': ['I’ve looked for the flaw. There isn’t one. I don’t know what to do with my face.'],
  'Ida': [
    'That’s right. I don’t say that often. I’ve just said it.',
    'Good. I’d have done it that way. I did do it that way, once.',
  ],
  ...villageNeat,
  ...chapterNeat,
}

/** From somebody you have not met, who only writes notes. */
export const neatNote: Line[] = [tell('There’s a toffee with it. You must have done something right.')]

/** To somebody who tells you that you are making a thing again, though it works. */
export const doingItAgain: readonly string[] = [
  'You’re doing it again? There was nothing wrong with it. Well. There was a bit.',
  'Another go at it? I won’t say no. I’ll put the first one in the drawer with the others.',
]

/** The first layer never took. */
export const nest: Line[] = [
  tell('It comes up off the bed and goes round and round. That’s not a part. That’s a nest.'),
  tell('The plastic’s gone, but the job hasn’t. Have another go.'),
]

export const ringPrinted: Line[] = [tell('A little ring, to try. Cross off what’s a long way out.')]
/** Why there is no ring to be had, for the page to say beside the button. */
export const noRing = {
  'no-plastic': 'There’s no plastic left for a ring.',
  'late': 'Too late for a ring now. Try in the morning.',
} satisfies Record<string, string>
