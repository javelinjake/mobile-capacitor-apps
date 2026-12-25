import type { AreaId, PlaceId, Save, Village } from '../rules/types'
import type { OtherVillage } from '../rules/villages'
import type { Errand } from './errands'
import type { Kind } from './kinds'
import type { Spot, Walk } from './walks'
import { BEDTIME, isSaturday } from '../rules/calendar'
import { passTime, sleep } from '../rules/day'
import { isDone } from '../rules/items'
import { canGo } from '../rules/jobs'
import { newSave } from '../rules/save'
import { STALL_OPENS } from '../rules/stall'
import { isVillage, RAILCAR_HOME, rideTakes, villages } from '../rules/villages'
import { errands, TAKES, whoAsks } from './errands'
import { partsFor } from './kinds'
import { countStarted, isWorthGoing, workHere } from './printing'
import { haltAt, packFor, RIDE_SECONDS, whereTo } from './trips'
import { areaOf, secondsTo } from './walks'

/** One game, from the first morning to the last piece of the lens, by somebody who knows where everything is. */

/** Village minutes to a real second, on your feet and sitting on the bed. */
const CLOCK_SPEED = 2
const BED_SPEED = 45

export interface Played {
  save: Save
  finished: boolean
  /** Real seconds, and how many of them went on getting about. */
  seconds: number
  walking: number
  /** Walks from one of the nine places to another, and the seconds they took. Across a room is not a walk. */
  walks: number
  between: number
  /** The longest without a part going in, in real seconds, and the part that ended it. */
  longestWait: number
  waitedFor: string
  /** The day they could first go to each place, and the day they moved in to each place of work. */
  opened: Partial<Record<AreaId, number>>
  moved: Partial<Record<PlaceId, number>>
}

export function playThrough(village: Village, walk: Walk, kind: Kind, seed: number, lastDay = 120): Played {
  const parts = partsFor(village, kind)
  const played: Omit<Played, 'save' | 'finished'> = { seconds: 0, walking: 0, walks: 0, between: 0, longestWait: 0, waitedFor: '', opened: {}, moved: {} }
  const asks = whoAsks(village, parts)
  let save = newSave(seed)
  let at = 'bed' as Spot
  let lastFitted = 0
  /** Part of a village minute not passed yet: the village only counts whole ones. */
  let spare = 0

  const away = (to: Spot, from = at) => secondsTo(village, save, walk, kind.takesTram, from, to)
  const isFinished = () => isDone(village, save, 'lens-gear') && [...parts].every(id => isDone(village, save, id))

  /** Time goes by. False when they nodded off, and woke up at home. */
  function pass(seconds: number, speed = CLOCK_SPEED): boolean {
    const { day } = save
    spare += seconds * speed
    const minutes = Math.floor(spare)
    spare -= minutes
    save = passTime(village, save, minutes)
    played.seconds += seconds
    if (save.day === day)
      return true
    at = 'bed'
    return false
  }

  function goTo(to: Spot): boolean {
    const seconds = away(to)
    played.walking += seconds
    if (areaOf(village, at) !== areaOf(village, to)) {
      played.walks++
      played.between += seconds
    }
    if (!pass(seconds))
      return false
    at = to
    return true
  }

  /** Changes the village. Its clock stops while anybody is talking or a page is open, but the player's own does not. */
  function doIt(after: Save, seconds: number) {
    save = after
    played.seconds += seconds
    for (const { id } of [...village.areas, ...villages]) {
      if (canGo(save, id))
        played.opened[id] ??= save.day
    }
    played.moved[save.place] ??= save.day
  }

  function run({ at: spot, act, seconds, fits }: Errand) {
    if (!goTo(spot))
      return
    if (fits) {
      const wait = played.seconds - lastFitted
      if (wait > played.longestWait)
        Object.assign(played, { longestWait: wait, waitedFor: fits })
      lastFitted = played.seconds
    }
    doIt(act(save), seconds)
  }

  /** An hour on the railcar, and a minute of anybody's evening. False when they nodded off on the way. */
  function ride(to: AreaId): boolean {
    if (!goTo(haltAt(areaOf(village, at))))
      return false
    const { day } = save
    save = passTime(village, save, rideTakes(save))
    played.seconds += RIDE_SECONDS
    at = save.day === day ? haltAt(to) : 'bed'
    return save.day === day
  }

  /** Down the line, with everything that is ready for there. */
  function setOff(one: OtherVillage) {
    const packed = packFor(save, one)
    if (packed === save)
      ride(one.id)
    else if (goTo(save.place))
      doIt(packFor(save, one), TAKES.collect)
  }

  /** Nothing to do until something finishes: stand about when it nearly has, or else go and sit on the bed. */
  function wait() {
    if (save.minute >= BEDTIME) {
      if (goTo('bed'))
        doIt(sleep(village, save), TAKES.bedtime + TAKES.morning)
      return
    }
    const finishing = save.printers.flatMap(({ job }) => job ? [job.left] : [])
    const stall = isSaturday(save.day) && save.minute < STALL_OPENS && Object.keys(save.stock).length > 0 ? [STALL_OPENS - save.minute] : []
    const until = Math.ceil(Math.min(BEDTIME - save.minute, ...finishing, ...stall)) + save.minute
    const standing = (until - save.minute) / CLOCK_SPEED
    if (at !== 'bed' && standing <= away('bed') + away(save.place, 'bed'))
      pass(standing)
    else if (goTo('bed') && until > save.minute)
      pass((until - save.minute) / BED_SPEED, BED_SPEED)
  }

  doIt(save, 0)
  while (!isFinished() && save.day <= lastDay) {
    const worked = at === save.place ? workHere(village, save, kind) : save
    if (worked !== save) {
      doIt(worked, TAKES.collect + countStarted(save, worked) * TAKES.start)
      continue
    }
    const toDo = errands(village, save, kind, asks(save))
    const nearest = nearestOf(toDo, away)
    const trip = nearest || !kind.travels ? null : whereTo(save, toDo, spot => areaOf(village, spot))
    if (nearest)
      run(nearest)
    else if (isVillage(areaOf(village, at)))
      ride(RAILCAR_HOME)
    else if (isWorthGoing(village, save, kind))
      goTo(save.place)
    else if (trip)
      setOff(trip)
    else
      wait()
  }
  return { ...played, save, finished: isFinished() }
}

function nearestOf(all: Errand[], away: (to: Spot) => number): Errand | null {
  let best: Errand | null = null
  let least = Number.POSITIVE_INFINITY
  for (const errand of all) {
    const seconds = away(errand.at)
    if (seconds < least)
      [best, least] = [errand, seconds]
  }
  return best
}
