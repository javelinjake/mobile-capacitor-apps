import type { Help, Measure, Sizes } from '../../games/marrow-show'
import type { Who } from '../../rules/types'
import type { Line } from '../types'
import { tell, voice } from '../say'

/** What is said along the table at the Marrow Show: ten people who would like it known that it is all marrow, and what became of that. */

const joyce = voice('Joyce')
const kit = voice('Kit')
const len = voice('Len')
const sunita = voice('Sunita')
const wren = voice('Wren')
const lall = voice('Mrs Lall')
const dov = voice('Dov')

/** Whoever might have a marrow in it. */
export type Grower = Extract<Who, 'Fitz' | 'Pat' | 'Noor' | 'Bex' | 'Dov' | 'Wren' | 'Kit' | 'Sunita' | 'Len' | 'Mrs Lall'>
/** Whoever has it in them to give one a bit of help. */
export type Helper = Extract<Grower, 'Dov' | 'Wren' | 'Kit' | 'Sunita' | 'Len' | 'Mrs Lall'>

/** What is on the card in front of it, which has to fit on a card, and what is said as you get to it. All of them sound like that, every year, whatever is in it. */
export const growers: Record<Grower, { card: string, says: Line }> = {
  'Fitz': { card: 'HERSELF', says: voice('Fitz')('She’s ready. She’s had a wash, and a poem. Kindly warm your hands.') },
  'Pat': { card: 'DOORSTOP', says: voice('Pat')('I’m not bothered. It holds the shed door open. It’s a very good door.') },
  'Noor': { card: 'EXHIBIT A', says: voice('Noor')('It has been grown in accordance with everything. You may touch it. I’ve filled in the touching.') },
  'Bex': { card: 'BRIAN', says: voice('Bex')('That’s Brian. I only planted a courgette, love, and then I went to my sister’s.') },
  'Dov': { card: 'AS SEEN', says: dov('All marrow, that. Every inch of it. I’d put it in writing, only I’ve got a bad wrist.') },
  'Wren': { card: 'GIANT', says: wren('It’s ALL real! Nobody SAID it wasn’t! Why are you looking at it with your FACE?') },
  'Kit': { card: 'MARROW 2', says: kit('It’s basically a marrow. That’s basically all I’ve got to say about it. Why, what have you heard?') },
  'Sunita': { card: 'DUMPLING', says: sunita('He’s a good size, isn’t he, love? Don’t press him. He’s just had his lunch.') },
  'Len': { card: 'THE 14.05', says: len('That’s how long it is. It’s always been that long. It was that long when I got here.') },
  'Mrs Lall': { card: 'MY NEPHEW', says: lall('It takes after my side of the family. We have all been firmly built.') },
}

/** As you start. */
export const startWords = tell('Six marrows, on an ironed cloth. Behind them, everybody is looking at the sky. It’s a very ordinary sky.')

export const joyceSays = {
  /** The only thing there is to know about marrows. */
  rule: joyce('Every marrow I’ve met is three times as long as its middle, and half its middle at the stalk.'),
  /** About one you have measured all of. She does the sum, and leaves the rest to you. */
  sums: ({ length, middle }: Pick<Sizes, 'length' | 'middle'>) => joyce(`Three of that middle is ${length}. Two of that stalk end is ${middle}. I’ll say no more than that.`),
  order: joyce('Add its three numbers up, and that’s how big it is. Red for the biggest, then blue, then yellow.'),
  whether: joyce('You needn’t say. You could say. I’ve run this for thirty years, and I’ve done both.'),
}

export const measuredWords: Record<Measure, (mm: number) => Line> = {
  length: mm => tell(`${mm}, from one end to the other.`),
  middle: mm => tell(`${mm}, across the middle.`),
  stalk: mm => tell(`${mm}, at the stalk end.`),
}
export const allThreeWords = (mm: number) => tell(`That’s all three. ${mm}, added up.`)

export const markWords = {
  on: tell('You put a question mark by it in your notebook. It’s a very small one, in pencil.'),
  off: tell('You rub the question mark out. It’s still there a bit. You blow on it.'),
}

/** Putting the red, the blue and the yellow by whichever ones you like. Nothing has a pin in it yet. */
export const placedWords: readonly ((who: Who) => Line)[] = [
  who => tell(`You put the red one by ${who}’s. ${who} looks very surprised, and has been practising it.`),
  who => tell(who === 'Fitz' ? 'You put the blue one by Fitz’s. Fitz nods, very slowly. It’s like meeting an old friend.' : `You put the blue one by ${who}’s. Everybody says “ooh”, but a bit lower.`),
  who => tell(`You put the yellow one by ${who}’s. Somebody says yellow’s the one they’d have wanted.`),
]
export const rosetteWords = {
  off: tell('You pick it up again. Somebody puts their face back how it was.'),
  full: joyce('There’s only the three, I’m afraid. Pick one of them up again, if you’ve had a thought.'),
}

/** Every year, whatever you do. */
export const whereFitzCame: Record<'first' | 'second' | 'third' | 'nowhere', Line> = {
  second: tell('Red, blue, yellow. Fitz is second. He shuts his eyes, and opens them. He’s still second.'),
  first: tell('Fitz has the red one. He holds it up to the light, and swaps it for the blue. “It wasn’t me.” He’s second.'),
  third: tell('Fitz has the yellow one. Whoever has the blue says yellow goes better with their hat. Fitz is second.'),
  nowhere: tell('Nothing for Fitz. Whoever has the blue one stops to tie a lace. “Hold this.” Nobody asks for it back.'),
}

