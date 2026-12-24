import type { Balance, TourRaceId } from '../balance'
import type { CareerConfig, Race } from '../career/config'
import type { Patch, Surface } from '../track'
import type { HouseRule, TourConfig, TourRaceKind } from './config'
import type { HouseEntry } from './houses'
import type { TourState } from './state'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import { DEFAULT_BALANCE, isTourRace, roomOf } from '../balance'
import { DEFAULT_CAREER } from '../career/config'
import { routeOf } from '../career/run'
import { blueprintsFor } from '../moving'
import { CIRCUITS } from '../track'
import { DEFAULT_TOUR, TOUR_RACE_KINDS } from './config'
import { HOUSES } from './houses'

/** A house as the rules see it: what it pays and charges, and the races there. House 0 is the first house. */
export interface Place {
  house: number
  balance: Balance
  career: CareerConfig
}

export const RACES_IN_ROOM = TOUR_RACE_KINDS.length

/** What is written down for a house. After the last one the tour goes round again. */
export function houseEntry(house: number): HouseEntry {
  return HOUSES[(house - 1) % HOUSES.length]!
}

export function tourRaceId(house: number, number: number): TourRaceId {
  return `tour-${house}-${number}`
}

/** The last race in a house: a medal in it wins the house. */
export function lastRaceOf(house: number): TourRaceId {
  return tourRaceId(house, houseEntry(house).rooms.length * RACES_IN_ROOM)
}

/** The nth of `percents` of `value`, one after another, as a whole number and never nothing. */
function scaled(value: number, ...percents: (number | undefined)[]) {
  return Math.max(1, Math.round(percents.reduce<number>((total, percent) => total * (percent ?? 100) / 100, value)))
}

/** A price to two figures: 4.2M, never 4,183,207. */
function tidy(price: number): number {
  const unit = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, price))) - 1)
  return Math.round(price / unit) * unit
}

/** The first house's balance with this one's prices, circuits and rules in place of its own. */
function balanceFor(house: number, tour: TourConfig, home: Balance): Balance {
  const entry = houseEntry(house)
  const { economy } = tour
  const rules = entry.rules.map(id => tour.rules[id])
  const all = (pick: (rule: HouseRule) => number | undefined) => rules.map(pick)
  const blueprints = blueprintsFor(home, economy.pitch.firstLaps + (house - 1) * economy.pitch.laps)
  const dearer = 1 + blueprints * home.moving.percent / 100
  const price = (base: number, ...percents: (number | undefined)[]) => tidy(scaled(base * dearer, ...percents))
  const upgrade = (id: 'motor' | 'tap' | 'car' | 'sponsor') => ({
    ...home.upgrades[id],
    base: price(economy.upgrades[id].base, ...all(rule => rule.price?.[id])),
    growthPercent: economy.upgrades[id].growthPercent,
    shownAt: 0,
  })
  const perk = (kind: keyof Balance['perks'], ...percents: (number | undefined)[]) => ({ ...home.perks[kind], value: scaled(home.perks[kind].value, ...percents) })
  const gap = all(rule => rule.batteryGap)
  const paid = all(rule => rule.batteryPay)
  const prizes = all(rule => rule.prizes)
  return {
    ...home,
    pay: { ...economy.pay, tapPercent: scaled(100, ...all(rule => rule.tapPay)) },
    lucky: { oneIn: scaled(home.lucky.oneIn, ...all(rule => rule.luckyOneIn)), times: scaled(home.lucky.times, ...all(rule => rule.luckyTimes)) },
    turbo: { ...home.turbo, taps: scaled(home.turbo.taps, ...all(rule => rule.turboTaps)), ms: scaled(home.turbo.ms, ...all(rule => rule.turboMs)) },
    battery: {
      ...home.battery,
      minGapMs: scaled(home.battery.minGapMs, ...gap),
      maxGapMs: scaled(home.battery.maxGapMs, ...gap),
      seconds: scaled(home.battery.seconds, ...paid),
      taps: scaled(home.battery.taps, ...paid),
    },
    upgrades: { motor: upgrade('motor'), tap: upgrade('tap'), car: upgrade('car'), sponsor: upgrade('sponsor') },
    tracks: economy.tracks.map((track, index) => ({
      ...track,
      id: entry.rooms[index]!,
      price: index === 0 ? 0 : price(track.price),
      crewTaps: scaled(track.crewTaps, ...all(rule => rule.crewTaps)),
      needs: index === 0 ? null : tourRaceId(house, index * RACES_IN_ROOM),
    })),
    tracksShownAt: 0,
    perks: {
      ...home.perks,
      'turbo-taps': perk('turbo-taps', ...all(rule => rule.turboTaps)),
      'turbo-ms': perk('turbo-ms', ...all(rule => rule.turboMs)),
      'crew-taps': perk('crew-taps', ...all(rule => rule.crewTaps)),
      'lucky': perk('lucky', ...all(rule => rule.luckyOneIn)),
      'laps': perk('laps', ...all(rule => rule.lapPay)),
    },
    prizes: {
      bronze: scaled(economy.prizes.bronze, ...prizes),
      silver: scaled(economy.prizes.silver, ...prizes),
      gold: scaled(economy.prizes.gold, ...prizes),
      races: [...economy.prizes.races],
      firstRoom: price(economy.prizes.firstRoom),
    },
  }
}

