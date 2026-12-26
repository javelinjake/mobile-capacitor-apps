import type { Tub } from '../rules/beach'
import type { Line } from './types'
import { tell, voice } from './say'

/** Everything said about the beach: what is lying on it, what is on the back of each bit, and the 24 things that are not for melting. */

const dov = voice('Dov')
const capital = (words: string) => `${words[0]!.toUpperCase()}${words.slice(1)}`

interface BitWords {
  /** What you can see of it from above, which is not always enough to go by: "something round and white". */
  looks: string
  /** What it says on the back, or what it feels like. Always enough, and always true of the real thing. */
  turned: string
  /** What it was: "a shell". */
  is: string
}

export const bitWords: Record<string, BitWords> = {
  'blue-top': {
    looks: 'something round and blue',
    turned: 'A triangle with a 2 in it. That’s what most tops are made of, and it melts beautifully.',
    is: 'a bottle top',
  },
  'milk-top': {
    looks: 'something round and white',
    turned: 'A triangle with a 2 in it, and a date that’s been and gone. The date won’t melt. The top will.',
    is: 'a milk top',
  },
  'sauce-top': {
    looks: 'something red with a hinge',
    turned: 'A triangle with a 5 in it. It takes a bit more heat than a 2, and it still melts.',
    is: 'the top off some sauce',
  },
  'fizz-top': {
    looks: 'something round and orange',
    turned: 'A triangle with a 2 in it, and a ring to keep the fizz in. The fizz got out.',
    is: 'a bottle top',
  },
  'blue-rope': {
    looks: 'something long and blue',
    turned: 'Somebody’s melted the end into a blob, to stop it fraying. So that’s your answer. It melts.',
    is: 'a bit of rope',
  },
  'orange-net': {
    looks: 'something orange, in a tangle',
    turned: 'Shiny, and stiff, and every knot the same. It’s off a net, and nets are plastic.',
    is: 'a bit of net',
  },
  'green-twine': {
    looks: 'something long and green',
    turned: 'It’s flat, and it squeaks. Twine, off a farm. It’s plastic all the way through.',
    is: 'a bit of twine',
  },
  'fishing-line': {
    looks: 'something thin you can see through',
    turned: 'Fishing line, in a knot only the sea could tie. It’s nylon, so it melts.',
    is: 'fishing line',
  },
  'shell': {
    looks: 'something round and white',
    turned: 'It’s hollow, and somebody used to live in it. A shell. You could heat it all day.',
    is: 'a shell',
  },
  'tin-top': {
    looks: 'something round with a crinkly edge',
    turned: 'It’s cold, and there’s rust on it. It’s a top, but it’s tin. It won’t melt in anything you own.',
    is: 'a tin top',
  },
  'sea-glass': {
    looks: 'something round and green',
    turned: 'It’s heavy, and it clinks. Glass, with the edges rubbed off. That takes a much hotter day.',
    is: 'a bit of glass',
  },
  'string': {
    looks: 'something long and pale',
    turned: 'The end’s gone to fluff. Cotton. Get that hot and it burns. It never melts.',
    is: 'cotton string',
  },
  'weed': {
    looks: 'something long and green',
    turned: 'It’s slippery, and it pops. Seaweed. It’s been doing an impression of string.',
    is: 'seaweed',
  },
  'rubber-ring': {
    looks: 'something round and orange',
    turned: 'It stretches. Rubber. Get that hot and it goes sticky and smells. It never melts.',
    is: 'a rubber ring',
  },
}

export const tubNames: Record<Tub, string> = { 'tops': 'Tops', 'rope': 'Rope', 'not-plastic': 'Not plastic' }

/** Said after each one, as the next comes along. */
export function sortedSaying(bit: string, isRight: boolean): string {
  const { is } = bitWords[bit]!
  return isRight ? `Yes. ${capital(is)}.` : `In it goes. It was ${is}, though.`
}

