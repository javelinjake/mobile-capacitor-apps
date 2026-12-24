import type { Plan } from '../state'
import type { FittedPart } from '../tour/parts'
import type { Route, Surface } from '../track'
import type { CareerConfig, Effect, Race } from './config'
import { PART_GAINS } from '../tour/parts'
import { buildRoute, CIRCUITS, pointAt, SECTOR_FRACTIONS } from '../track'
import { SETUP_IDS } from './config'

/** Where time goes in a race, so a result can say what cost the most. */
export type Cause = 'straight' | 'bend' | 'climb' | 'descent' | 'traffic' | 'swap' | 'pass' | Surface

/** One car's whole race. */
export interface Run {
  laps: number
  slices: number
  /** Milliseconds at the end of each slice of each lap, rising to `ms`. A stop is a jump at the end of a lap. */
  clock: Float64Array
  ms: number
  /** Time in each third of the lap, over all laps, stops left out. */
  sectors: [number, number, number]
  /** Battery changes, as the laps (from 1) they come at the end of. */
  stops: number[]
  by: Partial<Record<Cause, number>>
}

interface Slice {
  metres: number
  kind: 'straight' | 'bend'
  /** Percent of speed the shape of the road allows, before the plan. */
  base: number
  slope: 'climb' | 'descent' | null
  surface: Surface | null
}

const routes = new Map<string, Route>()

/** The route a plan drives. Built once each: the circuits never change. */
export function routeOf(race: Pick<Race, 'layout'>, other: boolean): Route {
  const circuit = CIRCUITS[race.layout]
  const definition = other && circuit.other ? circuit.other : circuit.route
  let route = routes.get(definition.id)
  if (!route) {
    route = buildRoute(definition)
    routes.set(definition.id, route)
  }
  return route
}

export function patchesOf(race: Race) {
  return race.patches ?? CIRCUITS[race.layout].patches
}

const lapsWorkedOut = new WeakMap<Race, [Slice[]?, Slice[]?]>()

/** A race's lap in slices. Kept for as long as the race is: comparing plans asks for the same lap many times over. */
function lapSlices(career: CareerConfig, race: Race, other: boolean): Slice[] {
  let ways = lapsWorkedOut.get(race)
  if (!ways)
    lapsWorkedOut.set(race, ways = [])
  return ways[other ? 1 : 0] ??= workOutLap(career, race, other)
}

function workOutLap(career: CareerConfig, race: Race, other: boolean): Slice[] {
  const route = routeOf(race, other)
  const { bend, slope } = career
  return Array.from({ length: career.slices }, (_, index) => {
    const at = (index + 0.5) / career.slices
    const point = pointAt(route, at * route.length)
    const surface = patchesOf(race).find(each => at >= each.from && at < each.to)?.surface ?? null
    const own = point.curvature === 0 ? Number.POSITIVE_INFINITY : 1 / Math.abs(point.curvature)
    const radius = surface === 'cones' ? Math.min(own, bend.coneRadius) : own
    const bendy = radius < bend.straightFrom
    let base = bendy ? Math.min(100, bend.least + bend.perMetre * radius) : 100
    const steep = Math.abs(point.grade) > slope.flat
    if (steep)
      base *= point.grade > 0 ? 1 - point.grade * slope.up / 100 : 1 - point.grade * slope.down / 100
    if (surface)
      base *= career.surfaces[surface] / 100
    return { metres: route.length / career.slices, kind: bendy ? 'bend' : 'straight', base, slope: steep ? point.grade > 0 ? 'climb' : 'descent' : null, surface }
  })
}

/** What a race part does at its level, as an effect: what each level adds, that many times. */
export function partEffect({ id, level }: FittedPart): Effect {
  const { surfaces, ...gains } = PART_GAINS[id]
  const at = (gain: number) => 100 + gain * level
  return {
    ...Object.fromEntries(Object.entries(gains).map(([key, gain]) => [key, at(gain)])),
    ...(surfaces ? { surfaces: Object.fromEntries(Object.entries(surfaces).map(([key, gain]) => [key, at(gain)])) } : {}),
  }
}

/** What a plan does to the car: its set-up, the room's decision and the race parts, one on top of the other. */
function effectsOf(career: CareerConfig, race: Race, plan: Plan): Effect[] {
  const option = career.options[race.room].find(each => each.id === plan.option)
  return [career.setups[plan.setup], ...(option ? [option.effect] : []), ...(plan.parts ?? []).map(partEffect)]
}

const share = (percent: number | undefined) => (percent ?? 100) / 100

