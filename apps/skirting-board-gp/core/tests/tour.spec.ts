import type { EconomyState, Medal, RaceId } from '../src'
import { describe, expect, it } from 'vitest'
import { seasonWon } from '../scripts/tour'
import { ALL_ROOM_IDS, blueprintsFor, buildTrack, claimJob, DEFAULT_BALANCE, DEFAULT_TOUR, economyProblems, finishRace, goldCount, HOUSES, housesWon, houseWon, improvePart, isRaceOpen, isTourRace, jobsNow, lapValue, lastRaceOf, LAYOUT_IDS, MAX_COINS, MAX_PART_LEVEL, moveOn, movingOffer, nextJobMs, nextStep, parseBalance, PART_GAINS, PART_IDS, partEffect, partPrice, placeFor, placeOf, plansFor, prizeFor, raceById, raceOutcome, racesHere, rankPlans, rewardFor, ROOM_IDS, roomOf, roomsReached, runRace, settle, SETUP_IDS, slotsIn, tapValue, teamLevel, togglePart, TOUR_LAYOUT_IDS, tourRaceId, upgradePrice, yearOf } from '../src'

const HOUR = 3_600_000
const houses = HOUSES.map((_, index) => index + 1)
const everyRace = houses.flatMap((house) => {
  const place = placeFor(house)
  return racesHere(place).map(race => ({ race, career: place.career }))
})
/** Every plan for every race, quickest first: the slow part, so worked out once for all the tests that ask. */
const everyRanking = everyRace.map(({ race, career }) => ({ race, career, plans: rankPlans(career, race) }))

function ok<T extends { ok: boolean }>(result: T): Extract<T, { ok: true }> {
  if (!result.ok)
    throw new Error(JSON.stringify(result))
  return result as Extract<T, { ok: true }>
}

/** A team in `house` with its first `won` races won and every circuit up. */
function onTour(house: number, won = 0, patch: Partial<EconomyState> = {}): EconomyState {
  let state = ok(moveOn(seasonWon(7), 0)).state
  for (let next = 1; next < house; next++)
    state = ok(moveOn({ ...state, medals: { ...state.medals, [lastRaceOf(next)]: 3 } }, next)).state
  const medals = Object.fromEntries(Array.from({ length: won }, (_, index) => [tourRaceId(house, index + 1), 3]))
  return { ...state, track: 5, medals: { ...state.medals, ...medals } as Partial<Record<RaceId, Medal>>, level: { motor: 40, tap: 85, car: 0, sponsor: 85 }, ...patch }
}

