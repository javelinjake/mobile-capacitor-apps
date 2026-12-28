import type { Save, Village } from '../rules/types'
import type { Line } from '../story/types'
import type { Outcome } from './outcome'
import { haveBeenTo } from '../rules/big-day-prints'
import { bigDayIn } from '../rules/big-days'
import { onTheStep } from '../rules/deliveries'
import { hasHeard, newsAtHome } from '../rules/house'
import { find } from '../rules/items'
import { hasCracked } from '../rules/jobs'
import { aboutWhat } from '../rules/letters'
import { isAfterTheLight } from '../rules/other-light'
import { arePlansOut } from '../rules/plans'
import { hasStepStall } from '../rules/printing'
import { broughtBy } from '../rules/regulars'
import { isAtHome, isStallEarly, pitchToday } from '../rules/stall'
import { hasBeenTo, railcarRuns, villages } from '../rules/villages'
import { heardAtHome } from '../story/parts/house'
import { broughtRound } from '../story/rewards'
import * as told from '../story/told'
import { isNightOfTheLight } from '../story/when'
import { bigDayMorning, bigDayOvernight } from './big-days'
import { sceneIn } from './scenes'

/** What you are told as you wake up. */

export type Night = 'slept' | 'slept-in' | 'nodded-off' | 'nodded-off-sitting' | 'nodded-off-riding'

const HOW: Record<Night, (morning: Save) => typeof told.morning> = {
  'slept': () => told.morning,
  'slept-in': ({ day }) => told.sleptIn(day),
  'nodded-off': () => told.noddedOff,
  'nodded-off-sitting': () => told.noddedOffSitting,
  'nodded-off-riding': () => told.noddedOffRiding,
}

/** Explains something new, the first time only. */
export function firstTime(save: Save, what: keyof typeof told.first): Outcome {
  const id = `first-${what}`
  return save.seen.includes(id) ? { save, says: [] } : { save: { ...save, seen: [...save.seen, id] }, says: told.first[what] }
}

const MOST_BOXES = 3

/**
 * `morning` is the save after the night, and `evening` the one before it. How you slept, then what yesterday’s repairs
 * have changed or something new, then a big day (what was left over from yesterday’s, that it is today, and that the stall is early for it), then a parcel on
 * the step, then what is ready, then the weather. That is three boxes at most, and it stays at three: the weather is the
 * first to go, then with two repairs to speak of a good night’s sleep goes without saying, and then so do what is ready,
 * which the light by the printers says as well, and the parcel, which you walk past. Only the repairs are never left out,
 * however many there were, because nothing else ever explains them.
 *
 * A drip, or a bang downstairs, comes straight after them, and waits for a morning with room for it. One thing going wrong is
 * plenty before breakfast, so it waits as well when something of yours has cracked in the night, and it lets a big day go first.
 */
export function wake(village: Village, evening: Save, morning: Save, night: Night): Outcome {
  if (morning.day === evening.day)
    return { save: morning, says: [] }
  const { save: slept, says: fromYesterday } = bigDayOvernight(village, morning)
  const changes = Object.entries(told.changes).filter(([id]) => morning.fitted[id]?.day === evening.day).flatMap(([, says]) => says)
  const gone = morning.asked.filter(id => !evening.asked.includes(id) && hasCracked(village, morning, id))
  const { save: explained, says: news } = changes.length > 0 ? { save: slept, says: changes } : somethingNew(village, slept, gone)
  // A scene that starts the day speaks for itself. Nodding off has to be said: you are not where you were. So has sleeping in.
  const isScene = sceneIn(village, morning, 'bedroom') !== null
  const how = night === 'slept' && (changes.length > 1 || isScene) ? [] : HOW[night](morning)
  const ready = morning.shelf.length - evening.shelf.length
  const ofTheBigDay = [...fromYesterday, ...lightInstead(evening), ...bigDayMorning(morning), ...stallEarly(morning)]
  const { save, says: heard } = isScene || gone.length > 0 || how.length + news.length + ofTheBigDay.length >= MOST_BOXES ? { save: explained, says: [] } : somethingAtHome(village, explained)
  const boxes = [...how, ...news, ...heard]
  const post = morning.letters.slice(evening.letters.length)
  const besides = [
    ...ofTheBigDay,
    ...(post.length > 0 ? told.letterCame(post.length, post.filter(({ id }) => aboutWhat(id).kind === 'postcard').length) : []),
    ...whoCame(evening, morning),
    ...(ready > 0 ? told.readyThisMorning(ready) : []),
    ...(isScene ? [] : told.weatherThisMorning(morning)),
  ]
  const room = Math.max(0, MOST_BOXES - boxes.length)
  return { save, says: [...boxes, ...besides.slice(0, room)] }
}

