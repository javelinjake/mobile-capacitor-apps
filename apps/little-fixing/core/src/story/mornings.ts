import type { Save } from '../rules/types'
import type { Weather } from '../rules/weather'
import type { Line } from './types'
import { dayName, monthOf } from '../rules/calendar'
import { isBankHoliday, weatherOn } from '../rules/weather'
import { tell } from './say'

/** What is said about sleeping in, and about the weather as you wake up. */

/** "tomorrow", "Friday", or "next Tuesday" when it is a whole week. */
export function untilWhen(today: number, until: number): string {
  if (until - today === 1)
    return 'tomorrow'
  return until - today >= 7 ? `next ${dayName(until)}` : dayName(until)
}

/** In the same words on the bed and in the calendar. */
export const nothingUntil = (today: number, until: number, keeps: boolean) => `${keeps ? 'It’ll all keep' : 'Nobody needs anything'} until ${untilWhen(today, until)}`

/** "tomorrow", or "on Wednesday". */
export const onThatDay = (today: number, until: number): string => until - today === 1 ? 'tomorrow' : `on ${dayName(until)}`

/** What the bed says on an empty day, or when all there is to get up for is something on the kerb. `keeps` when there is something, and none of it minds waiting. */
export function sleepInUntil(today: number, until: number, keeps = false, isKerbDay = false): string {
  return isKerbDay
    ? `${keeps ? 'It’ll all keep' : 'Nobody needs anything'}. It’s kerb day ${onThatDay(today, until)}. Sleep in until then?`
    : `${nothingUntil(today, until, keeps)}. Sleep in until then?`
}

/** The morning after all of those nights. Nothing was lost by it, and nobody minded. */
export const sleptIn = (day: number): Line[] => [tell(`You sleep in, all the way to ${dayName(day)}. Nobody minded. It’s 7:00am.`)]

const SKIES: Record<Weather, string> = { dry: 'dry', wind: 'windy', rain: 'wet', fog: 'foggy', snow: 'snowy' }

/** "a wet Tuesday in June": what the window shows, for the calendar and for somebody who cannot see the window. */
export const dayOutside = ({ seed, day }: Pick<Save, 'seed' | 'day'>) => `a ${SKIES[weatherOn({ seed, day })]} ${dayName(day)} in ${monthOf(day)}`

/** A few of each, so that two wet mornings running do not say the same thing. */
export const weatherLines: Record<Exclude<Weather, 'dry'>, Line[]> = {
  wind: [
    tell('It’s blowing out there. Somebody’s washing goes past, and then somebody.'),
    tell('A windy one. The gulls are flying forwards and going backwards.'),
    tell('Wind all night. The sea’s come up to have a look at the road.'),
  ],
  rain: [
    tell('It’s raining. Not hard. Just thoroughly.'),
    tell('Rain on the roof. It sounds like somebody looking for one screw in a very big box.'),
    tell('It’s raining. The village has put its hood up and is getting on with it.'),
  ],
  fog: [
    tell('Fog. The sea’s still there. You can hear it checking.'),
    tell('Fog this morning. Somebody’s put the end of the pier away.'),
  ],
  snow: [
    tell('It’s snowed. Everybody’s being very careful, and very pleased.'),
    tell('Snow on the sill. The cat has had a look, and come back to bed.'),
  ],
}

export const bankHoliday: Line[] = [tell('Bex, through the wall: “It’s a bank holiday. Of course it’s raining.”')]

/** Nothing at all on a dry morning, because nobody ever says so. */
export function weatherThisMorning({ seed, day }: Pick<Save, 'seed' | 'day'>): Line[] {
  if (isBankHoliday(day))
    return bankHoliday
  const weather = weatherOn({ seed, day })
  if (weather === 'dry')
    return []
  const lines = weatherLines[weather]
  return [lines[day % lines.length]!]
}