describe('the houses', () => {
  it('are twelve a year for three years, six different rooms in each, a year ending in the dining room', () => {
    expect(HOUSES).toHaveLength(36)
    HOUSES.forEach(({ rooms, rules }, index) => {
      expect(new Set(rooms).size, `house ${index + 1}`).toBe(6)
      expect(rooms.at(-1) === 'cup', `house ${index + 1}`).toBe((index + 1) % 12 === 0)
      // Never straight back into the room just left.
      expect(rooms[0]).not.toBe(HOUSES[index - 1]?.rooms.at(-1))
      expect(rules.length).toBe(index === 0 ? 0 : index < 24 ? 1 : 2)
      expect(new Set(rules).size).toBe(rules.length)
    })
    expect([yearOf(1), yearOf(12), yearOf(13), yearOf(36)]).toEqual([{ year: 1, month: 1 }, { year: 1, month: 12 }, { year: 2, month: 1 }, { year: 3, month: 12 }])
  })

  it('go to every room there is, with something never seen before still to come in the third year', () => {
    const met = new Map<string, number>()
    HOUSES.forEach(({ rooms }, index) => rooms.forEach(room => met.set(room, met.get(room) ?? index + 1)))
    expect([...met.keys()].sort()).toEqual(LAYOUT_IDS.filter(id => !['bedroom', 'flyover', 'desk'].includes(id)).sort())
    expect(new Set(LAYOUT_IDS.map(roomOf))).toEqual(new Set(ALL_ROOM_IDS))
    expect(TOUR_LAYOUT_IDS.map(id => met.get(id))).toEqual([1, 4, 14, 8, 19, 26])
  })

  it('each have a balance that holds together and stays inside what a save can count', () => {
    for (const house of [...houses, 37, 72]) {
      const { balance } = placeFor(house)
      expect(() => parseBalance(balance), `house ${house}`).not.toThrow()
      expect(balance.tracks.at(-1)!.price).toBeLessThan(MAX_COINS / 10)
      expect(upgradePrice(balance, 'tap', 84)).toBeLessThan(MAX_COINS / 5)
    }
  })

  it('each pay in a way of their own', () => {
    const kinds = HOUSES.map(({ rules }) => rules.join('+'))
    expect(new Set(kinds).size).toBeGreaterThanOrEqual(20)
    const house = (rule: string) => placeFor(HOUSES.findIndex(({ rules }) => rules.length === 1 && rules[0] === rule) + 1).balance
    const [plain, taps, laps] = [placeFor(1).balance, house('taps'), house('laps')]
    const team = { ...onTour(1), blueprints: 0 }
    expect(tapValue(team, taps)).toBe(tapValue(team, plain) * 3)
    expect(lapValue(team, laps)).toBeGreaterThan(lapValue(team, plain))
    expect(house('turbo').perks['turbo-taps'].value).toBeLessThan(plain.perks['turbo-taps'].value)
    expect(house('batteries').battery.maxGapMs).toBeLessThan(plain.battery.maxGapMs)
  })

  it('go round again after the last, no easier', () => {
    expect(placeFor(37).balance.tracks.map(track => track.id)).toEqual(HOUSES[0]!.rooms)
    expect(racesHere(placeFor(37))[0]!.id).toBe('tour-37-1')
    expect(racesHere(placeFor(37))[0]!.rivals).toEqual(racesHere(placeFor(36))[0]!.rivals)
  })
})

