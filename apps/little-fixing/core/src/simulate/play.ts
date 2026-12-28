import type { RowId } from '../rules/book'
import type { AreaId, PlaceId, Save, Village } from '../rules/types'
import type { OtherVillage } from '../rules/villages'
import type { Activity, TimeSpent } from './activities'
import type { Diary } from './diary'
import type { Errand } from './errands'
import type { Kind } from './kinds'
import type { Spot, Walk } from './walks'
import { sleepIn, sleepsInUntil } from '../play/sleeping-in'
import { book, howFull } from '../rules/book'
import { BEDTIME, DAYS_IN_A_MONTH, DAYS_IN_A_YEAR } from '../rules/calendar'
import { passTime, sleep } from '../rules/day'
import { PATS_VAN } from '../rules/deliveries'
import { allHeard } from '../rules/house'
import { isDone } from '../rules/items'
import { canGo } from '../rules/jobs'
import { MEETING_MERRIN } from '../rules/other-light'
import { PARTY, PARTY_ASKED } from '../rules/party'
import { ownPrinters, printing } from '../rules/printers'
import { newSave } from '../rules/save'
import { pitchToday } from '../rules/stall'
import { isVillage, RAILCAR_HOME, rideTakes, villages } from '../rules/villages'
import { scenes } from '../story/scenes'
import { spend } from './activities'
import { countSettled } from './bench'
import { untilABigDay } from './big-days'
import { orderAhead, VAN_TAKES } from './by-van'
import { keepDiary } from './diary'
import { errands, TAKES, whoAsks } from './errands'
import { chapterJobs, partsFor } from './kinds'
import { hasPlansLeft } from './plans'
import { countLaid, countStarted, isWorthGoing, workHere } from './printing'
import { hasQuestsLeft, saysNotNow } from './quests'
import { hasBoughtEverything } from './shopping'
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
  /** Real seconds in the first May, before the harbour. */
  may: number
  /** In each place of work, for each printer in the order they came: how many days it stood there, and on how many of them it made something. */
  printers: Partial<Record<PlaceId, { days: number, worked: number }[]>>
  /** Pounds that came in, whatever they were for, in each month from May. */
  earned: number[]
  /** Real seconds on each kind of thing, walking and waiting among them. */
  spent: TimeSpent
  /** The same, up to the light coming on. */
  spentByTheLight?: TimeSpent
  /** What there was to do each day, whoever was playing. */
  diary: Diary
  /** Real seconds, for somebody who stands about and never goes near the bed until it has something to offer: the longest with nothing at all to do. */
  longestIdle: number
  /** The day they had one of everything there is to buy. */
  boughtAll?: number
  /** The most mornings running with nobody needing anything, and nothing to be done but wait. Sleeping in is what ends it. */
  emptyMornings: number
  /** For somebody filling in the book: the morning each line of it was first found full. */
  filled: Partial<Record<RowId, number>>
  /** How the village was as they got up on the last day of it. */
  lastMorning: Save
}

/**
 * They know the story already, so no scene keeps them from sleeping in. Only the ones where somebody asks for something
 * still count, the one about the van for somebody who means to use it, and the one a chapter is over with. A bang downstairs only gets somebody up who means
 * to do something about it. Whoever is filling in the book wants the three drawings from the housewarming, so they go to it.
 */
const heardAlready = (village: Village, { ordersAhead, parts, fillsTheBook }: Kind) => [...parts === 'story' ? allHeard(village) : [], ...scenes.filter(({ id, asks }) => !asks && id !== MEETING_MERRIN && !(ordersAhead && id === PATS_VAN) && !(fillsTheBook && [PARTY, PARTY_ASKED].includes(id))).map(({ id }) => id)]

