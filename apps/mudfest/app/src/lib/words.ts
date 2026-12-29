import type { DayIndex, DayResult, FieldIndex, JobType, KitType, Moan, Twist, Weekend } from '@ld/mudfest-core'
import { BANDS, clockOf, DAY, DAYS, TROUBLES, worstMoans } from '@ld/mudfest-core'

/** Every word the game says that belongs to a rule. One line at a time: what to do, or something funny, never both. */

export const DAY_NAMES = ['Friday', 'Saturday', 'Sunday'] as const

export const FIELD_WORDS: Record<FieldIndex, { name: string, about: string }> = {
  0: { name: 'Bottom Field', about: 'Flat, and dry until it isn’t' },
  1: { name: 'The Long Hill', about: 'When it rains, the mud comes down to meet you' },
  2: { name: 'The Water Meadow', about: 'Always damp, with a river across it and two bridges' },
}

export const KIT_WORDS: Record<KitType, { name: string, tip: string }> = {
  bar: { name: 'Bar', tip: 'Beer goes in one end. Leave room for a line.' },
  loos: { name: 'Loos', tip: 'Full after 22 goes. Then a crew has to empty them.' },
  chips: { name: 'Chips', tip: 'Put it where they walk past anyway.' },
  slide: { name: 'Slide', tip: 'It runs on mud. Bring it some with the tractor.' },
  boards: { name: 'Boards', tip: 'Drag to lay a path. Mud can’t get through boards.' },
}

export const TWIST_WORDS: Record<Twist, string> = {
  food: 'Fans eat a lot of chips',
  dry: 'Fans drink a lot',
  rain: 'Better in the rain',
  late: 'Always ten minutes late',
  jump: 'Everybody jumps. Bad for grass',
  power: 'Bring their own generator',
  tow: 'Will tow a van out for you',
}
export const twistWords = (twist: Twist | null) => twist ? TWIST_WORDS[twist] : 'No trouble at all'

export const SLOT_WORDS = ['First on', 'Next', 'Headliner'] as const

export const MOAN_WORDS: Record<Moan, { said: string, tip: string }> = {
  dry: { said: 'Nowhere to get a drink', tip: 'Another bar would help.' },
  full: { said: 'The loos. Mostly the smell of them', tip: 'More loos, and empty them sooner.' },
  food: { said: 'No chips. Not one chip', tip: 'Another chip van would help.' },
  mud: { said: 'Mud in places mud shouldn’t be', tip: 'Shove more mud off with the tractor, and lay boards where they walk.' },
  queue: { said: 'The lines. They went on for days', tip: 'Spread things out, and add one more of whatever has the longest line.' },
}

interface TroubleWords {
  what: (w: Weekend) => string
  ways: [{ do: string, then: string }, { do: string, then: string }]
}

