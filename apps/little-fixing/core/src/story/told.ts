import type { GearId, PlaceId, Save } from '../rules/types'
import type { Line } from './types'
import { clockWords } from '../clock'
import { pounds } from '../money'
import { capital, inWords } from '../words'
import { boardIsUp } from './plans'
import { tell, voice } from './say'
import { LONGEST_LINE } from './types'

/**
 * What the game itself says, and what Pat says over the counter. A name is given as it is on the pegboard ("Radio
 * knob"), except where it says `carry`: that one is already in a sentence ("the knob").
 */

export * from './mornings'
export { whoCarries } from './stairs'

const pat = voice('Pat')

const some = (count: number, one: string, many: string) => `${count === 1 ? 'One' : count} ${count === 1 ? one : many}`

/** 95 is "1 hour 35 minutes". */
export function howLong(minutes: number): string {
  const whole = Math.max(1, Math.ceil(minutes))
  const hours = Math.floor(whole / 60)
  const rest = whole % 60
  return [
    ...(hours > 0 ? [`${hours} ${hours === 1 ? 'hour' : 'hours'}`] : []),
    ...(rest > 0 ? [`${rest} ${rest === 1 ? 'minute' : 'minutes'}`] : []),
  ].join(' ')
}

/** "is" or "are", for whatever you are carrying: the knob is, the hooks are. */
export const isOrAre = (carry: string): 'is' | 'are' => /(?:s|feet)$/.test(carry) ? 'are' : 'is'

/** Whatever has cracked in the night, by the name on the pegboard. The first time, it says why as well. */
export function gaveWay([name = '', ...more]: string[], isFirst: boolean): Line[] {
  const it = name.startsWith('The ') ? name : `The ${name.charAt(0).toLowerCase()}${name.slice(1)}`
  const what = more.length > 0 ? `${it} and ${more.length === 1 ? 'one other thing have' : `${inWords(more.length)} other things have`}` : `${it} ${isOrAre(name) === 'are' ? 'have' : 'has'}`
  return [tell(isFirst ? `${what} given way. The wrong plastic does. Nobody minds.${more.length > 0 ? '' : ' Print it again.'}` : `${what} given way in the night.`)]
}

/** The morning after the light came back, when it came back on the evening of a big day. */
export const lightInstead = (name: string): Line[] => [tell(`There was no ${name.replace(/^The /, '')} in the end. Everybody was looking at the light. It’ll be on next year.`)]

// Bed, and the end of the day.
export const bedSit: Line[] = [tell('You sit down for a minute.')]
export const tramFirst: Line[] = [tell('Not yet. They’re holding the last tram for you.')]
export const morning: Line[] = [tell('You sleep like a box of bolts. It’s 7:00am.')]
export const noddedOff: Line[] = [tell('You nod off where you stand, and wake up in your own bed. It’s 7:00am.')]
/** The last one home is a long hour. */
export const noddedOffRiding: Line[] = [tell('You nod off on the railcar, and wake up in your own bed. Arthur has left your shoes on the step. It’s 7:00am.')]
export const noddedOffSitting: Line[] = [tell('You nod off sitting up, on top of the covers. It’s 7:00am.')]
export const nothingReady: Line[] = [tell('Nothing’s on the printers. It’s a very quiet room without them.')]

export function readyThisMorning(count: number): Line[] {
  return [tell(count === 1 ? 'Something finished in the night. It’s waiting for you.' : `${count} things finished in the night. They’re waiting in a row.`)]
}

/** You hear the letterbox go. `cards` is how many of them are postcards. */
export function letterCame(count: number, cards = 0): Line[] {
  if (cards > 0)
    return [tell(count === 1 ? 'The letterbox goes. It’s a postcard.' : cards === count ? 'The letterbox goes, twice. It’s two postcards.' : 'The letterbox goes, twice. There’s a letter on the mat, and a postcard.')]
  return [tell(count === 1 ? 'The letterbox goes. There’s a letter on the mat.' : 'The letterbox goes, twice. There are two letters on the mat.')]
}

