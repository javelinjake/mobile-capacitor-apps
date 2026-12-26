import type { Save, Village } from '../rules/types'
import type { Outcome } from './outcome'
import { bigDayOn } from '../rules/big-days'
import { onTheStep } from '../rules/deliveries'
import { hasCracked } from '../rules/jobs'
import { isStallEarly, pitchToday } from '../rules/stall'
import { hasBeenTo, railcarRuns, villages } from '../rules/villages'
import * as told from '../story/told'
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
 * have changed or something new, then a parcel on the step, then what is ready, then the weather. That is three boxes at
 * most, and it stays at three: the weather is the first to go, then with two repairs to speak of a good night’s sleep goes
 * without saying, and then so do what is ready, which the light by the printers says as well, and the parcel, which you
 * walk past. Only the repairs are never left out, however many there were, because nothing else ever explains them.
 */
export function wake(village: Village, evening: Save, morning: Save, night: Night): Outcome {
  if (morning.day === evening.day)
    return { save: morning, says: [] }
  const changes = Object.entries(told.changes).filter(([id]) => morning.fitted[id]?.day === evening.day).flatMap(([, says]) => says)
  const { save, says } = changes.length > 0 ? { save: morning, says: changes } : somethingNew(village, morning)
  // A scene that starts the day speaks for itself. Nodding off has to be said: you are not where you were. So has sleeping in.
  const isScene = sceneIn(village, morning, 'bedroom') !== null
  const how = night === 'slept' && (changes.length > 1 || isScene) ? [] : HOW[night](morning)
  const ready = morning.shelf.length - evening.shelf.length
  const boxes = [...how, ...says]
  const besides = [
    ...(onTheStep(morning).length > onTheStep(evening).length ? told.vanCame : []),
    ...(ready > 0 ? told.readyThisMorning(ready) : []),
    ...(isScene ? [] : told.weatherThisMorning(morning)),
  ]
  const room = Math.max(0, MOST_BOXES - boxes.length)
  return { save, says: [...boxes, ...besides.slice(0, room)] }
}

const hasBeenOut = (save: Save) => villages.some(({ id }) => hasBeenTo(save, id))

function somethingNew(village: Village, save: Save): Outcome {
  if (save.asked.some(id => hasCracked(village, save, id)) && !save.seen.includes('first-crack'))
    return firstTime(save, 'crack')
  if (railcarRuns(save) && !hasBeenOut(save) && !save.seen.includes('first-sheet'))
    return firstTime(save, 'sheet')
  const pitch = pitchToday(save)
  if (pitch?.area === 'pier' && isStallEarly(save.day))
    return { save, says: told.stallEarly(bigDayOn(save.day)!.name, pitch.opens, pitch.closes) }
  if (pitch?.area === 'pier' && !save.seen.includes('first-stall'))
    return firstTime(save, 'stall')
  if (pitch && pitch.area !== 'pier' && !save.seen.includes('first-lane'))
    return firstTime(save, 'lane')
  return save.orders.length > 0 ? firstTime(save, 'order') : { save, says: [] }
}
