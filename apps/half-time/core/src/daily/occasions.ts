import type { Picture } from '../days/types'

/** Something the whole country stops for, and then puts the kettle on. */
export interface Occasion { name: string, kettles: string }

export const OCCASIONS: readonly Occasion[] = [
  { name: 'the quiz final', kettles: 'Everyone who shouted the answer' },
  { name: 'the penalty shoot-out', kettles: '1.3 million nervous kettles' },
  { name: 'the weather forecast', kettles: 'Everyone who was waiting for the weather' },
  { name: 'the baking final', kettles: '1.2 million kettles, and some ovens' },
  { name: 'the big reveal', kettles: '1.1 million kettles' },
  { name: 'the vet programme', kettles: 'Everyone who had something in their eye' },
  { name: 'the last episode', kettles: '1.4 million kettles' },
  { name: 'the lottery draw', kettles: 'Everyone who didn’t win' },
  { name: 'the dance-off', kettles: '1.2 million kettles' },
  { name: 'the murder at the vicarage', kettles: 'Everyone who thought it was the vicar' },
  { name: 'the house move', kettles: 'Everyone who liked the first one' },
  { name: 'the antiques valuation', kettles: 'Everyone with a similar vase' },
  { name: 'the ad break', kettles: 'A million kettles' },
  { name: 'extra time', kettles: '1.2 million kettles' },
  { name: 'the interval', kettles: '900,000 kettles' },
  { name: 'the news at ten to eight', kettles: 'Everyone who wishes they hadn’t' },
]

export const TWISTS = ['gale', 'freeze', 'trip', 'no-imports', 'climb'] as const
export type Twist = typeof TWISTS[number]

/** How each twist is put on the card, on the briefing, and on its picture. */
export const TWIST_WORDS: Record<Twist, { called: string, line: string, picture: Picture }> = {
  'gale': { called: 'a gale', line: 'It’s blowing hard. It won’t last.', picture: 'storm' },
  'freeze': { called: 'a frozen reservoir', line: 'What’s in the reservoir is all there is.', picture: 'snowflake' },
  'trip': { called: 'a funny noise', line: 'Something’s rattling at the power station.', picture: 'plug' },
  'no-imports': { called: 'no imports', line: 'Next door’s got none to spare.', picture: 'telly' },
  'climb': { called: 'a cold snap', line: 'It gets colder all evening.', picture: 'house' },
}

/** Days of the year that have an occasion of their own, by month and day. */
export const SPECIAL_DAYS: Readonly<Record<string, { headline: string, picture: Picture, surges: readonly Occasion[], twist: Twist }>> = {
  '01-01': { headline: 'The whole country, with a headache', picture: 'firework', twist: 'gale', surges: [{ name: 'the old film', kettles: 'A million sore heads' }, { name: 'the last mince pie', kettles: '1.1 million kettles' }] },
  '02-14': { headline: 'Dinner for two, ten million times', picture: 'house', twist: 'no-imports', surges: [{ name: 'starters', kettles: 'Every oven in the country' }, { name: 'pudding', kettles: 'A million kettles, for two' }] },
  '10-31': { headline: 'Doorbells, and something in the dark', picture: 'storm', twist: 'trip', surges: [{ name: 'the first doorbell', kettles: 'Every light in every hall' }, { name: 'the scary film', kettles: '1.2 million shaky kettles' }] },
  '11-05': { headline: 'Fireworks, then everybody comes in cold', picture: 'firework', twist: 'climb', surges: [{ name: 'the last rocket', kettles: '1.4 million cold hands' }] },
  '12-24': { headline: 'Two surges and a gale', picture: 'storm', twist: 'gale', surges: [{ name: 'the carols', kettles: 'A million kettles, and the oven' }, { name: 'the mince pies', kettles: '1.2 million kettles' }] },
  '12-25': { headline: 'Christmas dinner, all at once', picture: 'pudding', twist: 'freeze', surges: [{ name: 'the turkey', kettles: 'A turkey in every oven' }, { name: 'the big speech', kettles: '1.4 million kettles' }] },
  '12-26': { headline: 'Leftovers, and one surge about it', picture: 'pudding', twist: 'climb', surges: [{ name: 'the leftovers', kettles: 'Every microwave at once' }] },
  '12-31': { headline: 'One long evening, and then midnight', picture: 'firework', twist: 'gale', surges: [{ name: 'the early fireworks', kettles: '900,000 kettles' }, { name: 'the bells', kettles: '1.6 million kettles' }] },
}