/** Runs one car through the race. `pace` is its speed as a percentage of the race's own level. */
export function runRace(career: CareerConfig, race: Race, plan: Plan, pace = 100): Run {
  const effects = effectsOf(career, race, plan)
  const lap = lapSlices(career, race, effects.some(effect => effect.other))
  const total = race.laps * career.slices
  const speeds = new Float64Array(total)
  for (let index = 0; index < total; index++) {
    const slice = lap[index % career.slices]!
    const number = Math.floor(index / career.slices) + 1
    let speed = career.speed * slice.base / 100 * pace / 100
    if (number <= (race.traffic ?? 0))
      speed *= career.traffic / 100
    for (const effect of effects) {
      speed *= share(effect[slice.kind])
      if (slice.slope)
        speed *= share(effect[slice.slope])
      if (slice.surface)
        speed *= share(effect.surfaces?.[slice.surface])
      if (number <= (race.traffic ?? 0))
        speed *= share(effect.traffic)
      for (const stage of effect.stages ?? []) {
        if (number >= stage.from && number <= (stage.to ?? race.laps))
          speed *= share(stage.all) * share(slice.surface ? stage.surfaces?.[slice.surface] : undefined)
      }
    }
    speeds[index] = speed
  }

  const range = effects.reduce((metres, effect) => metres * share(effect.range), career.battery.metres)
  const lapMetres = lap[0]!.metres * career.slices
  const lapsEach = Math.max(1, Math.floor(range / lapMetres))
  const swapMs = effects.reduce((ms, effect) => ms * share(effect.swap), career.battery.swapMs)
  const passMs = effects.reduce((ms, effect) => ms + (effect.passMs ?? 0), 0)

  const run: Run = { laps: race.laps, slices: career.slices, clock: new Float64Array(total), ms: 0, sectors: [0, 0, 0], stops: [], by: {} }
  const spend = (cause: Cause, ms: number) => {
    run.by[cause] = (run.by[cause] ?? 0) + ms
    run.ms += ms
  }
  for (let index = 0; index < total; index++) {
    const slice = lap[index % career.slices]!
    const number = Math.floor(index / career.slices) + 1
    // A car takes a moment to gather speed and to lose it: each slice runs at the average of its neighbours.
    const speed = ((speeds[index - 1] ?? speeds[index]!) + 2 * speeds[index]! + (speeds[index + 1] ?? speeds[index]!)) / 4
    const ms = slice.metres / speed * 1000
    const passing = number === race.laps ? passMs / career.slices : 0
    const at = (index % career.slices + 0.5) / career.slices
    run.sectors[SECTOR_FRACTIONS.findIndex(end => at < end) as 0 | 1 | 2] += ms + passing
    spend(number <= (race.traffic ?? 0) ? 'traffic' : slice.surface ?? slice.slope ?? slice.kind, ms)
    if (passing > 0)
      spend('pass', passing)
    if ((index + 1) % career.slices === 0 && number < race.laps && number % lapsEach === 0) {
      run.stops.push(number)
      spend('swap', swapMs)
    }
    run.clock[index] = run.ms
  }
  return run
}

/** Every plan a race can be run with, all with the same race parts on the car. */
export function plansFor(career: CareerConfig, race: Race, parts?: Plan['parts']): Plan[] {
  const options = career.options[race.room]
  const choices = options.length > 0 ? options.map(option => option.id) : [null]
  return SETUP_IDS.flatMap(setup => choices.map(option => ({ setup, option, ...(parts ? { parts } : {}) })))
}

/** Laps done by a run `ms` after the start, from 0 to its number of laps. Stands still during a stop. */
export function lapsDone(run: Run, ms: number): number {
  if (ms <= 0)
    return 0
  if (ms >= run.ms)
    return run.laps
  let low = 0
  let high = run.clock.length - 1
  while (low < high) {
    const mid = (low + high) >> 1
    if (run.clock[mid]! >= ms)
      high = mid
    else
      low = mid + 1
  }
  const from = low === 0 ? 0 : run.clock[low - 1]!
  // A stop is part of the last slice of its lap: the car reaches the line first, then waits.
  const lap = Math.floor(low / run.slices) + 1
  const stop = (low + 1) % run.slices === 0 && run.stops.includes(lap) ? stopMs(run) : 0
  const moving = run.clock[low]! - from - stop
  return (low + Math.min(1, (ms - from) / moving)) / run.slices
}

function stopMs(run: Run): number {
  return run.stops.length > 0 ? (run.by.swap ?? 0) / run.stops.length : 0
}

/** Whether a run is standing at a stop `ms` after the start. */
export function isStopped(run: Run, ms: number): boolean {
  return run.stops.some((lap) => {
    const end = run.clock[lap * run.slices - 1]!
    return ms < end && ms >= end - stopMs(run)
  })
}