// Printing.
/** The same words whichever plastic it is, or finish: the game never says which one is right. */
export function printStarted(name: string, plastic: string, minutes: number): Line[] {
  return [tell(`${name}, in ${plastic}. Ready in ${howLong(minutes)}.`)]
}

export function printerRunning(name: string, minutes: number): Line[] {
  return [tell(`${name}. ${capital(howLong(minutes))} to go. It smells faintly of toast.`)]
}

export function printerBeeps({ minute }: Pick<Save, 'minute'>): Line[] {
  return [tell(`The printer beeps. It’s ${clockWords(minute)}.`)]
}

/** Six o’clock, and you were sitting on your bed in the dark. */
export const everybodyKnocks: Line[] = [tell('There’s a knock at the front door. Then a few more. Then it’s all just knocking.')]

export function printFinished(name: string): Line[] {
  return [tell(`Two beeps. ${name}: done.`)]
}

export const printerIdle: Line[] = [tell('The printer. It’s got nothing on, and it’s being very good about it.')]

// Hands, shelves and parcels.
/** Each one as you would say it: "the knob", "the hooks". */
export function pickedUp(carries: string[]): Line[] {
  const list = carries.length > 1 ? `${carries.slice(0, -1).join(', ')} and ${carries.at(-1)}` : carries[0] ?? 'nothing'
  const words = `You pick up ${list}. Still warm.`
  return [tell(words.length <= LONGEST_LINE ? words : `You pick up ${carries.length} things. They’re all still warm.`)]
}

export const handsFull: Line[] = [tell('Your hands are full. Take that where it goes first.')]
export const shelfEmpty: Line[] = [tell('Finished things wait here. At the moment it’s a shelf.')]

/** Boxed by you. Where they go next is only said for the first trip of a day. */
export function boxedUp(count: number, isFirst: boolean): Line[] {
  return [tell(`${some(count, 'parcel', 'parcels')}, boxed, taped and labelled.${isFirst ? ' Pat’s counter is next.' : ''}`)]
}

/** Not by whom: it is Marta to begin with, and the belt after that. */
export function packedForYou(count: number): Line[] {
  return [tell(`${some(count, 'parcel', 'parcels')}, packed and labelled.`)]
}

const TAKES_ONE = [
  'Just the one? It’ll be there tomorrow. I haven’t shaken it.',
  'That’s a nice square one. I don’t know what’s in it. I’ve an idea, but I don’t know.',
  'I only read the label. And the back. There’s nothing on the back.',
  'It’s very light. I’m not asking. Would you tell me if I asked? I’m not asking.',
  'I’ll put it on top, where it can see. It’s got a long way to go.',
  'Corners like that, you could cut yourself. I mean it kindly. It’s a lovely box.',
  'I know that address. They’ve a blue door, and a dog that signs for things.',
  'You’ve used just the right amount of tape. People don’t. People get carried away.',
  'On the scale. Off the scale. There. That’s the whole job, and I still like it.',
  'It rattled, a bit. I’m not saying I shook it. I’m saying I was standing near it.',
  'I’ve given it the good stamp. The other ones have been in my pocket.',
]
const TAKES_MORE = [
  (count: number) => `${count} parcels. They’ll be there tomorrow. I’ve only shaken the one.`,
  () => 'I’ll put the square ones at the bottom. It’s like doing a wall.',
  (count: number) => `${count} parcels. I haven’t looked who they’re for. One of them’s moved house.`,
  () => 'I’ll need the big sack. I’ve been hoping to need the big sack.',
  (count: number) => `${count} parcels, and every label straight. Somebody brought you up properly.`,
  () => 'I’ll have to do two trips to the van. I’ll enjoy both of them.',
  (count: number) => `${count} parcels. I’ve put them in order of size. Now I’ve put them in order of who’s nicest.`,
  () => 'They’ve gone in like books on a shelf. I had a bit of a moment about it.',
]
/** Pat takes your parcels, the first time in a day. A different line each day, so no two trips running are the same. */
export function patTakes(count: number, day: number): Line[] {
  return [pat(count === 1 ? TAKES_ONE[day % TAKES_ONE.length]! : TAKES_MORE[day % TAKES_MORE.length]!(count))]
}

