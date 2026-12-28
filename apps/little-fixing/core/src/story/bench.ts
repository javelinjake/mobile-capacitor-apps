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
    'That’s not just mended, that’s done properly. I’m going to stand here and be proud of it.',
    'You can’t see where it was ever broken. I’ve looked. I’m still looking.',
    'Nan would like that. She’d say “hm”. You’d have to know her. It’s a very good “hm”.',
    'I was going to help. There’s nothing left to help with. I’ll put the kettle on at it.',
    'I’ve told three people it was my idea to give you the room. It was my best idea.',
    'That’s one I’ll be showing people. “Look at that,” I’ll say, and they’ll have to.',
    'It’s so good I’ve forgiven it for breaking.',
    'You’ve made the rest of the house look a bit tired. I know how it feels.',
  ],
  'Len': [
    'That’s tidy work, that is. I did say I wouldn’t say it twice.',
    'Look at that. Runs like a tram on a Sunday. No, better. Sundays we’re short.',
    'That’s gone in smoother than any stop of mine. I’m not jealous. I’m a bit jealous.',
  ],
  'Pat': [
    'Now that’s neat. I shall have to tell somebody, and you know I don’t tell people things.',
    'Not a wobble in it. I’ll have to find something else to talk about.',
    'I’ve sent a lot of things back in my time, and that’s not one of them.',
    'That’s good enough to post. I don’t say that about everything I post.',
    'If anybody asks who did it, I’ll say you. If nobody asks, I’ll say you a bit louder.',
  ],
  'Wren': [
    'It’s PERFECT. I checked it with my screwdriver. I didn’t undo anything.',
    'It’s so good I can’t see how to take it apart. I’ll keep trying.',
    'TEN out of ten. I took one off for it being finished, and then I put it back on.',
    'I’m going to draw it. I’ll need a ruler. I’ve never needed a ruler before.',
  ],
  'Marta': [
    'It’s just right. Nothing’s ever just right. Give me a second.',
    'You did that in one go? I’ve not done anything in one go for seven years.',
  ],
  'Dev': [
    'That’s beautiful, that is. I’d say more, but I’ve only just got up. Or I’m just off to bed.',
    'That’s so neat it’s woken me up. I’ll be up for hours now. I was up for hours anyway.',
    'I’d know that was yours in the dark. I’m usually looking at things in the dark.',
    'I look at edges all night, and I’ve not seen one as straight as that.',
  ],
  'Mrs Lall': [
    'It is exact. I had forgotten that things could be. I am quite put out.',
    'I have been over it with my good glasses. There is nothing to be said, and I had come to say it.',
  ],
  'Sunita': [
    'Oh, that’s lovely work, love. That’s a second biscuit, that is.',
    'Ooh, that’s gone in like butter, love. I’m going to put butter on something, now.',
    'It’s too good for in here, that. I shall have to get the rest of the place done to match.',
    'I’d frame that, love, if it wasn’t holding something up.',
  ],
  'Noor': [
    'I have no notes. I always have notes. I shall file a blank page.',
    'It passes everything. I made up two more tests, and it passed those.',
    'I measured it three times, and it was the same three times. I’ve stopped now. I’m nearly sure I’ve stopped.',
    'There’s a box on the form for “Remarks”. I’ve just drawn a small sun in it.',
    'It’s regulation. It’s so regulation that I’m thinking of changing the regulation to match.',
    'I’ve given it a certificate. It’s the first one I’ve given to a thing. I shook its hand, a bit.',
  ],
  'Mags': [
    'Fits like the sea fits the harbour! Look at that! Not a gap! Well, a small one! For boats!',
    'That’s SHIPSHAPE! I’ve been on ships that weren’t! I’ve been on ships that weren’t SHIPS!',
    'Not a rattle! I’ve had my ear to it! I had to take my hat off! I NEVER take my hat off!',
    'If you’d built the pier, it’d still have both ends! It HAS got both ends! You know what I mean!',
    'I’d go to sea in that! It’d have to be bigger! And float! But I WOULD!',
    'I hit it with a spanner, and it sounded like a BELL! I’ll do it again! BONG! Lovely!',
  ],
  'Dov': [
    'That’s good work. I’d charge double for that. Don’t tell anyone. No, do. Tell everyone.',
    'You see this? I’d sell this. I’d put it in the window. I’d put me in the window, next to it.',
  ],
  'Kit': [
    'That’s properly neat. I do neat as well, sometimes. Mostly on Tuesdays.',
    'That’s better than the one it came with. The gull’s seen it. He’s gone very quiet.',
    'So that’s perfect. It’s basically showing off, and it’s not even alive.',
    'I touched it, and I’ve got chip hands, and it’s still perfect.',
  ],
  'Fitz': [
    'Exquisite. I showed the marrow. She said nothing, which from her is a great deal.',
    'A perfect piece of work. I wept a little. I had an onion with me, but it was mostly the work.',
    'One sees such finish on a pea, now and then, and one doesn’t dare to pick it.',
    'I should like it entered for something. I shall write to the committee. I am the committee.',
  ],
  'Joyce': [
    'That’s as neat as a honeycomb. I don’t often say that about people.',
    'Well, dear, the bees came out to look at it, and they’ve gone back in to try harder.',
    'My mother would have turned it over to look at the back, dear. The back’s lovely too.',
    'That’s a job done once, dear. Most jobs I’ve met were done three times, and leaned on.',
  ],
  'Arthur': [
    'Attention please. This is excellent. That is the end of the announcement.',
    'We are pleased to announce that there is nothing to apologise for.',
    'The workmanship now arriving is first class. Second class has been taken off.',
    'This is a repair for everywhere. It calls at neat, very neat, and perfect.',
    'Would all passengers please look at this. Thank you. You may now go about your day.',
    'I had prepared a statement about delays. I have had to put it back in the drawer.',
  ],
  'Tomasz': [
    'It’s perfect, and it’s on time. I didn’t know you could have both.',
    'I came to say it’s perfect. I meant to say it an hour ago. It was perfect then as well.',
    'I’ve looked at it so long that I’ve missed something. I don’t know what yet. It was worth it.',
    'I’d set my watch by that, if it told the time. I’d still be late, but I’d trust it.',
  ],
  'Ines': [
    'That’s the best work I’ve seen, and I’ve been to quite a lot of places.',
    'In one place I stayed, they’d have rung a bell for that. I’ve no idea where I’d get a bell.',
  ],
  'Olwen': [
    'Ladies and gentlemen, THAT is how it’s done! Nobody’s here? I’m telling them anyway!',
    'All my years in the business, and I’ve never seen one go in like that. Sweet as a nut.',
    'I’d put that on a poster. ROLL UP. SEE IT FIT. FITS EVERY TIME.',
    'I had a man once who could catch a plate on his nose, and even HE never landed one like that!',
    'Take a bow! Go on! I’ll do it for you! There! The planks felt that!',
    'If I’d still got a drum, I’d roll it! I’ve got a bucket! Listen!',
  ],
  'Mr Cole': [
    'I’ve looked for the flaw. There isn’t one. I don’t know what to do with my face.',
    'It’s flawless. I’ve had to go and stand somewhere bleak until it wore off.',
    'I tried to find it disappointing. I gave it all afternoon. I’m sorry. It’s wonderful.',
    'It’ll outlast us all, that. I say that to everybody, but this time I was smiling.',
  ],
  'Ida': [
    'That’s right. I don’t say that often. I’ve just said it.',
    'Good. I’d have done it that way. I did do it that way, once.',
    'Not hurried, that. You can always tell. I can, anyway.',
    'I’ve had my glass on it. It’s as clean as a clear night.',
    'I’d have kept that one in the drawer with the good pencils.',
    'There. That’s all there is to it. It took me forty years to do it like that.',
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