const OUT_OF_TEN = ['None', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']

export function woundSaying(right: number, isEven: boolean): string {
  if (right === 10)
    return 'Ten out of ten. It’s speckled, it’s even, and nobody can buy it anywhere.'
  return isEven
    ? `${OUT_OF_TEN[right]} out of ten. That’s near enough for plastic. It’s speckled, and it’s even.`
    : `${OUT_OF_TEN[right]} out of ten. It’s too much of a mixture, so it’s lumpy. It prints the same, and it looks like porridge.`
}

interface FindWords {
  name: string
  /** On the page in the notebook, and when you pick it up. */
  line: string
}

export const findWords: Record<string, FindWords> = {
  // Lost toys.
  'two-stud-brick': { name: 'A brick with two studs', line: 'It came all this way by sea, hoping to be trodden on in the dark.' },
  'half-yo-yo': { name: 'Half a yo-yo', line: 'It went out, and it came back. That’s all anybody ever asked of it.' },
  'plastic-goose': { name: 'A small plastic goose', line: 'It’s looking out to sea, and it won’t say why. It’s best not to push a goose.' },
  'quick-wheel': { name: 'A wheel off something quick', line: 'It got here well ahead of the rest. It’s been waiting for them ever since.' },
  'flower-soldier': { name: 'A soldier with a flower', line: 'Somebody swapped his rifle for a daisy, with nail scissors and a lot of care.' },
  'no-four-dice': { name: 'A dice with no four', line: 'It’s got two threes instead. Somebody won every game, and then nobody would play.' },
  // From boats.
  'cork-float': { name: 'A cork float', line: 'It held up a net for years. The net’s gone. It’s still holding up.' },
  'brass-ring': { name: 'A brass ring', line: 'Dov says it’s off a sail. Wren says a mermaid got engaged, and thought better of it.' },
  'far-label': { name: 'A label in another alphabet', line: 'Off some peaches, by the picture. Somebody a long way away had a nice pudding.' },
  'glass-ball': { name: 'A glass ball', line: 'For holding up nets. Whoever blew it left a breath inside, and it’s still in there.' },
  'quiet-bell': { name: 'A bell with no clapper', line: 'You ring it anyway, to be polite. It doesn’t say anything, but it looks pleased.' },
  'old-button': { name: 'A very old button', line: 'There’s blue thread in it, sewn round twice. Somebody was very fond of that coat.' },
  // From the village.
  'kits-fork': { name: 'One of Kit’s forks', line: 'Forty of these go out every day, with the chips. This is the first one to come home.' },
  'noors-page': { name: 'A page of Noor’s', line: '“Rule 41. The sea is to be kept outside.” It’s been crossed out, and then put back.' },
  'key-to-nothing': { name: 'A key to nothing', line: 'It doesn’t fit a thing in the village. Mrs Lall has been round and checked.' },
  'marrow-ribbon': { name: 'A marrow ribbon', line: 'It says second prize. Fitz says it isn’t his. Nobody had asked.' },
  'old-tram-ticket': { name: 'A tram ticket from 1987', line: 'It’s a return, and only the way here has been punched. They must have liked it.' },
  'gnomes-hat': { name: 'A gnome’s hat', line: 'Somewhere there’s a gnome with a cold head and a very good story.' },
  // Only from the sandbank.
  'sea-bean': { name: 'A sea bean', line: 'It fell off a tree in the tropics, and took a year to float here. It isn’t even tired.' },
  'sharks-tooth': { name: 'A shark’s tooth', line: 'It’s fifty million years old. The shark had plenty of others, so don’t feel bad.' },
  'old-pier-piece': { name: 'A piece of the old pier', line: 'The pier used to come out this far. This bit still does.' },
  'crown-top': { name: 'A bottle top with a crown on it', line: 'The bottle’s gone, and so has the pub. The crown still thinks it’s in charge.' },
  'half-compass': { name: 'Half a compass', line: 'It still knows where north is. It’s just stopped having an opinion about the rest.' },
  'first-gear': { name: 'A first try at a gear', line: 'Two teeth are too close. Somebody’s scratched “no” on it, and then “nearly”.' },
}

/** The four rows of the page, and what it says about one you have not found. */
export const findKinds = {
  toys: { title: 'Lost toys', notYet: 'Somebody’s lost this one, and it hasn’t turned up yet.' },
  boats: { title: 'From boats', notYet: 'This one’s still at sea.' },
  village: { title: 'From the village', notYet: 'This one’s from round here. It’s taking the long way home.' },
  sandbank: { title: 'From further out', notYet: 'The tide doesn’t bring this one in. It’s out past the end of the pier somewhere.' },
}

/** You pick up a find: what it is, and its line the first time, or how many that makes. */
export function foundOnTheBeach(id: string, count: number): Line[] {
  const { name, line } = findWords[id]!
  return [tell(count === 1 ? `${name}. ${line}` : `${name}. That makes ${count}. They can keep each other company.`)]
}

export const pickUpLabel = (bit: string): string => `Pick up ${bitWords[bit]!.looks}`
export const FIND_LABEL = 'See what that is'

/** The first thing you ever pick up, when there is nowhere to take it yet, and when there is. */
export const firstBit: Line[] = [tell('It’s plastic, probably. It goes in your bag. Ten bits would make a bit of filament.')]
/** The first find. */
export const firstFind: Line[] = [tell('That’s not for melting. There’s a page for these in the notebook, behind “Finds”.')]
/** Your bag has just got to ten: who has a use for them, and once you have been there, only that it is time to go again. */
export function tenBits(isHarbourOpen: boolean, hasSorted: boolean): Line[] {
  if (hasSorted)
    return [tell('That’s ten bits. Enough for another go on Dov’s belt.')]
  return [tell(isHarbourOpen
    ? 'That’s ten bits. Dov’s got a belt in his shop that sorts them. You do the sorting. It does the belt.'
    : 'That’s ten bits. Dov’s got a belt for them, at the harbour, once you can get that far. They’ll keep.')]
}

/** Dov’s table with too little in your bag to start the belt. He is not always behind his counter. */
export function tubsWaiting(count: number, isDovHere: boolean): Line[] {
  if (count > 0)
    return [tell(`The belt wants ten bits before it’ll start. You’ve got ${count}. They’re very welcome to wait.`)]
  return [isDovHere
    ? dov('Belt’s off a bakery. Bring me what the tide leaves, ten bits at a time. I’ll throw in the electric.')
    : tell('A belt off a bakery, and three tubs. It takes ten bits of whatever the tide’s left.')]
}
/** The first time you have enough. Different plastics do not stick to one another, which is all there is to know. */
export const firstSort: Line[] = [
  dov('Tops in one, rope in the other. They’re both plastic. They just won’t stick to each other.'),
  dov('Not sure? Turn it over. The back never lies. I’ve lost a lot of money on the front.'),
]
export const firstSortAlone: Line[] = [tell('Tops in one tub, rope in another. Melt the two together and they won’t stick. The back says which is which.')]

/** You turned the ten into filament, for the first time: what it is for, or what it will be for once there is a stall. */
export function firstSpool(hasStall: boolean): Line[] {
  return [tell(hasStall
    ? 'Your own filament. The next time you print something for the stall, you can print it in this.'
    : 'Your own filament. It’s for things to sell on a stall. It’ll keep on your shelf until you’ve got a stall.')]
}