describe('the races on tour', () => {
  it('are a thousand and eighty, each asking more of the team than the one before it', () => {
    expect(everyRace).toHaveLength(1080)
    expect(new Set(everyRace.map(({ race }) => race.id)).size).toBe(1080)
    for (const house of houses) {
      const races = racesHere(placeFor(house))
      races.forEach((race, index) => {
        expect(race.needs).toBe(races[index - 1]?.id ?? null)
        expect(race.level).toBeGreaterThan(races[index - 1]?.level ?? 0)
        expect(roomOf(HOUSES[house - 1]!.rooms[Math.floor(index / 5)]!)).toBe(race.room)
        expect(race.number).toBe(index % 5 + 1)
      })
    }
  })

  it('last from ten seconds to a minute, and always leave more than one good plan and a poor one', () => {
    for (const { race, career, plans } of everyRanking) {
      expect(plans[0]!.ms, race.id).toBeGreaterThan(9000)
      expect(plans.at(-1)!.ms, race.id).toBeLessThan(65_000)
      expect(plans[1]!.ms / plans[0]!.ms, race.id).toBeLessThan(1 + career.push.percent / 100)
      expect(plans.at(-1)!.ms / plans[0]!.ms, race.id).toBeGreaterThan(1.015)
    }
  })

  it('lay their surfaces in order and inside the lap', () => {
    for (const { race } of everyRace) {
      race.patches!.forEach((patch, index, all) => {
        expect(patch.from, race.id).toBeGreaterThanOrEqual(all[index - 1]?.to ?? 0)
        expect(patch.to, race.id).toBeGreaterThan(patch.from)
        expect(patch.to, race.id).toBeLessThanOrEqual(1)
      })
    }
  })

  it('give every set-up and every answer to a room\'s question its races to win', () => {
    const winners = everyRanking.map(({ race, plans }) => ({ room: race.room, plan: plans[0]!.plan }))
    for (const setup of SETUP_IDS)
      expect(winners.filter(({ plan }) => plan.setup === setup).length, setup).toBeGreaterThan(100)
    const { career } = placeFor(1)
    for (const room of ALL_ROOM_IDS) {
      for (const option of career.options[room])
        expect(winners.filter(each => each.room === room && each.plan.option === option.id).length, `${room} ${option.id}`).toBeGreaterThan(0)
    }
  })

  it('can all be won with gold by the right plan and tapping, but need race parts to be won without', () => {
    for (const { race, career, plans } of everyRanking)
      expect(raceOutcome(career, race.id, plans[0]!.plan, race.level, career.push.taps).medal, race.id).toBe(3)
    const last = racesHere(placeFor(36))[20]!
    const { career } = placeFor(36)
    const { plan } = rankPlans(career, last)[0]!
    expect(raceOutcome(career, last.id, plan, last.level, 0).medal).toBeLessThan(3)
    expect(raceOutcome(career, last.id, { ...plan, parts: [{ id: 'gold-axle', level: 4 }, { id: 'silver-cog', level: 4 }] }, last.level, 0).medal).toBe(3)
  })

  it('open one after another, and the last of a room opens the next room', () => {
    const { balance, career } = placeFor(1)
    const start = { ...onTour(1), track: 0, coins: balance.tracks[1]!.price, gross: MAX_COINS }
    expect(roomsReached(start, balance)).toEqual([roomOf(balance.tracks[0]!.id)])
    expect([1, 2, 6].map(number => isRaceOpen(start, balance, career, tourRaceId(1, number)))).toEqual([true, false, false])
    expect(buildTrack(start, balance, balance.tracks[1]!.id)).toEqual({ ok: false, reason: 'hidden' })
    expect(nextStep(start, balance, career)).toEqual({ kind: 'race', race: 'tour-1-1' })
    const room = { ...start, medals: { ...start.medals, ...Object.fromEntries([1, 2, 3, 4, 5].map(number => [tourRaceId(1, number), 1])) } as EconomyState['medals'] }
    expect(nextStep(room, balance, career)).toMatchObject({ kind: 'build', track: { id: balance.tracks[1]!.id } })
    expect(buildTrack(room, balance, balance.tracks[1]!.id).ok).toBe(true)
  })

  it('leave the season\'s races open for their medals, which pay no coins', () => {
    const state = onTour(3)
    const { balance, career } = placeOf(state)
    expect(isRaceOpen(state, balance, career, 'kitchen-2')).toBe(true)
    expect(isRaceOpen(state, balance, career, 'tour-2-1')).toBe(false)
    expect(prizeFor(state, balance, raceById(career, 'kitchen-2'), 3)).toBe(0)
    const plan = rankPlans(career, raceById(career, 'kitchen-2'))[0]!.plan
    expect(finishRace(state, balance, career, 'kitchen-2', plan, 200, 0)).toMatchObject({ ok: true, prize: 0, cogs: 0, better: true, state: { coins: state.coins, medals: { 'kitchen-2': 3 } } })
  })
})

