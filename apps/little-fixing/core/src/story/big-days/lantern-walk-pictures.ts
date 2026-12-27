import type { Line } from '../types'
import { voice } from '../say'

const wren = voice('Wren')
const arthur = voice('Arthur')
const marta = voice('Marta')
const len = voice('Len')
const joyce = voice('Joyce')
const fitz = voice('Fitz')
const dev = voice('Dev')
const bex = voice('Bex')
const tomasz = voice('Tomasz')

/** What Wren says about each picture in her folder, by `picture-` and its id. */
const folder: Record<string, readonly Line[]> = {
  'picture-moon': [wren('The moon. I did it from life. It kept moving.')],
  'picture-star': [wren('A star. It’s got more points than you need. I had some left over.')],
  'picture-boat': [wren('The red boat. I’ve left out the soup.')],
  'picture-house': [wren('My house. You can’t see me. I’m behind the door, about to go boo.')],
  'picture-cat': [wren('The cat. He was asked nicely, and he looked away. So that’s the back of him.')],
  'picture-tree': [wren('A tree. It’s the one with the good branch.')],
  'picture-mushroom': [wren('A mushroom. You can’t eat this one either.')],
  'picture-fish': [wren('A fish. He’s just remembered something.')],
  'picture-lighthouse': [wren('The lighthouse. I’ve done it switched on. It’s my folder, so I’m allowed.')],
  'picture-owl': [wren('An owl. He knows what you did. He isn’t cross.')],
  'picture-mug': [wren('A mug of tea. The steam was the hard bit. That’s my fourth steam.')],
  'picture-heart': [wren('A heart. Kit says it’s soppy. Kit asked if there was a spare one.')],
  'picture-bee': [wren('A bee. Joyce counted the legs for me. I’d been generous.')],
  'picture-pumpkin': [wren('A pumpkin, with a face. I had to promise Fitz it isn’t her.')],
  'picture-tram': [wren('The tram. Len looked at it for a long time. He says I’ve got the wheels.')],
  'picture-anchor': [wren('An anchor. It’s good for holding the page down.')],
  'picture-sunset': [wren('A sunset. The other way up it’s a fried egg. So don’t.')],
  'picture-snowflake': [wren('A snowflake. They’re all different. That’s one of them done.')],
  'picture-marrow': [wren('Fitz’s marrow. Fitz put this one in. I hadn’t asked.')],
  'picture-gulls': [wren('Gulls. That’s how you do gulls. You just tick them.')],
}

/** Everything that is said over your shoulder while you are at the bench. */
export const lanternPictures: Record<string, readonly Line[]> = {
  ...folder,
  empty: [wren('Nothing on it at all. It’s the best one in here, if you ask me. It could be anything.')],
  yours: [wren('That’s yours, from a minute ago. I kept it safe.')],
  lastYears: [wren('Last year’s. I’ve had it flat, under a dictionary.')],
  // It has a picture on it, and it came out of the folder, or it did not.
  known: [wren('It’s out of my folder! I’d know it anywhere! Look at it! It’s ALIVE!')],
  guesses: [
    fitz('A marrow. Unmistakable. You’ve caught her good side.'),
    joyce('Oh, that’s him exactly, dear. Whoever he is.'),
    marta('It’s lovely. Don’t tell me what it is. I want to be wrong about it for a bit.'),
    dev('I know what that is. I see it most nights, at about four in the morning.'),
    len('That’s a tram, that is. No? Well. It’s on its way to being one.'),
    bex('I can see that from all the way over here, love, and I haven’t got my glasses.'),
    arthur('The picture now showing is a picture. We’ll bring you more on that as we have it.'),
  ],
  tooBright: [
    marta('There’s nothing on it, and I can see my own feet. I’d not seen them since five.'),
    fitz('One could bring on tomatoes under that.'),
    joyce('That’s a good strong light, dear. Somebody’ll be glad of it. Something with wings, I should think.'),
  ],
  tooDark: [
    dev('Is it on? I know a dark night when I see one, and that’s one.'),
    wren('It’s very private. I like it. You have to believe in it.'),
    tomasz('Is this one switched on? No, no, I see it. I see it! What am I looking at?'),
  ],
}
