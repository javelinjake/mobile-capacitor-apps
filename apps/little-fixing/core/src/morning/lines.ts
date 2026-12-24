/** Everything said on the first morning. A line fits the speech box: 110 characters at most. */

export interface Line {
  /** Nobody when the game itself is telling you. */
  who: 'Bex' | null
  words: string
}

export const LONGEST_LINE = 110

const bex = (words: string): Line => ({ who: 'Bex', words })
const tell = (words: string): Line => ({ who: null, words })

export const lines = {
  morning: [
    bex('Morning! The handle has come off the garden gate, so nobody can get out. Again.'),
    bex('You’ve got a printer. Go and have a look at it?'),
  ],

  gateFirstLook: [
    tell('A square hole where the handle was. You measure it: 8 mm across.'),
    tell('It lives out here, in the sun and the rain.'),
  ],
  gateMeasured: [tell('8 mm, square. It needs a handle from your printer.')],
  gateCracked: [tell('The handle has cracked. Same square hole, 8 mm.')],
  gateMended: [tell('It opens. It shuts. It opens again.')],
  gateFitted: [
    tell('Click. It fits.'),
    bex('And we’re free. Go on. I’ll put the kettle on for when you get back.'),
  ],

  printerFirst: [tell('The printer. Your whole business, so far.')],
  printerHandsFull: [tell('Your hands are full. Take that where it goes first.')],
  pickedUp: [tell('You pick up the gate handle. It’s still warm.')],

  bexBeforeLooking: [bex('The gate? Down the stairs, out of the front door, and it’s at the end of the path.')],
  bexMeasured: [bex('It lives outside, that handle. Sun and rain. I’d be cross as well.')],
  bexPrinting: [bex('I can hear that thing through the wall, you know. It’s quite soothing.')],
  bexReady: [bex('It’s stopped humming. Is that good? I got used to it.')],
  bexWatching: [bex('Go on, then. I’m not holding my breath. I am a bit.')],
  bexCracked: [bex('Another handle, when you’ve got a minute. The gate will wait. It’s good at that.')],
  bexFree: [bex('Off you go. Tell me who’s out there. Tell me if they’ve eaten.')],

  bedSit: [tell('You sit down for a minute.')],
  morningAgain: [tell('You sleep like a box of bolts. It’s 7:00am.')],
  noddedOff: [tell('You nod off where you stand, and wake up in your own bed. It’s 7:00am.')],
  noddedOffSitting: [tell('You nod off sitting up, on top of the covers. It’s 7:00am.')],

  handleCracked: [bex('The gate handle’s cracked. No harm done. Could you print us another?')],

  pegboard: [tell('A pegboard, waiting for things to hang on it.')],
  pegboardStarted: [tell('One gate handle, on the first hook. 59 hooks to go.')],
  lamp: [tell('A lamp. You printed the shade.')],
  plant: [tell('Bex says it’s thriving. Bex is being kind.')],
  parcelShut: [tell('A parcel to post. You can’t get out of the garden yet.')],
  parcelOpen: [tell('A parcel to post. The post office is on the high street.')],
  kettle: [tell('The kettle. It has either just boiled or is just about to.')],
  table: [tell('Two people live here. There are five mugs on the table.')],
  wellies: [tell('Bex’s wellies. The left one has a seedling in it.')],
  butt: [tell('The water butt. Full of rain, and one very calm frog.')],
  beans: [tell('Runner beans. They’ve already run as far as the top.')],
  sign: [tell('Right: the high street. Left: the allotments. Somebody has added “ha”.')],
  cat: [tell('The cat has all of its parts.')],
  streetLamp: [tell('A street lamp. It works. Nobody knows why.')],
} satisfies Record<string, Line[]>

export function printerRunning(name: string, minutes: number): Line[] {
  return [tell(`${name}. ${minutes} ${minutes === 1 ? 'minute' : 'minutes'} to go. It smells faintly of toast.`)]
}

/** The same words whichever plastic it is: the game never says which one is right. */
export function printStarted(name: string, plastic: string, minutes: number): Line[] {
  return [tell(`${name}, in ${plastic}. Ready in ${minutes} minutes.`)]
}

export function printerBeeps(clock: string): Line[] {
  return [tell(`The printer beeps. It’s ${clock}.`)]
}