describe('going on', () => {
  it('needs the House cup, then the last race of each house', () => {
    const { 'cup-1': _cup, ...medals } = seasonWon(7).medals
    expect(moveOn({ ...seasonWon(7), medals }, 0)).toEqual({ ok: false, reason: 'hidden' })
    expect(moveOn(onTour(1, 29), 1)).toEqual({ ok: false, reason: 'hidden' })
    expect(moveOn(onTour(1, 30), 2)).toEqual({ ok: false, reason: 'stale' })
    expect(houseWon(onTour(1, 30))).toBe(true)
  })

  it('leaves the coins and parts, keeps the season and the looks, and brings every blueprint', () => {
    const before = onTour(2, 30, { laps: 40_000_000, coins: 5, gross: 5, look: { paint: 'mint', body: 'racer' } })
    const { state, reward } = ok(moveOn(before, 2))
    expect(reward).toEqual({ part: PART_IDS[2] })
    expect(state).toMatchObject({ coins: 0, gross: 0, track: 0, phase: [0], level: { motor: 0, tap: 0, car: 0, sponsor: 0 }, look: { paint: 'mint' }, blueprints: blueprintsFor(DEFAULT_BALANCE, 40_000_000) })
    expect(state.tour).toMatchObject({ house: 3, golds: [1, 30], parts: { [PART_IDS[0]!]: 1, [PART_IDS[1]!]: 1, [PART_IDS[2]!]: 1 } })
    expect(Object.keys(state.medals).some(isTourRace)).toBe(false)
    expect(Object.keys(state.medals)).toHaveLength(ROOM_IDS.length)
    expect([goldCount(state), housesWon(before), housesWon(state)]).toEqual([ROOM_IDS.length + 31, 2, 2])
    expect(economyProblems(state, placeOf(state).balance)).toEqual([])
    expect(movingOffer({ ...state, laps: 900_000_000 }, placeOf(state).balance)).toBeNull()
  })

  it('gives a race part for each house, then cogs', () => {
    expect(new Set(PART_IDS).size).toBe(HOUSES.length)
    expect(houses.map(house => rewardFor(house - 1))).toEqual(PART_IDS.map(part => ({ part })))
    expect(rewardFor(36)).toEqual({ cogs: DEFAULT_TOUR.cogs.house })
  })
})

describe('race parts', () => {
  it('each make a car better at something, and more so with every level', () => {
    for (const id of PART_IDS) {
      const [one, top] = [partEffect({ id, level: 1 }), partEffect({ id, level: MAX_PART_LEVEL })]
      expect(Object.keys(PART_GAINS[id]).length, id).toBeGreaterThan(0)
      expect(one).not.toEqual(top)
      // Something every part can do in a race it suits.
      const quicker = everyRace.some(({ race, career }) => {
        const plan = plansFor(career, race)[0]!
        return runRace(career, race, { ...plan, parts: [{ id, level: 3 }] }).ms < runRace(career, race, plan).ms * 0.988
      })
      expect(quicker, id).toBe(true)
    }
  })

  it('go on up to as many as there are slots, the oldest making way', () => {
    expect([0, 1, 4, 5, 12, 13, 36].map(slotsIn)).toEqual([0, 1, 1, 2, 2, 3, 3])
    const [first, second, third] = PART_IDS
    let state = onTour(5)
    expect(state.tour.fitted).toEqual([first, PART_IDS[4]])
    state = togglePart(state, second)
    expect(state.tour.fitted).toEqual([PART_IDS[4], second])
    expect(togglePart(state, second).tour.fitted).toEqual([PART_IDS[4]])
    expect(togglePart(state, 'champions-key')).toBe(state)
    expect(economyProblems(togglePart(state, third), placeOf(state).balance)).toEqual([])
  })

  it('get better for cogs, once for each level shown', () => {
    const rich = onTour(2)
    const state = { ...rich, tour: { ...rich.tour, cogs: 100 } }
    const id = PART_IDS[0]!
    const better = ok(improvePart(state, id, 1))
    expect(better).toMatchObject({ price: partPrice(1), state: { tour: { cogs: 100 - partPrice(1)!, parts: { [id]: 2 } } } })
    expect(improvePart(better.state, id, 1)).toEqual({ ok: false, reason: 'stale' })
    expect(improvePart(rich, id, 1)).toEqual({ ok: false, reason: 'insufficient' })
    expect(improvePart(state, 'champions-key', 1)).toEqual({ ok: false, reason: 'missing' })
    const top = { ...state, tour: { ...state.tour, parts: { [id]: MAX_PART_LEVEL } } }
    expect(improvePart(top, id, MAX_PART_LEVEL)).toEqual({ ok: false, reason: 'capped' })
  })

  it('are refused in a race when they are not the player\'s', () => {
    const state = onTour(1)
    const { balance, career } = placeOf(state)
    const plan = { ...rankPlans(career, raceById(career, 'tour-1-1'))[0]!.plan }
    const race = (parts: { id: typeof PART_IDS[number], level: number }[]) => finishRace(state, balance, career, 'tour-1-1', { ...plan, parts }, 100, 0)
    expect(race([{ id: PART_IDS[0]!, level: 5 }])).toEqual({ ok: false, reason: 'plan' })
    expect(race([{ id: 'champions-key', level: 1 }])).toEqual({ ok: false, reason: 'plan' })
    expect(race([{ id: PART_IDS[0]!, level: 1 }])).toMatchObject({ ok: true, cogs: 2, state: { plans: { 'tour-1-1': plan }, tour: { cogs: 2, counts: { medals: 1, golds: 1, [plan.setup]: 1 } } } })
  })
})

