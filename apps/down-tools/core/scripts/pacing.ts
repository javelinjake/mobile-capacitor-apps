/**
 * Plays the game with a pretend player and prints when things happen: `pnpm pacing [taps a second] [days]`.
 *
 * The first hour is played in one go. After that it is five visits a day of eight minutes, with the hole digging itself
 * in between. A hole is filled in when it would at least double what has been learned, or has stopped getting anywhere.
 */
import type { Balance, DigState } from '../src'
import process from 'node:process'
import { coursesThrough, CREW_IDS, crewPower, depthAt, fillIn, BALANCE as GAME, isThrough, knowHowFor, newDig, settle, SITES, sitesOpen, tap } from '../src'
import { shop, study } from '../src/robot'

const STEP = 1000
/** `TRY='{"crewDearer":1.14}'` plays with other numbers. */
const BALANCE: Balance = merge(GAME, JSON.parse(process.env.TRY ?? '{}')) as Balance
const TAPS = Number(process.argv[2] ?? 3)
const DAYS = Number(process.argv[3] ?? 21)

let state: DigState = newDig(BALANCE, 7)
let clock = 0
let active = 0
const seen = new Set<string>()
const metres = (course: number) => `${depthAt(BALANCE, course).toPrecision(4)} m`
const when = () => clock < 36e5 ? `${(clock / 6e4).toFixed(1)} min` : `${(clock / 864e5).toFixed(2)} d`
const say = (what: string) => console.log(`${when().padStart(9)}  played ${(active / 36e5).toFixed(2)} h  #${state.holes} course ${state.course} (${metres(state.course)})  ${what}`)
function once(key: string, what: string) {
  if (!seen.has(key)) {
    seen.add(key)
    say(what)
  }
}

let owed = 0
let lastCourse = { at: 0, course: 0 }

function play(ms: number) {
  for (let at = 0; at < ms; at += STEP) {
    const result = settle(state, BALANCE, STEP)
    state = result.state
    note(result.events)
    owed += TAPS * STEP / 1000
    while (owed >= 1) {
      owed--
      const tapped = tap(state, BALANCE)
      state = tapped.state
      note(tapped.events)
    }
    for (let n = 0; n < 6; n++) {
      const next = shop(state, BALANCE, TAPS)
      if (next === state)
        break
      for (const id of CREW_IDS) {
        if (next.crew[id] > 0)
          once(`${next.holes > 0 ? 'again' : ''}${id}`, `hired ${id}`)
      }
      if (next.gear.tool % 10 === 0 && next.gear.tool !== state.gear.tool && next.holes === 0)
        say(`tool ${next.gear.tool / 10}`)
      state = next
    }
    clock += STEP
    active += STEP
    if (clock % 6e4 < STEP) {
      const going = state.course - lastCourse.course
      if (state.holes === 0 && clock < 72e5 && clock % 3e5 < STEP)
        say(`${going} courses this minute, money ${state.money.toExponential(1)}`)
      lastCourse = { at: clock, course: state.course }
      const gain = knowHowFor(state, BALANCE)
      if (isThrough(state, BALANCE) || (going <= 1 && gain > Math.max(5, state.learned * 0.6)))
        refill(gain)
    }
  }
}

function refill(gain: number) {
  const through = isThrough(state, BALANCE)
  say(`${through ? 'THROUGH! ' : ''}fills it in for ${gain} (learned ${state.learned + gain})`)
  const result = fillIn(state, BALANCE, gain, through ? sitesOpen(1).at(-1)! : state.site)
  if (!result.ok)
    throw new Error(result.reason)
  state = study(result.state, BALANCE)
  lastCourse = { at: clock, course: state.course }
}

function note(events: ReturnType<typeof settle>['events']) {
  for (const event of events) {
    if (event.kind === 'place' && event.first)
      say(`found ${event.place}`)
    if (event.kind === 'dave' && state.daves < 4)
      say(`passed Dave (${state.daves})`)
    if (event.kind === 'find' && Object.keys(state.shelf).length < 4)
      say(`dug up ${event.find}`)
  }
}

console.log(SITES.map(site => `${site.id}: ${coursesThrough(BALANCE, site)} courses`).join(', '))
play(36e5)
for (let day = 0; day < DAYS && state.through < 2; day++) {
  for (let visit = 0; visit < 5; visit++) {
    const gap = 3 * 36e5
    const away = settle(state, BALANCE, gap, 'away')
    clock += gap
    state = away.state
    note(away.events)
    play(8 * 6e4)
  }
  say(`end of day ${day + 1}: shelf ${Object.keys(state.shelf).length}, know-how ${state.learned}, crew ${CREW_IDS.map(id => state.crew[id]).join('/')}, top ${CREW_IDS.reduce((a, b) => crewPower(state, BALANCE, a) > crewPower(state, BALANCE, b) ? a : b)}`)
}

function merge(into: unknown, from: unknown): unknown {
  if (typeof into !== 'object' || into === null || Array.isArray(into) || typeof from !== 'object' || from === null)
    return from
  return { ...into, ...Object.fromEntries(Object.entries(from).map(([key, value]) => [key, merge((into as Record<string, unknown>)[key], value)])) }
}
