import type { Save } from '../../rules/types'
import type { Line, Scene } from '../types'
import { monthOf } from '../../rules/calendar'
import { rules } from '../../rules/village'
import { tell, voice } from '../say'
import { onTheStairs } from '../stairs'
import { all, daysAfter, lit, seen } from '../when'

const bex = voice('Bex')
const len = voice('Len')
const ida = voice('Ida')

const GEAR = 'lens-gear'
/** Late enough for the lamps to be lit and the sky to be blue, whatever month it is: half past nine in May, half past five in November. */
const darkBy = (day: number) => rules.daylight[monthOf(day)].blueFrom + 30
/** It runs late in every month, and it is time for bed when you get home. */
const LAST_TRAM = 21 * 60 + 30

/** They come up with you, so they need no spot of their own to stand on. */
/** This piece, by how many go in before it: the next one, or the one after when you have two. */
function isInYourArms({ carrying, fitted }: Save, before: number): boolean {
  const { pieces = 0 } = fitted[GEAR] ?? {}
  return before >= pieces && before < pieces + carrying.filter(({ part }) => part === GEAR).length
}

const carries: Scene[] = onTheStairs.map(([who, words], fittedAlready) => ({
  id: `carry-${fittedAlready + 1}`,
  rooms: ['lighthouse'],
  cast: [who],
  when: (_, save) => isInYourArms(save, fittedAlready),
  says: [voice(who)(words)],
}))

/** Said while the lens turns, over the whole village at night. The page they are on shows each one happening. */
export const theLight: Line[] = [
  tell('The lens turns.'),
  tell('The light goes over the harbour, the pier, the allotments and your own window.'),
  tell('Down in the harbour, the red boat puts out into the dark. Further off, other boats answer.'),
  bex('I was six, last time that was lit.'),
  bex('I thought they’d just stopped wanting anyone to find us.'),
  ida('It’s a good gear, that.'),
]

/** Eight pieces, the light, the last tram and the morning after. */
export const ending: Scene[] = [
  ...carries,
  {
    // It follows straight on from the last piece going in: Ida has just said to stand back from the glass.
    id: 'the-light',
    rooms: ['lens-room'],
    cast: ['Len', 'Bex', 'Ida'],
    when: lit,
    says: [
      len('Give it a minute. It’s been a while.'),
      tell('It’s dark before anything happens.'),
    ],
    lastsUntil: darkBy,
    opens: { kind: 'ending' },
  },
  {
    // The same night only.
    id: 'last-tram',
    rooms: ['tram'],
    cast: ['Len', 'Bex', 'Ida', 'Pat', 'Wren', 'Olwen', 'Noor', 'Arthur'],
    when: all(lit, (_, save) => save.fitted[GEAR]?.day === save.day),
    says: [
      len('Last tram. Nobody’s paying. Put your purse away, Pat.'),
      tell('It’s full. Nobody says much. Every so often the light comes round, and there are all the faces.'),
      len('That’s my last run, that. I’ll do tomorrow’s as well. But that was it.'),
    ],
    lastsUntil: () => LAST_TRAM,
  },
  {
    id: 'morning-after',
    rooms: ['bedroom'],
    cast: ['Bex'],
    when: daysAfter(GEAR, 1),
    says: [
      tell('7:00am, the same as any other.'),
      bex('Morning. It came round all night. I counted, then I slept, then I counted.'),
      bex('Somebody needs a shelf bracket. No hurry, they say. They’re sitting on the step.'),
    ],
  },
  {
    // The handheld has had one bolt missing since the start.
    id: 'the-bolt',
    rooms: ['kitchen'],
    cast: ['Bex'],
    when: seen('morning-after'),
    says: [
      bex('This was under the table. It’s a bolt. Is it off anything?'),
      tell('You know exactly where it goes.'),
    ],
  },
]
