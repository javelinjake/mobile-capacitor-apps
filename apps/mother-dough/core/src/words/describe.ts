import type { Starter } from '../starter/types'
import type { LocalTime } from './times'
import { HOUR } from '../numbers'
import { feedsToForgive, kitchenOf, progressNow, stateNow, timeForHim, timesOf } from '../starter/state'
import { aboutHowLong, sayWhen, startSentence } from './times'

export interface Description {
  /** What he's doing: "Nearly doubled". Every state has a word as well as a face. */
  title: string
  /** What there is to know about it: "About 40 minutes". */
  detail: string
  /** For a screen reader: "Gerald, nearly doubled, about 40 minutes". */
  aloud: string
}

const NEARLY = 0.85
/** The bar for "Well on his way". */
const HALFWAY = 0.5

function words(starter: Starter, now: number): [title: string, detail: string] {
  if (starter.fridgeSince !== undefined)
    return ['In the fridge', 'Fast asleep']
  const { mood } = stateNow(starter, now)
  const times = timesOf(starter, kitchenOf(starter))
  const time = timeForHim(starter, now)
  const untilDouble = startSentence(aboutHowLong(times.doublesAt - time))
  if (mood === 'justFed')
    return ['Just fed', untilDouble]
  if (mood === 'rising') {
    const progress = progressNow(starter, now)
    return [progress >= NEARLY ? 'Nearly doubled' : progress >= HALFWAY ? 'Getting there' : 'Rising', untilDouble]
  }
  if (mood === 'doubled') {
    const left = times.sinksAt - time
    // To the hour, while there are hours of it. The half would only make it longer.
    return ['Doubled', `${startSentence(aboutHowLong(left < 1.75 * HOUR ? left : Math.round(left / HOUR) * HOUR))} left`]
  }
  if (mood === 'settled')
    return starter.halfTaken ? ['Half left', 'Ready for a feed'] : ['Sunk back', 'Ready for a feed']
  if (mood === 'hungry')
    return ['Hungry', 'He’d like a feed']
  return feedsToForgive(starter, now) === 1 ? ['Coming round', 'One more feed'] : ['Sulking', 'Two feeds and he’s fine']
}

export function describe(starter: Starter, now: number): Description {
  const [title, detail] = words(starter, now)
  return { title, detail, aloud: `${starter.name}, ${title.toLowerCase()}, ${detail.charAt(0).toLowerCase()}${detail.slice(1)}` }
}

/** The line at the bottom of Home. It says how long he can be left, so nobody has to worry about him. */
export function howLongHeIsFine(starter: Starter, now: number, localTime: (at: number) => LocalTime): string {
  if (starter.fridgeSince !== undefined)
    return 'He’ll keep for eight weeks in there'
  const { mood } = stateNow(starter, now)
  if (mood === 'neglected')
    return 'He’s fine really. He just wants you to know.'
  const { neglectedAt } = timesOf(starter, kitchenOf(starter))
  return `He’ll be fine until ${sayWhen(localTime(neglectedAt), localTime(now))}`
}