/** What each trouble says, by its id in the rules. */
export const TROUBLE_WORDS: Record<string, TroubleWords> = {
  van: { what: w => `${BANDS[w.bill[2] ?? 0]!.name}: their van is stuck in the car park`, ways: [{ do: 'Send the tractor', then: 'The tractor’s got them out.' }, { do: 'They walk it. Late', then: 'They’re walking. It’s a long lane.' }] },
  power: { what: () => 'The power’s gone, and so has the music', ways: [{ do: 'Send a crew', then: 'A crew’s on it. Everyone’s humming.' }, { do: 'Ring the generator man', then: 'He was in the bar the whole time.' }] },
  barrel: { what: () => 'A bar’s run dry', ways: [{ do: 'Send a crew', then: 'A crew’s fetching another.' }, { do: 'Free squash for all', then: 'Nobody asked for squash. They drank it.' }] },
  dog: { what: () => 'There’s a dog on the stage', ways: [{ do: 'Leave him. He’s good', then: 'He’s howling along. In tune.' }, { do: 'Find his owner', then: 'She’s called Denise. The dog’s called Kevin.' }] },
  farmer: { what: () => 'The farmer says it’s too loud for the cows', ways: [{ do: 'Turn it down', then: 'The cows have calmed down. So has the crowd.' }, { do: 'Give him a wristband', then: 'He’s at the front. With a cow.' }] },
  wellies: { what: () => 'Forty people have lost a wellie', ways: [{ do: 'Sell them odd ones', then: 'Two lefts, a tenner.' }, { do: 'Give them away', then: 'Some of them even match.' }] },
  sheep: { what: () => 'Sheep. Quite a lot of them', ways: [{ do: 'Send a crew', then: 'A crew’s rounding them up.' }, { do: 'Call it a petting zoo', then: 'A pound to stroke one. The grass has had it.' }] },
  vegan: { what: () => 'The chip van’s been frying in lard', ways: [{ do: 'Change the oil', then: 'Clean oil. Same chips.' }, { do: 'Say nothing', then: 'Somebody’s noticed.' }] },
  inspector: { what: () => 'The council want to look at the loos', ways: [{ do: 'Make them a cup of tea', then: 'Tea’s going down well. Hope the loos are open.' }, { do: 'Hire extra cleaners', then: 'Spotless. For now.' }] },
  gazebo: { what: () => 'Somebody’s gazebo has got away', ways: [{ do: 'Send a crew after it', then: 'It’s heading for the next county.' }, { do: 'Wave', then: 'It waved back.' }] },
  wedding: { what: () => 'A wedding’s turned up at the wrong field', ways: [{ do: 'Let them in, buy the fizz', then: 'Fourteen more, and they’ve brought a cake.' }, { do: 'Point at the next field', then: 'The bride did not take it well.' }] },
  loos: { what: w => `${BANDS[w.bill[2] ?? 0]!.name} can smell the loos. They want them moved`, ways: [{ do: 'Have a crew move them', then: 'Mind your backs.' }, { do: 'They can hold their noses', then: 'They’re on. They’re sulking.' }] },
  badger: { what: () => 'Somebody’s found a badger', ways: [{ do: 'Rope him off', then: 'He’s asleep. Everybody walk round.' }, { do: 'Move him along', then: 'He dug his way out. Look at that.' }] },
  rival: { what: () => 'A man’s selling his own chips over the hedge', ways: [{ do: 'Buy the lot', then: 'Eighty portions. He’s gone home happy.' }, { do: 'Leave him to it', then: 'His are better. Nobody’s buying yours.' }] },
  sunburn: { what: () => 'The sun’s come out and everybody’s burning', ways: [{ do: 'Hand out hats', then: 'Hats all round.' }, { do: 'Sell them hats', then: 'Eight pounds for a hat. They paid it.' }] },
}
export const FINED = 'A block was shut. They’ve fined you £500.'
export const troubleWords = (trouble: number) => TROUBLE_WORDS[TROUBLES[trouble]!.id]!

export const JOB_WORDS: Record<JobType, string> = {
  loos: 'Empty the loos',
  straw: 'Throw the straw',
  power: 'Fix the power',
  barrel: 'Change the barrel',
  sheep: 'Round up the sheep',
  gazebo: 'Catch the gazebo',
  move: 'Move the loos',
}

export const cash = (pounds: number) => `${pounds < 0 ? '-' : ''}£${Math.abs(Math.round(pounds)).toLocaleString('en-GB')}`
export const people = (little: number) => (little * 10).toLocaleString('en-GB')

/** Minutes after midnight as people say them: 6pm, 6.20pm. */
export function clockWords(minutes: number): string {
  const hour = Math.floor(minutes / 60)
  const past = minutes % 60
  return `${(hour + 11) % 12 + 1}${past ? `.${`${past}`.padStart(2, '0')}` : ''}${hour < 12 ? 'am' : 'pm'}`
}
export const timeWords = (t: number) => clockWords(clockOf(t))

/** The day's rain, as a farmer would put it. */
export function forecastWords(day: DayIndex): string {
  const spells = DAYS[day].rain.map(([from, to]) => from < 1
    ? `until ${timeWords(to)}`
    : to > DAY.seconds - 15 ? `from ${timeWords(from)}` : `${timeWords(from)} to ${timeWords(to)}`)
  return `Rain ${spells.join(', then ')}`
}

/** What to do about a day, from what they moaned about most. */
export function tipWords(result: DayResult): string {
  const [worst] = worstMoans(result.moans)
  return worst ? MOAN_WORDS[worst].tip : 'Don’t change a thing.'
}

/** How brown somebody is, out loud. */
export function muckWords(muck: number): string {
  return muck > 0.97 ? 'Brown from hat to wellie' : muck > 0.8 ? 'Only the eyes showing' : muck > 0.5 ? 'Brown to the waist' : muck > 0.2 ? 'Brown to the knees' : 'Clean. Suspicious'
}