/** The same, with nobody behind the counter. */
export function leftOnTheScale(count: number): Line[] {
  return [tell(count === 1 ? 'You leave it on the scale. Pat will find it.' : 'You leave them on the scale. Pat will find them.')]
}

/** What Pat has to say about where it is going. Somebody posts one most weeks for years, so it goes round. */
const FAR = [
  (where: string) => `Off to ${where}. There’ll be a postcard. There’s always a postcard.`,
  (where: string) => `${capital(where)}. I’ve got a stamp for that. I’ve been saving it.`,
  (where: string) => `${capital(where)}? I had to look that up. It’s on the bit of the map with the fold in it.`,
  (where: string) => `It’s going to ${where}, and I’m staying here. That’s the post for you.`,
  (where: string) => `${capital(where)}. They write lovely addresses there. I read this one twice.`,
]
const FAR_AND_FARTHER = ['Two at once, and I’ve never heard of either of them. There’ll be postcards. I’ll look out for them.', 'Two, and they’re going opposite ways. I’ll put them in the bag back to back, so that they don’t notice.']

/** Something you mended, going a long way. `number` is which letter it answers. */
export function postedAway(places: readonly string[], isPatHere: boolean, number: number): Line[] {
  const [where] = places
  if (places.length > 1)
    return [isPatHere ? pat(FAR_AND_FARTHER[number % FAR_AND_FARTHER.length]!) : tell('You leave them both on the scale, with where they’re going. There’ll be postcards.')]
  return [isPatHere ? pat(FAR[(number - 1) % FAR.length]!(where!)) : tell(`You leave it on the scale, for ${where}. There’ll be a postcard.`)]
}

/** What the parcels came to in pounds. */
export function posted(money: number): Line[] {
  return [tell(`That’s ${pounds(money)}, paid.`)]
}

// Finding something broken before anybody has asked.
export const found: Line[] = [tell('It goes in your notebook.')]
/** One of the big ones, that the story turns on. */
export const toBeAsked: Line[] = [tell('You’d want to be asked before you started on this one. Somebody will.')]
/** The same, on a day when they would, if you went and found them. */
export const isAsking = (who: string): Line[] => [tell(`${who}’s after a word about this one.`)]
/** In a village, where they let you have a few at a time. The next comes up as soon as one is mended. */
export const oneThingAtATime: Line[] = [tell('It’ll keep. You’ve enough to be going on with here, and so has your notebook.')]
/** On the first morning there is one job, and it lets you out. */
export const gateFirst: Line[] = [tell('That can wait. The gate comes first.')]

// Fitting.
/** The second time, once the wrong plastic has given way. */
export function mendedAgain(carry: string): Line[] {
  return [tell(`Click. ${capital(carry)}, again. Nobody mentions the last time.`)]
}

const ANOTHERS = [
  (carry: string) => `You know ${carry} you made me? Could you do another? It’s for a friend. No hurry.`,
  (carry: string) => `Everybody’s asking where I got ${carry}. Could you print one more?`,
  (carry: string) => `There’s nothing wrong with ${carry}. I’d just like a spare, now I know you can.`,
  (carry: string) => `I’ve been showing people ${carry}. Now I need another, or I’ll have to stop.`,
  (carry: string) => `Same again, please. ${capital(carry)}. I’d like one for the drawer.`,
  (carry: string) => `My cousin’s seen ${carry}. She hasn’t said anything. She just keeps looking. One for her?`,
  (carry: string) => `Somebody I know has a birthday, and they’ve had their eye on ${carry}. Is there another?`,
  (carry: string) => `I’ve got so used to ${carry} that I’d feel better with a spare.`,
  (carry: string) => `I’ve grown rather fond of ${carry}. Could there be two of it, do you think?`,
  (carry: string) => `I lent somebody ${carry}, and I got it back so slowly that I think they’d like one.`,
  (carry: string) => `I’ve been telling people about ${carry}. Now one of them wants to see it, and keep it.`,
]
/** The mornings after the ending: somebody wants another of something that is as good as new. */
export const anotherPlease = (carry: string, day: number): string => ANOTHERS[day % ANOTHERS.length]!(carry)