type Rng = ReturnType<typeof createRng>

/** Puts a stretch of `surface` on the road where nothing else is, or in place of what is there when it does not fit. */
function lay(own: readonly Patch[], surface: Surface, percent: number, rng: Rng): Patch[] {
  const starts = Array.from({ length: Math.floor((96 - percent) / 2) }, (_, index) => 2 + index * 2)
    .filter(from => own.every(each => (from + percent) / 100 <= each.from || from / 100 >= each.to))
  if (starts.length === 0)
    return [{ surface, from: 0.04, to: (4 + percent) / 100 }]
  const from = rng.pick(starts)
  return [...own, { surface, from: from / 100, to: (from + percent) / 100 }].sort((a, b) => a.from - b.from)
}

function racesFor(house: number, tour: TourConfig, career: CareerConfig): Race[] {
  const entry = houseEntry(house)
  const quicker = Math.min(house - 1, tour.rivals.houses - 1) * tour.rivals.perHouse
  const rivals = tour.rivals.first.map(percent => percent - quicker)
  return entry.rooms.flatMap((layout, roomIndex) => {
    const rng = createRng(hashSeed('tour', house, roomIndex))
    const [first, ...rest] = TOUR_RACE_KINDS
    const last = rest.pop()!
    const kinds: TourRaceKind[] = [first, ...rng.shuffle(rest), last]
    return kinds.map((kind, index): Race => {
      const own = CIRCUITS[layout].patches
      const long = () => rng.int(tour.stretch.least, tour.stretch.most)
      // A sprint is swept clean first. The two on the house's own road have that as well as what is always there.
      const patches = kind === 'slalom'
        ? lay(own, 'cones', long(), rng)
        : kind === 'road' || kind === 'relay' ? lay(own, entry.road, long(), rng) : kind === 'sprint' ? [] : [...own]
      const { length } = routeOf({ layout }, false)
      const number = roomIndex * RACES_IN_ROOM + index + 1
      return {
        id: tourRaceId(house, number),
        kind,
        number: index + 1,
        room: roomOf(layout),
        layout,
        // About how fast a car gets round, once the bends have had their share.
        laps: Math.max(2, Math.round(tour.races[kind].seconds * career.speed * tour.lapSpeed / 100 / length)),
        patches,
        ...(kind === 'traffic' ? { traffic: rng.int(tour.trafficLaps.least, tour.trafficLaps.most) } : {}),
        level: tour.levels[number - 1]!,
        needs: number === 1 ? null : tourRaceId(house, number - 1),
        rivals,
      }
    })
  })
}

const HOME: Place = { house: 0, balance: DEFAULT_BALANCE, career: DEFAULT_CAREER }
const places = new Map<number, Place>([[0, HOME]])

/** House `house`, worked out once. Its career holds the season's races too: they can still be run on tour. */
export function placeFor(house: number): Place {
  let place = places.get(house)
  if (!place) {
    const races = racesFor(house, DEFAULT_TOUR, DEFAULT_CAREER)
    place = { house, balance: balanceFor(house, DEFAULT_TOUR, DEFAULT_BALANCE), career: { ...DEFAULT_CAREER, races: [...races, ...DEFAULT_CAREER.races] } }
    places.set(house, place)
  }
  return place
}

/** Where the player is now, and so the numbers everything runs on. */
export function placeOf(state: { tour: Pick<TourState, 'house'> }): Place {
  return placeFor(state.tour.house)
}

/** The races of the house itself, in order: the season's in the first one, thirty on tour. */
export function racesHere(place: Place): Race[] {
  return place.house === 0 ? [...place.career.races] : place.career.races.filter(race => isTourRace(race.id))
}

/** A race of house `house` by its id, or undefined when it is not one of its own. */
export function findRaceOnTour(house: number, id: string): Race | undefined {
  return racesHere(placeFor(house)).find(race => race.id === id)
}
