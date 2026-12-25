/** Said when the wheel goes its own way. */
export const LOST_LINES = [
  'The wheel had other plans.',
  'The wheel’s doing very well. The car’s in third.',
  'That’s a tricycle now.',
  'Somebody’s going to want that back.',
  'It’ll turn up. Wheels do.',
  'The wheel’s asked for its own number.',
  'Round of applause for the wheel.',
  'Three out of four isn’t bad.',
  'The driver’s noticed.',
  'It was only on there to be polite.',
  'The wheel would like to see the sea.',
  'The driver’s waving. It’s not a happy wave.',
  'Best not to look at the tyre bill.',
  'The wheel didn’t say where it was going.',
  'You’ve invented the unicycle.',
  'That’ll buff out.',
  'It’s stopped for chips.',
  'The nut sends its regards.',
  'The wheel’s ahead on points.',
  'Nobody saw that. Everybody saw that.',
] as const

/** Said for a time worth having. */
export const GOOD_LINES = [
  'The driver hardly sat down.',
  'Nobody even blinked.',
  'That’ll do nicely.',
  'The kettle hadn’t started.',
  'Hands of a surgeon. A quick one.',
  'You could do this for a living.',
  'The tyres are still warm.',
  'Again, and nobody breathe.',
] as const

/** One of a list from a number, the same one each time it is looked at. */
export const lineFor = <Line>(lines: readonly Line[], number: number): Line => lines[Math.abs(Math.trunc(number)) % lines.length]!