/** Never seven of them, or everybody would say the same thing every Tuesday. */
const GIVEN = [
  'That’s it exactly. I don’t know how you do it. I do, you’ve told me, but still.',
  'Just like the first one. I’ll put it somewhere I won’t forget.',
  'Oh, that’s lovely, that is. Here. And take a biscuit.',
  'I can’t tell them apart. That’s how I know it’s right.',
  'Two of them. I feel quite well off.',
  'You didn’t have to be that quick about it. I’m glad you were.',
  'I’ll wrap this one up. The first one can watch.',
  'There. Now I can lose one, and I needn’t tell you.',
  'That’s the drawer sorted. It’s the only thing in there that isn’t string.',
  'The same again, and I don’t mean that lightly. The first one was very good.',
  'I’ll put them side by side for a bit, so that they can get to know each other.',
  'I only wanted a spare. Now I shall have to decide which one it is.',
  'Oh, good. I’d started being careful, and it doesn’t suit me.',
  'You’d think you’d be sick of making those. Thank you for not being.',
  'I shan’t need it for years, I hope. It’s just nice to know that it’s there.',
]
export const anotherGiven = (day: number): string => GIVEN[day % GIVEN.length]!

/** A piece of the lens gear, with this many still to come. The last one has words of its own. */
const STILL_TO_COME = [
  'One more to go. You take the stairs two at a time.',
  '2 more to go. Your knees have stopped complaining, and gone quiet.',
  '3 more to go. It’s beginning to look like something that turns.',
  '4 more to go. That’s half of it, and half of the stairs.',
  '5 more to go. You know which stair creaks.',
  '6 more to go. The stairs haven’t got any shorter.',
  '7 more to go, and all those stairs.',
]
export function pieceIn(left: number): Line[] {
  return [tell(`Click. It’s in. ${STILL_TO_COME[left - 1]!}`)]
}

/** With another of them still in your backpack. */
export const pieceInAndOneMore: Line[] = [tell('Click. It’s in. The other one’s in your backpack, being heavy.')]
/** In place of “the next piece”, when you pick up a pair. */
export const twoPieces = 'the next two pieces'

export function paid(who: string, money: number): Line[] {
  return [tell(`${who} pays you ${pounds(money)}.`)]
}

/** What whoever wrote the note leaves for you. No name: you have not met them. */
export function leftForYou(money: number): Line[] {
  return [tell(`There’s ${pounds(money)} where the knob was.`)]
}

export function onThePegboard(left: number): Line[] {
  return [tell(left === 0 ? 'It goes on the last hook. The pegboard is full.' : `It goes up on the pegboard. ${some(left, 'hook', 'hooks')} to go.`)]
}

// Buying things.
export function spoolBought(plastic: string, prints: number): Line[] {
  return [tell(`A spool of ${plastic}. That’s ${prints} prints, or ${prints - 1} and a mistake.`)]
}

/** The free one, which costs you your card. There is always another card. */
export function spoolForACard(plastic: string): Line[] {
  return [tell(`A spool of ${plastic}, for one full card. The new card’s blank. It won’t be for long.`)]
}

/** A slip for the van, paid for. `when` is "tomorrow", or "on Thursday". */
export function ordered(when: string): Line[] {
  return [tell(`That’s in for the van, and paid for. It’ll be on your step ${when}, at seven.`)]
}
export function orderedByCable(when: string): Line[] {
  return [tell(`That’s in for the cable car, and paid for. It’ll be on your step ${when}, at seven.`)]
}

/** As you wake up, and the van has been. */
export const vanCame: Line[] = [tell('The van’s been. There’s a parcel on your step.')]

/** Pat says it every time. */
export const spare: Line[] = [pat('Oh, take that. I’ve one going spare.')]
/** Or writes it down, before going up to the greenhouse. */
export const spareLeftOut: Line[] = [tell('It’s got a note on it, in Pat’s writing. “Take that. I’ve one going spare.”')]