describe('the jobs board', () => {
  it('starts full, never with two of a kind, and is not there before the tour', () => {
    expect(settle(seasonWon(7), DEFAULT_BALANCE, 90 * HOUR).state.tour.jobs.open).toEqual([])
    for (let seed = 1; seed < 40; seed++) {
      const { state } = ok(moveOn(seasonWon(seed), 0))
      expect(new Set(jobsNow(state).map(({ job }) => job.kind)).size).toBe(DEFAULT_TOUR.jobs.most)
      expect(jobsNow(state).every(job => job.done === 0 && !job.ready)).toBe(true)
      expect(nextJobMs(state)).toBeNull()
    }
  })

  it('pays a finished job once, then puts up another after a wait, and a day\'s worth for someone away', () => {
    let state = onTour(1)
    const { balance } = placeOf(state)
    const shown = jobsNow(state)[0]!
    expect(claimJob(state, shown.job.serial)).toEqual({ ok: false, reason: 'unfinished' })
    const { kind } = shown.job
    state = kind === 'taps' || kind === 'laps' ? { ...state, [kind]: state[kind] + shown.target } : { ...state, tour: { ...state.tour, counts: { ...state.tour.counts, [kind]: state.tour.counts[kind] + shown.target } } }
    const claimed = ok(claimJob(state, shown.job.serial))
    expect(claimed.state.tour.cogs).toBe(state.tour.cogs + shown.cogs)
    expect(claimJob(claimed.state, shown.job.serial)).toEqual({ ok: false, reason: 'gone' })
    expect(nextJobMs(claimed.state)).toBe(DEFAULT_TOUR.jobs.everyMs)
    expect(settle(claimed.state, balance, DEFAULT_TOUR.jobs.everyMs - 1).state.tour.jobs.open).toHaveLength(2)
    expect(settle(claimed.state, balance, DEFAULT_TOUR.jobs.everyMs).state.tour.jobs.open.map(job => job.serial)).toEqual([1, 2, 3])
    const empty = { ...claimed.state, tour: { ...claimed.state.tour, jobs: { ...claimed.state.tour.jobs, open: [] } } }
    expect(settle(empty, balance, 48 * HOUR).state.tour.jobs.open).toHaveLength(DEFAULT_TOUR.jobs.most)
  })

  it('counts laps for a job from when it went up, though nobody was there to see it', () => {
    let asked = 0
    for (let seed = 1; seed < 30; seed++) {
      const start = { ...onTour(1), seed }
      const { balance } = placeOf(start)
      const state = { ...start, tour: { ...start.tour, jobs: { ...start.tour.jobs, open: [], at: start.elapsed + HOUR } } }
      const away = settle(state, balance, 40 * HOUR)
      // The same time in one go or looked at every hour: the same laps, coins and jobs.
      let watched: EconomyState = state
      for (let hour = 0; hour < 40; hour++)
        watched = settle(watched, balance, HOUR).state
      expect(away.state).toEqual(watched)
      expect(away.laps).toBe(watched.laps - state.laps)
      asked += jobsNow(away.state).filter(({ job, done }) => job.kind === 'laps' && done > 0).length
    }
    expect(asked).toBeGreaterThan(0)
  })
})

it('counts nothing for jobs, and changes nothing, at home', () => {
  const state = seasonWon(7)
  const { tour } = settle(state, DEFAULT_BALANCE, HOUR).state
  expect(tour).toBe(state.tour)
  expect(teamLevel(state)).toBe(0)
})
