import type { FieldEvent, FieldIndex, Moan, Weekend } from './state'
import { BANDS, SLOTS } from './bands'
import { DAY, DAYS, FIELDS, FUN, GH, KIT, MOOD, MUD, SLIDE, START_MONEY, STEP } from './config'
import { stepCrews } from './crews'
import { forgetFlows } from './flow'
import { putKit, settleKit } from './kit'
import { stepLines } from './lines'
import { layBog, ooze, weather } from './mud'
import { newCrowd, stepPeople } from './people'
import { raining } from './show'
import { at, newMoans, newTally, newWeekend, rollsFor } from './state'
import { driveTractor } from './tractor'
import { meetTrouble, planTroubles } from './trouble'

/** A new weekend as the farm hands it over: one bar, one block of loos, a bog, and Friday's bands to choose from. */
export function startWeekend({ seed, field = 0, money = START_MONEY }: { seed: number, field?: FieldIndex, money?: number }): Weekend {
  const w = newWeekend({ seed, field, money })
  layBog(w)
  putKit(w, 'bar', 3, 10, true)
  putKit(w, 'loos', 10, 10, true)
  makeOffers(w)
  return w
}

function makeOffers(w: Weekend) {
  const rng = rollsFor(w, 'offers')
  const seen = new Set(w.hadBands)
  const all = BANDS.map((_, i) => i)
  w.offers = SLOTS[w.day].map((slot) => {
    const [cheap, dear] = slot.map((pull) => {
      const right = all.filter(i => BANDS[i]!.pull === pull)
      const fresh = right.filter(i => !seen.has(i))
      const band = rng.pick(fresh.length > 0 ? fresh : right)
      seen.add(band)
      return band
    }) as [number, number]
    return [cheap, dear]
  })
}

export type Picks = readonly [0 | 1, 0 | 1, 0 | 1]
export const billOf = (w: Weekend, picks: Picks): number[] => w.offers.map((two, i) => two[picks[i]!])
export const billCost = (w: Weekend, picks: Picks): number => billOf(w, picks).reduce((sum, band) => sum + BANDS[band]!.cost, 0)

/** Books the three bands, if you can pay them. */
export function bookBands(w: Weekend, picks: Picks): boolean {
  const cost = billCost(w, picks)
  if (w.phase !== 'book' || cost > w.money)
    return false
  w.bill = billOf(w, picks)
  w.hadBands.push(...w.bill)
  w.money -= cost
  w.spent += cost
  w.phase = 'build'
  return true
}

export function openGates(w: Weekend) {
  if (w.phase !== 'build')
    return
  settleKit(w)
  Object.assign(w, { phase: 'live', t: 0, took: 0, left: 0, moods: [], moans: newMoans(), tally: newTally(), jobs: [], marks: [], silentUntil: 0, asking: -1, lastPull: -99, run: 0, lastFlop: -99 })
  w.tick++
  w.people = newCrowd(w, DAYS[w.day].people)
  planTroubles(w)
  forgetFlows(w)
}

/** Moves everything on by a thirtieth of a second. Says what stopped it, if anything did. */
export function step(w: Weekend, events: FieldEvent[]): 'on' | 'trouble' | 'over' {
  if (w.phase !== 'live')
    return 'over'
  if (w.asking >= 0 || meetTrouble(w))
    return 'trouble'
  const dt = STEP
  const wasRaining = raining(w)
  w.t += dt
  w.tick++
  const rain = raining(w)
  if (rain !== wasRaining)
    events.push({ kind: 'rain', on: rain })
  weather(w, rain, dt)
  if (w.tick % 6 === 0)
    ooze(w, dt * 6)
  for (const stall of w.stalls) {
    if (stall.type === 'slide' && rain)
      stall.fill = Math.min(1, stall.fill + SLIDE.rain * dt)
  }
  stepLines(w, dt, events)
  const { mood, count } = stepPeople(w, dt, events)
  stepCrews(w, dt, events)
  driveTractor(w, dt, events)
  if (count > 0) {
    w.mood = mood / count
    if (Math.floor(w.t) !== Math.floor(w.t - dt))
      w.moods.push(w.mood)
  }
  if (w.run > 0 && w.t - w.lastPull > FUN.runWithin)
    w.run = 0
  if ((w.t >= DAY.seconds && w.left >= w.people.length) || w.t >= DAY.seconds + DAY.overtime) {
    shutGates(w)
    return 'over'
  }
  return 'on'
}

export const averageOf = (moods: readonly number[]) => moods.reduce((sum, mood) => sum + mood, 0) / Math.max(1, moods.length)
/** Three stars from 64, two from 55, one from 45. A whisker under is under. */
export const starsFor = (mood: number) => MOOD.stars.filter(least => mood >= least - 1e-9).length

function shutGates(w: Weekend) {
  const mood = averageOf(w.moods)
  let muddiest = { person: 0, muck: 0 }
  for (const { id, muck } of w.people) {
    if (muck > muddiest.muck)
      muddiest = { person: id, muck }
  }
  w.results.push({ mood, stars: starsFor(mood), took: w.took, moans: { ...w.moans }, line: [...w.moods], bands: [...w.bill], tally: { ...w.tally }, muddiest })
  w.phase = 'night'
  w.tractor.path = []
  w.tractor.lead = 0
}

/** The two things that spoiled the day most, worst first. Nothing anybody would bother to mention is left out. */
export function worstMoans(moans: Record<Moan, number>): Moan[] {
  return (Object.entries(moans) as [Moan, number][]).filter(([, much]) => much > 30).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([moan]) => moan)
}

/** The crowd goes, the field dries a bit, and tomorrow's ticket money comes in. */
export function nextDay(w: Weekend): boolean {
  if (w.phase !== 'night' || w.day === 2)
    return false
  w.day = (w.day + 1) as 1 | 2
  w.money += DAYS[w.day].tickets
  for (let cell = 0; cell < w.mud.length; cell++)
    w.mud[cell] = w.mud[cell]! * MUD.overnight
  for (let square = 0; square < w.muck.length; square++)
    w.muck[square] = w.muck[square]! * MUD.overnightBoards
  for (const square of w.holes)
    w.solid[square] = 0
  Object.assign(w, { phase: 'book', t: 0, people: [], jobs: [], marks: [], holes: [], due: [], bill: [], silentUntil: 0, left: 0, spent: 0 })
  w.crews.forEach((crew, i) => Object.assign(crew, { x: 1 + i * 0.95, y: GH - 0.9, job: 0, path: [] }))
  w.tractor.load = 0
  w.tick++
  makeOffers(w)
  forgetFlows(w)
  return true
}

export const starsOf = (w: Weekend) => w.results.reduce((sum, { stars }) => sum + stars, 0)
export const isOver = (w: Weekend) => w.phase === 'night' && w.day === 2

/** Whether a weekend that ended like this gets you a field, and what is missing if not. */
export function canHire(field: FieldIndex, stars: number, money: number): 'yes' | 'stars' | 'money' {
  const { stars: least, price } = FIELDS[field]
  return stars < least ? 'stars' : money < price ? 'money' : 'yes'
}

export const nothingOn = (w: Weekend, gx: number, gy: number) => !w.solid[at(gx, gy)] && !w.boards[at(gx, gy)]
export const sizeOf = (type: keyof typeof KIT): [number, number] => [KIT[type].w, KIT[type].h]