export function cannotAfford(name: string): Line[] {
  return [tell(`${name}. Not today. It’ll still be there tomorrow, looking at you.`)]
}

export const placeBought: Record<Exclude<PlaceId, 'box-room'>, Line[]> = {
  'garage': [
    tell('The garage is yours. There’s room for a big printer, and a spider who was here first.'),
    tell('Your printers live down here now. Bex helped you carry them. Bex says you helped her.'),
  ],
  'shop': [
    tell('The shop is yours. There’s a bell over the door. You try it four times.'),
    tell('People can walk in now, and ask for things, and you’ll be the one they’re asking.'),
  ],
  'works-1': [tell('Bay one is yours. You find the light switch. It takes a while to see the far wall.')],
  'works-2': [tell('Bay two is yours. There’s enough floor here to lay out something very big.')],
  'works-3': [tell('Bay three is yours. Nobody could say you need it. It’s lovely, though.')],
}

export const gearBought: Record<GearId, Line[]> = {
  'small-printer': [tell('Another small printer. It hums a bit higher than the others. They’ll sort it out.')],
  'large-printer': [tell('The large printer. It does the big parts, and it eats three prints’ worth at a time.')],
  'travelling-printer': [tell('The travelling printer. It has a handle, and a slightly worried look.')],
  'backpack': [tell('A backpack. You’ve got both hands free. You don’t know what to do with them.')],
  'bike': [tell('A bike, with a crate on the front. The bell goes ting. You do it again.')],
}

// Things that are not there yet, or not today.
export const benchEmpty: Line[] = [tell('A workbench, with a socket. It could do with a printer you can carry.')]
export const benchElsewhere: Line[] = [tell('Your travelling printer is busy at another bench. It does get about.')]
export const tramStopped: Line[] = [tell('The tram stop. There’s still a timetable up. It’s very hopeful.')]
/** The railcar, before it goes anywhere. */
export const railcarSheeted: Line[] = [tell('Something under a sheet, in Arthur’s yard. It’s got wheels, and a very small horn.')]
export const stallShut: Line[] = [tell('Your stall. It’s for Saturday evenings. The rest of the week, it’s a table.')]
/** On a Saturday, before it opens. */
export const stallLater = (clock: string): Line[] => [tell(`Your stall. It opens at ${clock} today. Until then, it’s a table with plans.`)]
export function stallPacked(money: number, by = 'Bex'): Line[] {
  return [tell(money > 0 ? `${by} packed up the stall. ${pounds(money)} in the tin.` : `${by} packed up the stall. Nobody, ${by === 'Bex' ? 'tonight' : 'today'}.`)]
}
/** A stall down the line, on any day but its own, and with nothing in the box for it. */
export const laneShut = (day: string, open: string): Line[] => [tell(`Your table. It’s ${day}s, ${open}. The rest of the week, it’s got a jug of flowers on.`)]
export const laneEmpty = (minder: string): Line[] => [tell(`There’s nothing in the box to sell. ${minder} has put out a plate of rock cakes, so it doesn’t look bare.`)]
/** On Pat’s step, on its Saturday, before and after. */
export const stepShut = (open: string): Line[] => [tell(`Your table, on Pat’s step. It’s ${open} today. Pat has already straightened it twice.`)]
export const stepEmpty: Line[] = [tell('There’s nothing in the box to sell. Pat has put a stamp on the table, so it looks open.')]
export const stallEmpty: Line[] = [tell('There’s nothing in the box to sell. Bex has put out a very nice cloth.')]

