import type { Kind, Wish } from '../../games/bonfire-night'
import type { Who } from '../../rules/types'
import type { Line } from '../types'
import { KINDS } from '../../games/bonfire-night'
import { voice } from '../say'

/** The seven kinds of firework, and what five people would like done with them. */

export interface KindWords {
  /** On its button. */
  name: string
  /** In the middle of a sentence. */
  a: string
  /** When there are two of them. */
  both: string
  /** What it says on the side, read out by Noor. */
  label: string
}

export const fireworks: Record<Kind, KindWords> = {
  fountain: { name: 'Fountain', a: 'a fountain', both: 'both fountains', label: 'Golden Fountain. “Like a tap, only up.” I’ve checked. It is.' },
  wheel: { name: 'Wheel', a: 'a Catherine wheel', both: 'both Catherine wheels', label: 'Catherine Wheel. “Goes round and round.” It’s nailed to a post. I did the nail.' },
  candle: { name: 'Candle', a: 'a Roman candle', both: 'both Roman candles', label: 'Roman Candle. “Six stars, one at a time.” It takes turns. I approve of it.' },
  rocket: { name: 'Rocket', a: 'a rocket', both: 'both rockets', label: 'Rocket. “Up, and then everywhere.” I’ve been on to them about “everywhere”.' },
  willow: { name: 'Willow', a: 'a weeping willow', both: 'both weeping willows', label: 'Weeping Willow. “Comes down very slowly.” It’s no trouble at all, that one.' },
  crackler: { name: 'Crackler', a: 'a crackler', both: 'both cracklers', label: 'Crackler. “Sounds like popcorn.” Kit has asked. It isn’t. I’ve had to write that on it.' },
  whistler: { name: 'Whistler', a: 'the whistler', both: 'both whistlers', label: 'Whistler. “Whistles.” That’s everything it says. That’s everything it does.' },
}

/** With a capital, for the beginning of one. */
export const capital = (words: string): string => `${words[0]!.toUpperCase()}${words.slice(1)}`

/** What they say when you ask them. */
export function wishWords(wish: Wish): Line {
  const say = voice(wish.who)
  switch (wish.wants) {
    case 'first': return say(`Would you start with ${fireworks[wish.kind].a}, dear? It’s a quiet one. It gives the ducks time to go in.`)
    case 'last': return say(`${capital(fireworks[wish.kind].a)} to finish, if I may. One likes to be seen home by something.`)
    case 'early': return say(`I’m allowed to stay up for five. Then it’s bed. Can there be ${fireworks[wish.kind].a} in the first five?`)
    case 'late': return say(`I’m not here yet. I’ve come early to say I’ll be late. ${capital(fireworks[wish.kind].a)} in the last five?`)
    case 'number-four': return say(`${capital(fireworks[wish.kind].a)} at number four. Number one goes past about then, and she never gets to see any.`)
    case 'before': return say(`${capital(fireworks[wish.kind].a)} before ${fireworks[wish.then].a}, love. I’m no good with surprises. I like to know which.`)
    case 'never-two': return say('Never two of the same in a row, please. I’m announcing them. I’d sound like an echo.')
    case 'together': return say(`${capital(fireworks[wish.kind].both)}, one straight after the other. They came in the same box. I’m guessing.`)
    case 'after-whistler': return say(`Everybody looks UP for the whistler! So put ${fireworks[wish.kind].a} straight AFTER it! While they’re LOOKING!`)
    case 'whistler-middle': return say('Nobody ever asks for the whistler. I’m asking. Five or six. Right in the middle, where it can’t be missed.')
  }
}

/** When it is where they wanted it. */
export const thanks: Partial<Record<Who, string>> = {
  Joyce: 'That’s lovely, dear. I’ll pop down and tell the ducks.',
  Fitz: 'That is exactly how I should like to be seen home.',
  Wren: 'YES. I’m going to look at it so hard. I’m not going to blink. I’ve been practising.',
  Tomasz: 'Perfect! I’ll run. I’d have run anyway. But now I’ll know what for.',
  Len: 'Ta. I’ll tell her it’s from you. She’ll not say anything. She’ll ding.',
  Bex: 'Lovely. Now I know when to look, and when to look at my shoes.',
  Arthur: 'Thank you. I can announce that. I’ve started already. Did you hear me?',
  Pat: 'Side by side. Look at them. I’ll say nothing. I’m that pleased.',
  Mags: 'THAT’S it! They won’t know what HIT them! Nothing WILL hit them! Noor’s been ROUND!',
  Dov: 'Right in the middle. It’ll be ever so proud. You won’t be able to tell.',
}

/** As it goes up, from whoever had asked for it. */
export const theirs: Partial<Record<Who, string>> = {
  Joyce: 'There, and not one duck put out. That’s how you begin a thing, dear.',
  Fitz: 'And there it is. Good night, good night. I may go home by way of the marrow and tell her.',
  Wren: 'That’s MINE! I asked for that one! It’s the best one! I can go to bed now! I’m not going to!',
  Tomasz: 'I’m HERE! I made it! Is that it? That’s it! I’ve never been in time for one before!',
  Len: 'There she goes past, look. Slowed right down for it. I’m stood here, so I don’t know who’s driving.',
  Bex: 'And I knew that was coming, and I looked right at it. Oh, love. I’ve been missing all of that.',
  Arthur: 'Nine, and no two alike together. I haven’t repeated myself once. I shall be hoarse. It was worth it.',
  Pat: 'And its twin! Two of them! It’s like when both halves of a jigsaw turn up in the one bag.',
  Mags: 'EVERY HEAD WAS UP! Every one! I TOLD you! That’s not fireworks, that’s SEAMANSHIP!',
  Dov: 'Shh. Listen to that. Look at everybody looking. That’s its night, that is. I might buy one.',
}

/** Every one that anybody might ask for, for `check` to read. */
function everyWish(): Line[] {
  const kinds = KINDS.filter(kind => kind !== 'whistler')
  const about = (who: Who, wants: 'first' | 'last' | 'early' | 'late' | 'number-four' | 'together' | 'after-whistler') => kinds.map(kind => wishWords({ who, wants, kind }))
  return [
    ...about('Joyce', 'first'),
    ...about('Fitz', 'last'),
    ...about('Wren', 'early'),
    ...about('Tomasz', 'late'),
    ...about('Len', 'number-four'),
    ...about('Pat', 'together'),
    ...about('Mags', 'after-whistler'),
    ...kinds.flatMap(kind => kinds.filter(then => then !== kind).map(then => wishWords({ who: 'Bex', wants: 'before', kind, then }))),
    wishWords({ who: 'Arthur', wants: 'never-two' }),
    wishWords({ who: 'Dov', wants: 'whistler-middle' }),
  ]
}
const allOf = (says: Partial<Record<Who, string>>): Line[] => Object.entries(says).map(([who, words]) => ({ who: who as Who, words }))

export const bonfireWishes: Record<string, readonly Line[]> = {
  wishes: everyWish(),
  thanks: allOf(thanks),
  theirs: allOf(theirs),
  labels: KINDS.map(kind => voice('Noor')(fireworks[kind].label)),
}