/** Any big day that is over by then was over before anybody went up. */
const IN_THE_DARK = 18 * 60

/** The light came back on an evening that was to have been something else, and nobody was looking the other way. */
function lightInstead(evening: Save): Line[] {
  const big = bigDayIn(evening, evening.day)
  const isInstead = big && isNightOfTheLight(evening) && big.closes > IN_THE_DARK && !haveBeenTo(evening, big.id)
  return isInstead ? told.lightInstead(big.name) : []
}

/** Where the stall is, on a day with something else on in the evening: straight after what that is, and never the name of it twice. */
function stallEarly(save: Save): Line[] {
  const pitch = pitchToday(save)
  if (!pitch || !isAtHome(pitch) || !isStallEarly(save))
    return []
  const isForIt = bigDayMorning(save).length > 0
  // The step may never have been mentioned until now, so this has to say whose it is.
  if (pitch.area === 'street')
    return isForIt ? told.stepEarlyForIt(pitch.opens, pitch.closes) : told.stepEarly(bigDayIn(save, save.day)!.name, pitch.opens, pitch.closes)
  return isForIt ? told.stallEarlyForIt(pitch.opens, pitch.closes) : told.stallEarly(bigDayIn(save, save.day)!.name, pitch.opens, pitch.closes)
}

/** Whatever has gone in the night, said once. */
function somethingAtHome(village: Village, save: Save): Outcome {
  const part = newsAtHome(village, save)
  return part ? { save: hasHeard(save, part), says: heardAtHome[part]! } : { save, says: [] }
}

/** Who left a parcel. When it is two of them, the van is the one with your name on the slip. */
function whoCame(evening: Save, morning: Save): Line[] {
  const before = onTheStep(evening).map(({ id }) => id)
  const fresh = onTheStep(morning).filter(({ id }) => !before.includes(id)).map(parcel => broughtBy(morning, parcel))
  if (fresh.length === 0)
    return []
  const [regular] = fresh
  return regular && fresh.every(one => one !== null) ? broughtRound[regular.reward]! : told.vanCame
}

const FIRST_CRACK = 'first-crack'
const FROM_THE_BOOK = ['wood', 'silk', 'glow'] as const
const hasBeenOut = (save: Save) => villages.some(({ id }) => hasBeenTo(save, id))

/** `gone` is what has cracked since you went to bed. Nobody comes to say so, and the line at the bottom only counts it. */
function somethingNew(village: Village, save: Save, gone: string[]): Outcome {
  const cracked = save.seen.includes(FIRST_CRACK) ? gone : save.asked.filter(id => hasCracked(village, save, id))
  if (cracked.length > 0)
    return { save: { ...save, seen: [...new Set([...save.seen, FIRST_CRACK])] }, says: told.gaveWay(cracked.map(id => find(village, id).name), !save.seen.includes(FIRST_CRACK)) }
  const pitch = pitchToday(save)
  // The rest keeps until a morning that does not have the stall’s hours to fit in as well.
  if (pitch && isAtHome(pitch) && isStallEarly(save))
    return { save, says: [] }
  if (railcarRuns(save) && !hasBeenOut(save) && !save.seen.includes('first-sheet'))
    return firstTime(save, 'sheet')
  if (hasStepStall(save) && !save.seen.includes('first-lent'))
    return firstTime(save, 'lent')
  // After what is only true today.
  if (arePlansOut(save) && !save.seen.includes('first-plans'))
    return firstTime(save, 'plans')
  if (pitch?.area === 'pier' && !save.seen.includes('first-stall'))
    return firstTime(save, 'stall')
  if (pitch?.area === 'street' && !save.seen.includes('first-step'))
    return firstTime(save, 'step')
  if (pitch && !isAtHome(pitch) && !save.seen.includes('first-lane'))
    return firstTime(save, 'lane')
  if (isAfterTheLight(save) && !save.seen.includes('first-tin'))
    return firstTime(save, 'tin')
  const plastic = newestFromTheBook(save)
  if (plastic)
    return plastic
  return save.boxes.length > 0 ? firstTime(save, 'order') : { save, says: [] }
}

/** A plastic that the book has given you. Whoever has earned two in one go hears about the better one. The last of them is Pat’s news, and not the bed’s. */
function newestFromTheBook(save: Save): Outcome | null {
  const mine = FROM_THE_BOOK.filter(id => save.seen.includes(`shell-${id}`))
  const newest = mine.at(-1)
  if (!newest || save.seen.includes(`first-${newest}`))
    return null
  const { save: after, says } = firstTime(save, newest)
  return { save: { ...after, seen: [...new Set([...after.seen, ...mine.map(id => `first-${id}`)])] }, says }
}