/** A year, and that is how long they have got. */
export function playThrough(village: Village, walk: Walk, kind: Kind, seed: number, lastDay = DAYS_IN_A_YEAR): Played {
  const { diary, look, finished } = keepDiary(village)
  const parts = partsFor(village, kind)
  const played: Omit<Played, 'save' | 'finished' | 'lastMorning'> = { seconds: 0, walking: 0, walks: 0, between: 0, longestWait: 0, waitedFor: '', opened: {}, moved: {}, may: 0, printers: {}, earned: [], spent: {}, diary, longestIdle: 0, emptyMornings: 0, filled: {} }
  const asks = whoAsks(village, parts)
  /** What anybody at all would like, whoever this player came for. A day of that is not an empty one, only one they let go by. */
  const wants = whoAsks(village, new Set([...village.parts.map(({ id }) => id), ...chapterJobs(village)]))
  let save: Save = { ...newSave(seed), seen: heardAlready(village, kind) }
  let at = 'bed' as Spot
  let lastFitted = 0
  /** Part of a village minute not passed yet: the village only counts whole ones. */
  let spare = 0
  let today = save.day
  let lastMorning = save
  /** Whether anything came of today: a repair moved on, or the bed said they could sleep in. */
  let isEmpty = false
  let empty = 0
  let idle = 0
  /** The printers that have had anything on since they got up. */
  let working = new Set<string>()

  const away = (to: Spot, from = at) => secondsTo(village, save, walk, kind.takesTram, from, to)
  const isFinished = () => isDone(village, save, 'lens-gear') && [...parts].every(id => isDone(village, save, id)) && !hasQuestsLeft(village, save, kind) && !hasPlansLeft(save, kind) && (!kind.fillsTheBook || howFull(village, save) === 'full')

  /** The village as it is now. Whatever came in since it was last looked at goes down to the month it came in. */
  function become(after: Save) {
    const month = Math.floor((save.day - 1) / DAYS_IN_A_MONTH)
    played.earned[month] = (played.earned[month] ?? 0) + Math.max(0, after.cash - save.cash)
    save = after
  }

  function took(seconds: number, on: Activity) {
    played.seconds += seconds
    played.spent = spend(played.spent, on, seconds)
  }

  /** Time goes by. False when they nodded off, and woke up at home. */
  function pass(seconds: number, speed = CLOCK_SPEED, on: Activity = 'waiting'): boolean {
    const { day } = save
    spare += seconds * speed
    const minutes = Math.floor(spare)
    spare -= minutes
    become(passTime(village, save, minutes))
    took(seconds, on)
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
    if (!pass(seconds, CLOCK_SPEED, 'walking'))
      return false
    at = to
    return true
  }

  /** Changes the village. Its clock stops while anybody is talking or a page is open, but the player's own does not. */
  function doIt(after: Save, seconds: number, on: Activity) {
    idle = 0
    const { day } = save
    become(after)
    save.printers.filter(({ job }) => job).forEach(({ id }) => working.add(id))
    took(seconds, on)
    if (played.spentByTheLight === undefined && isDone(village, save, 'lens-gear'))
      played.spentByTheLight = played.spent
    played.moved[save.place] ??= save.day
    if (played.boughtAll === undefined && hasBoughtEverything(village, save, kind))
      played.boughtAll = save.day
    seeWhatIsOpen(day)
  }

  /** Most places open when something is mended, and one down the line when its morning comes, whether or not they are up for it. */
  function seeWhatIsOpen(from: number) {
    for (let day = from; day <= save.day; day++) {
      for (const { id } of [...village.areas, ...villages]) {
        if (canGo({ ...save, day }, id))
          played.opened[id] ??= day
      }
    }
  }

  /** A new day: how long May was, and how many empty ones there have been in a row. */
  function turnThePage() {
    if (save.day === today)
      return
    empty = isEmpty ? empty + 1 : 0
    played.emptyMornings = Math.max(played.emptyMornings, empty)
    seeWhatIsOpen(today)
    today = save.day
    lastMorning = save
    look(save)
    if (kind.fillsTheBook)
      book(village, save).lines.filter(({ done, of }) => done === of).forEach(({ id }) => played.filled[id] ??= today)
    isEmpty = true
    const here = played.printers[save.place] ??= []
    ownPrinters(save).forEach(({ id }, index) => {
      const printer = here[index] ??= { days: 0, worked: 0 }
      printer.days++
      printer.worked += working.has(id) ? 1 : 0
    })
    working = new Set(save.printers.filter(({ job }) => job).map(({ id }) => id))
    if (today > DAYS_IN_A_MONTH && played.may === 0)
      played.may = played.seconds
  }

  function run({ at: spot, act, seconds, fits, isRepair, on = 'posting and shopping' }: Errand) {
    isEmpty &&= !isRepair
    if (!goTo(spot))
      return
    if (fits) {
      const wait = played.seconds - lastFitted
      if (wait > played.longestWait)
        Object.assign(played, { longestWait: wait, waitedFor: fits })
      lastFitted = played.seconds
    }
    doIt(act(save), seconds, on)
    if (fits && !save.asked.includes(fits))
      finished(save, fits)
    else
      look(save)
  }

  /** An hour on the railcar, and a minute of anybody's evening. False when they nodded off on the way. */
  function ride(to: AreaId): boolean {
    if (!goTo(haltAt(areaOf(village, at))))
      return false
    const { day } = save
    become(passTime(village, save, rideTakes(save)))
    took(RIDE_SECONDS, 'walking')
    at = save.day === day ? haltAt(to) : 'bed'
    return save.day === day
  }

  /** Down the line, with everything that is ready for there. */
  function setOff(one: OtherVillage) {
    const packed = packFor(save, one)
    if (packed === save)
      ride(one.id)
    else if (goTo(save.place))
      doIt(packFor(save, one), TAKES.collect, 'printers')
  }

  /** Nothing to do until something finishes: stand about when it nearly has, or else go and sit on the bed. When nobody needs anything they sleep in. */
  function wait() {
    if (sleepsInUntil(village, save) !== null) {
      isEmpty = false
      if (goTo('bed'))
        doIt(sleepIn(village, save), TAKES.bedtime + TAKES.morning, 'bed')
      return
    }
    if (save.minute >= BEDTIME) {
      if (goTo('bed'))
        doIt(sleep(village, save), TAKES.bedtime + TAKES.morning, 'bed')
      return
    }
    const finishing = save.printers.flatMap(({ job }) => job ? [job.left] : [])
    const pitch = pitchToday(save)
    const stall = pitch && save.minute < pitch.opens && Object.keys(save.stock).length > 0 ? [pitch.opens - save.minute] : []
    const until = Math.ceil(Math.min(BEDTIME - save.minute, ...finishing, ...stall, ...untilABigDay(save, kind))) + save.minute
    const standing = (until - save.minute) / CLOCK_SPEED
    idle += standing
    played.longestIdle = Math.max(played.longestIdle, idle)
    if (at !== 'bed' && standing <= away('bed') + away(save.place, 'bed'))
      pass(standing)
    else if (goTo('bed') && until > save.minute)
      pass((until - save.minute) / BED_SPEED, BED_SPEED)
  }

  /** Nobody needs anything. Somebody may still have a favour to ask, and this player wants their lie-in. */
  function restOfTheDay() {
    const refusal = nearestOf(saysNotNow(village, save, kind), away)
    if (refusal)
      run(refusal)
    else
      wait()
  }

  doIt(save, 0, 'talking')
  look(save)
  while (!isFinished() && save.day <= lastDay) {
    turnThePage()
    // A repair on the printer is something to wait for.
    isEmpty &&= !printing(save).some(print => !print.for) && wants(save).length === 0
    const worked = at === save.place ? workHere(village, save, kind) : save
    if (worked !== save) {
      const [settled, laid] = [countSettled(save, worked) * TAKES.bench, countLaid(save, worked) * TAKES.plate[kind.plates]]
      const byThePrinters = TAKES.collect + countStarted(save, worked) * TAKES.start
      doIt(worked, byThePrinters, 'printers')
      took(settled, 'the bench')
      took(laid, 'plates')
      continue
    }
    const ordered = orderAhead(village, save, kind)
    if (ordered !== save) {
      doIt(ordered, VAN_TAKES.order, 'posting and shopping')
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
      restOfTheDay()
  }
  return { ...played, save, lastMorning, finished: isFinished() }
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