/** A new thing, explained once, in a line, when it first matters. */
export const first = {
  wander: [tell('Go where you like from here. For footprints to a job, press B and tap “Show me” beside it.')],
  find: [tell('Nobody’s asked you to mend it. But it’s broken, and you’ve got a printer. It goes in your notebook.')],
  neat: [tell('The hook on your pegboard has gone brass. It does that when everything about a job was right.')],
  order: [tell('Somebody wants a box of your things. Print what’s in it, all together, and take it to Pat. There’s no rush.')],
  bed: [tell('Sit on your bed and the time goes by quicker. You’ll get up when something’s ready.')],
  bench: [tell('Plug the travelling printer in here. It’s slower than the ones at home, and only does small things.')],
  tram: [tell('The tram goes to every stop with a sign. Pick one and sit down. People talk on it.')],
  ticket: [tell('One ticket, for good. It’s for the harbour and everywhere past it. The high street stays free.')],
  stall: [tell('It’s Saturday. Put some prints in the box, and find Bex on the pier this evening.')],
  sheet: [tell('An engine, over by the station. It coughs, and keeps going. A loudspeaker says “I repeat: it has started.”')],
  railcar: [tell('An hour there, and an hour back. It goes from eight until six, and the last one home always waits.')],
  lane: [tell('It’s Wednesday. There’s a table for you in the lane at Much Rattling. Bring the box, on the railcar.')],
  tin: [tell('There’s a tin on the bench in your room, with a puzzle in it. It’s a new one every day. Open it if you like.')],
  step: [tell('It’s Saturday, and Pat’s lent you the step. Put some prints in the box, and come by this evening.')],
  lent: [tell('A note under the door. “Until you’ve got a pier, have my step on Saturdays. Bring what you’ve made. Pat.”')],
  haggle: [tell('See what they say, and how they hold it. Everybody’s after something. There’s no wrong answer.')],
  backpack: [tell('Back again, for the one you couldn’t carry. Pat sells backpacks. They hold a lot more than you do.')],
  plans: [tell(boardIsUp)],
  wood: [tell('Nearly a quarter of the book’s filled in, so you can have the handheld in wood. It’s under Shells.')],
  silk: [tell('That’s a good part of the book. You can have the handheld in silk now. It’s very smooth. It’s under Shells.')],
  glow: [tell('Most of the book. You can have the handheld in glow now. Your pocket will never be dark.')],
} satisfies Record<string, Line[]>

/** On a Saturday with something on in the evening. "The Lantern Walk’s tonight, so the stall’s out early: 11:00am to 4:00pm." */
export const stallEarlyForIt = (opens: number, closes: number): Line[] => [tell(`The stall’s out early because of it: ${clockWords(opens)} to ${clockWords(closes)}.`)]
/** For somebody who cannot get to it yet, and has not just been told about it. */
export const stallEarly = (big: string, opens: number, closes: number): Line[] => [tell(`${big} is tonight, so the stall’s out early: ${clockWords(opens)} to ${clockWords(closes)}.`)]
/** The same two, before there is a stall on the pier. */
export const stepEarlyForIt = (opens: number, closes: number): Line[] => [tell(`So Pat’s step is yours to sell on early: ${clockWords(opens)} to ${clockWords(closes)}.`)]
export const stepEarly = (big: string, opens: number, closes: number): Line[] => [tell(`${big} is tonight, so Pat’s step is yours to sell on early: ${clockWords(opens)} to ${clockWords(closes)}.`)]

/** The repairs that change the business. Said the morning after, so that nobody talks over the story. */
export const changes: Record<string, Line[]> = {
  'cat-flap-hinge': [tell('There’s something heavy on your feet. It’s the cat. It’s been there a while, by the look of it.')],
  'printer-feet': [tell('With its soft feet on, the printer can start something new as late as you like.')],
  'reel-handle': [tell('Dov has nylon to sell now, and a large printer with a sheet over it.')],
  'lantern-clips': [tell('There’s a market on the quay on Friday nights. More people see your things, so there’s more in the post.')],
  'stall-pegs': [tell('The stall’s up. It’s you and Bex, on the pier, every Saturday evening.')],
  'ticket-machine-gear': [tell('One train a day, with people on it. More of them want things than you’d think.')],
  'pattern-drawer-pulls': [tell('With the old patterns to work from, the things you sell print quicker.')],
  'belt-roller': [tell('The belt packs the boxes by itself now. You can go and watch. People do.')],
}