/** What they say about it when you have told everybody. Nobody has ever been less sorry. */
export const saidWords: Record<Helper, Line> = {
  'Dov': dov('That’s not a cork. That’s an extension. It was in the small print. The small print’s on the cork.'),
  'Wren': wren('There was a HOLE in it! A SNAIL did it! So I filled it in! You’re meant to MEND things!'),
  'Kit': kit('It’s a sleeve. I printed it. The marrow looked cold. It’s basically a jumper.'),
  'Sunita': sunita('It’s icing, love. I don’t know I’m doing it. I once iced a bannister.'),
  'Len': len('That’s a coupling, that is. Everything long’s got a coupling. Fair enough. I’ll uncouple it.'),
  'Mrs Lall': lall('It is a corset. At a certain age, one is allowed a corset. I have said all I shall say.'),
}

/** And when you have not told a soul, round the back, by the water butt. */
export const quietWords: Record<Helper, Line> = {
  'Dov': dov('You saw the cork, and you never said. I owe you one. I’ve never said that before. It tickles.'),
  'Wren': wren('You KNEW! You knew, and you didn’t SAY! I’m going to do a real one next year! PROBABLY!'),
  'Kit': kit('You totally knew. And you didn’t say. That’s the nicest thing nobody’s ever said about me.'),
  'Sunita': sunita('You never said, love. Here, that’s the icing off it. There’s nothing wrong with the icing.'),
  'Len': len('You didn’t ring the bell on me. I’ll hold a tram for you, one day. Don’t tell anybody how long.'),
  'Mrs Lall': lall('I felt the callipers stop. I felt you think. And then I heard you not say it. Lovely manners.'),
}

/** With a rosette on it. */
export const poppedWords: Record<Help, (who: Who) => Line> = {
  bung: who => tell(`You pin a rosette on ${who}’s. There’s a pop, and the end goes over two sheds and into a pond.`),
  filler: who => tell(`You pin a rosette on ${who}’s, and the middle falls off. It’s on the grass, with a rosette in it.`),
  sleeve: who => tell(`You pin a rosette on ${who}’s, and the end comes off, like a sock. It’s got a rosette on its sock.`),
}

/** You said, and it was marrow. */
export const allMarrow = (who: Who) => tell(`Joyce cuts ${who}’s in half, to see. It’s marrow all the way through. Everybody has some, with butter.`)
/** You never noticed, and it never won anything. */
export const nobodySaw = (who: Who) => tell(`As they’re packing up, something falls off ${who}’s. ${who} stands on it, and looks at the sky.`)
/** All the right ones, in some other order. */
/** One of them had gone to somebody honest, with a smaller one than somebody else’s. */
export const movedOver = tell('Joyce looks at her sums, and moves a rosette along one. She says the wind did it. There’s no wind.')
export const movedAlong = tell('Joyce changes two of the rosettes over while nobody’s looking. She does it in bee gloves, so it takes a while.')

/** A year later, from the first of them to get to you. */
export const lastYearWords: Record<Helper, { said: Line, quiet: Line }> = {
  'Dov': {
    said: dov('You told them about the cork, last year. I’ve sold forty since. “As seen at the Marrow Show.”'),
    quiet: dov('You kept quiet, last year. So this one’s all marrow. I want you to know what that cost me.'),
  },
  'Wren': {
    said: wren('You TOLD on me last year! So this one’s REAL! It’s taken me since APRIL!'),
    quiet: wren('You didn’t tell on me last year! I told everybody that you didn’t tell! So now they all KNOW!'),
  },
  'Kit': {
    said: kit('You told them about the jumper, last year. People keep asking me for one. It’s basically a shop.'),
    quiet: kit('I told my mum you didn’t say anything, last year. She’s knitted you a marrow. It’s a good one.'),
  },
  'Sunita': {
    said: sunita('You told them it was icing, last year, love, and four of them wanted the recipe. So thank you.'),
    quiet: sunita('You never said a word, last year. I haven’t iced a thing since. One thing. Don’t lean on that.'),
  },
  'Len': {
    said: len('You put me right, last year. Dad would’ve. It’s a single carriage this time.'),
    quiet: len('You let me off, last year. I think about it at red lights. All marrow, this one.'),
  },
  'Mrs Lall': {
    said: lall('Last year you told everybody about the corset. I have never had so many visitors.'),
    quiet: lall('Last year you did not say. I have told everyone what it was you did not say. They were impressed.'),
  },
}

export const marrowLines: Record<string, readonly Line[]> = {
  growers: Object.values(growers).map(({ says }) => says),
  joyce: [joyceSays.rule, joyceSays.order, joyceSays.whether, joyceSays.sums({ length: 450, middle: 150 })],
  table: [startWords, ...Object.values(measuredWords).map(line => line(450)), allThreeWords(675), markWords.on, markWords.off],
  rosettes: [...placedWords.flatMap(line => [line('Mrs Lall'), line('Fitz')]), rosetteWords.off, rosetteWords.full],
  prizes: [...Object.values(whereFitzCame), movedAlong, movedOver, ...[...Object.values(poppedWords), allMarrow, nobodySaw].map(line => line('Mrs Lall'))],
  said: Object.values(saidWords),
  quiet: Object.values(quietWords),
  lastYear: Object.values(lastYearWords).flatMap(({ said, quiet }) => [said, quiet]),
}
