import type { Kind } from '../../games/bonfire-night'
import type { Line } from '../types'
import { tell, voice } from '../say'

const [noor, kit, mags, wren, marta, joyce, fitz, bex, len, pat, dev, dov, ines, olwen, cole, sunita, lall, arthur] = [
  voice('Noor'),
  voice('Kit'),
  voice('Mags'),
  voice('Wren'),
  voice('Marta'),
  voice('Joyce'),
  voice('Fitz'),
  voice('Bex'),
  voice('Len'),
  voice('Pat'),
  voice('Dev'),
  voice('Dov'),
  voice('Ines'),
  voice('Olwen'),
  voice('Mr Cole'),
  voice('Sunita'),
  voice('Mrs Lall'),
  voice('Arthur'),
] as const

/** What gets said as each kind goes up. Three of each, so that two of a kind are never met with the same words. */
export const asItGoes: Record<Kind, readonly Line[]> = {
  fountain: [
    marta('It’s like somebody left a tap on in heaven. Don’t tell Len. He’ll want to know the washer size.'),
    sunita('Oh, that’s pretty. That’s like when you open the oven, love, and it’s worked.'),
    kit('It’s basically a chip fryer. In a good way. In the best way. I’m having a moment.'),
  ],
  wheel: [
    cole('It goes round. It comes back to where it was. It appears to be enjoying itself. I’ve no idea how.'),
    len('Best bearing on the quay, that. No squeal. You want to listen to that. That’s a bearing.'),
    olwen('ROUND she goes! That’s the only one of them that’s ever done a day’s work on a PIER!'),
  ],
  candle: [
    lall('One, and then one, and then one. It keeps beautiful time. I could give it lessons, but I’d only spoil it.'),
    dev('Each one waits for the last one to go out. I’d like to be on nights with somebody like that.'),
    wren('It’s doing them in COLOURS. I’m guessing the next one. Green. It was red. Green. It was blue.'),
  ],
  rocket: [
    mags('GO ON! Go ON, my beauty! Higher! That’s HIGHER than the lighthouse! Don’t tell the lighthouse!'),
    ines('I saw that in the water before I saw it in the sky. I don’t know which one to write down.'),
    pat('That one’s got past the dome! I’ve been trying to get past that dome for thirty years, with a parcel!'),
  ],
  willow: [
    joyce('It’s in no hurry, is it, dear? Look at it. It’s got the whole sky, and it’s coming down to see us.'),
    bex('All the way down to the sea, and not a sound out of anybody. You can’t get that with a shop.'),
    fitz('That is a tree. For about as long as one can hold a breath, that is a real tree.'),
  ],
  crackler: [
    kit('I’m not saying anything. I’m only saying that if it did turn out to be popcorn, I’ve brought salt.'),
    marta('That’s the noise my brain makes at the end of a school run. It’s much nicer with the lights on.'),
    dov('How many was that? Three hundred bangs? For one ticket? I’d have sold those separately.'),
  ],
  whistler: [
    tell('It goes up, whistling. Everybody looks. It goes on whistling. Everybody looks at each other.'),
    tell('It whistles all the way up, and stops, and that’s the end of that. Somebody claps. It’s Dov.'),
    arthur('That was the whistler. It has now departed. We don’t have any information about where.'),
  ],
}

/** Said over the box, when it all begins and when it is all over. */
export const bonfireShow: Record<string, readonly Line[]> = {
  ...Object.fromEntries(Object.entries(asItGoes).map(([kind, lines]) => [`up-${kind}`, lines])),
  kitHelps: [
    kit('There’s a few gaps, so I’ve basically shut my eyes and put the rest in. I think that’s called a finale.'),
  ],
  ready: [
    noor('Stand behind the rope, please. It’s a line I’ve drawn. Stand behind the idea of a rope.'),
  ],
  dark: [
    tell('And then it’s dark. Nobody moves, in case there’s one more. There’s only the sea, and all the stars again.'),
  ],
  hat: [
    kit('Wait. WAIT. Not with the hat on. It’s a really good hat. I’m basically rescuing it.'),
    mags('HOLD IT! Don’t light him yet! That’s a better hat than MINE! Give it HERE!'),
    dov('Sorry. Sorry, everybody. Could I just. The hat. There we are. It seemed a waste. It was in my size.'),
    joyce('One moment, dears. He won’t be needing this where he’s going, and the scarecrow’s got a birthday coming.'),
  ],
  hatBack: [
    fitz('One moment. He has worn it very well, and I’ll just have it back now, before it gets warm.'),
  ],
  fire: [
    tell('Then Noor lights the bonfire, with one match, and a form. Everybody takes a step nearer, and goes orange.'),
  ],
}
