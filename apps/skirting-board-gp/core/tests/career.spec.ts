import type { EconomyState, Medal, Plan, RaceId } from '../src'
import { describe, expect, it } from 'vitest'
import { DEFAULT_BALANCE as BALANCE, DEFAULT_CAREER as CAREER, finishRace, goldCount, isRaceOpen, isStopped, lapsDone, newEconomy, nextStep, patchesOf, plansFor, prizeFor, prizeNow, raceById, raceOutcome, racesIn, rankPlans, rivalsFor, ROOM_IDS, roomsReached, runRace, settle, SETUP_IDS, teamLevel, teamPace } from '../src'

const state = (patch: Partial<EconomyState> = {}): EconomyState => ({ ...newEconomy(BALANCE, 7), track: 3, ...patch })
const levels = (total: number) => ({ motor: 40, tap: total - 40, car: 0, sponsor: 0 })
const best = (id: RaceId) => rankPlans(CAREER, raceById(CAREER, id))[0]!.plan

describe('the races', () => {
  it('are three in each of the twelve rooms, each asking a little more of the team than the last', () => {
    expect(CAREER.races.map(race => race.id)).toEqual(ROOM_IDS.flatMap(room => [`${room}-1`, `${room}-2`, `${room}-3`]))
    const first = ROOM_IDS.map(room => racesIn(CAREER, room)[0]!.level)
    expect([...first].sort((a, b) => a - b)).toEqual(first)
    const caps = Object.values(BALANCE.upgrades).reduce((sum, upgrade) => sum + upgrade.cap, 0)
    for (const race of CAREER.races)
      expect(race.level).toBeLessThan(caps)
  })

  it('last from ten seconds to a minute', () => {
    for (const race of CAREER.races) {
      for (const { ms } of rankPlans(CAREER, race)) {
        expect(ms, race.id).toBeGreaterThan(9000)
        expect(ms, race.id).toBeLessThan(65_000)
      }
    }
  })

  it('never have only one good plan, nor one that is hopeless', () => {
    for (const race of CAREER.races) {
      const [quickest, second] = rankPlans(CAREER, race)
      const slowest = rankPlans(CAREER, race).at(-1)!
      // The second plan with the player tapping beats the best one without.
      expect(second!.ms / quickest!.ms, race.id).toBeLessThan(1 + CAREER.push.percent / 100)
      expect(slowest.ms / quickest!.ms, race.id).toBeGreaterThan(1.02)
      expect(slowest.ms / quickest!.ms, race.id).toBeLessThan(1.14)
    }
  })

  it('give every set-up a third of the season it is best in, and every other decision a race of its own', () => {
    const winners = CAREER.races.map(race => ({ race, plan: best(race.id) }))
    for (const setup of SETUP_IDS)
      expect(winners.filter(each => each.plan.setup === setup).length).toBeGreaterThanOrEqual(8)
    for (const room of ROOM_IDS) {
      for (const option of CAREER.options[room])
        expect(winners.filter(each => each.race.room === room && each.plan.option === option.id).length, `${room} ${option.id}`).toBeGreaterThan(0)
    }
  })

  it('lay their surfaces in order round the lap', () => {
    for (const race of CAREER.races) {
      patchesOf(race).forEach((patch, index, all) => {
        expect(patch.from, race.id).toBeGreaterThanOrEqual(all[index - 1]?.to ?? 0)
        expect(patch.to, race.id).toBeGreaterThan(patch.from)
      })
    }
  })
})

describe('running a race', () => {
  const race = raceById(CAREER, 'garden-3')

  it('is the same every time, and quicker with a better team', () => {
    const plan: Plan = { setup: 'speed', option: 'small-battery' }
    expect(runRace(CAREER, race, plan)).toEqual(runRace(CAREER, race, plan))
    expect(runRace(CAREER, race, plan, 105).ms).toBeLessThan(runRace(CAREER, race, plan, 100).ms)
  })

  it('accounts for every millisecond, by cause and by sector', () => {
    for (const each of CAREER.races) {
      for (const plan of plansFor(CAREER, each)) {
        const run = runRace(CAREER, each, plan)
        expect(run.clock.at(-1)).toBeCloseTo(run.ms)
        expect(Object.values(run.by).reduce((sum, ms) => sum + ms, 0)).toBeCloseTo(run.ms)
        expect(run.sectors.reduce((sum, ms) => sum + ms, 0) + (run.by.swap ?? 0)).toBeCloseTo(run.ms)
        run.clock.forEach((ms, index) => expect(ms).toBeGreaterThan(run.clock[index - 1] ?? 0))
      }
    }
  })

  it('stops for a battery when one will not last, and stands still while it does', () => {
    const run = runRace(CAREER, race, { setup: 'speed', option: 'small-battery' })
    expect(run.stops.length).toBeGreaterThan(1)
    expect(runRace(CAREER, race, { setup: 'range', option: 'big-battery' }).stops).toEqual([])
    const lap = run.stops[0]!
    const away = run.clock[lap * run.slices - 1]!
    expect(isStopped(run, away - 10)).toBe(true)
    expect(isStopped(run, away + 10)).toBe(false)
    expect(lapsDone(run, away - 10)).toBe(lap)
    expect(lapsDone(run, away - CAREER.battery.swapMs - 10)).toBeLessThan(lap)
  })

  it('moves smoothly from the start to the flag', () => {
    const run = runRace(CAREER, race, { setup: 'control', option: 'small-battery' })
    let last = 0
    for (let ms = 0; ms <= run.ms; ms += 16) {
      const now = lapsDone(run, ms)
      expect(now).toBeGreaterThanOrEqual(last)
      expect(now - last).toBeLessThan(0.02)
      last = now
    }
    expect(lapsDone(run, -5)).toBe(0)
    expect(lapsDone(run, run.ms + 5)).toBe(race.laps)
  })

  it('puts three other cars on the grid, each set up its own way and slower than the last', () => {
    for (const each of CAREER.races) {
      const rivals = rivalsFor(CAREER, each)
      expect(rivals.map(rival => rival.index)).toEqual([0, 1, 2])
      expect(rivals[0]!.run.ms).toBeLessThan(rivals[1]!.run.ms)
      expect(rivals[1]!.run.ms).toBeLessThan(rivals[2]!.run.ms)
      expect(rivals[1]!.plan.setup).not.toBe(rivals[0]!.plan.setup)
    }
  })
})

describe('results', () => {
  it('give gold for the best plan at the level a race is pitched at, without a single tap', () => {
    for (const race of CAREER.races)
      expect(raceOutcome(CAREER, race.id, best(race.id), race.level, 0), race.id).toMatchObject({ place: 1, medal: 3, cost: null, levelsShort: 0 })
  })

  it('let tapping make up for a second-best plan, and only up to a limit', () => {
    for (const race of CAREER.races) {
      const second = rankPlans(CAREER, race)[1]!.plan
      expect(raceOutcome(CAREER, race.id, second, race.level, CAREER.push.taps).place, race.id).toBe(1)
    }
    const all = raceOutcome(CAREER, 'landing-1', best('landing-1'), 92, CAREER.push.taps)
    expect(raceOutcome(CAREER, 'landing-1', best('landing-1'), 92, 5000)).toEqual(all)
  })

  it('let any plan win in the end: every part fitted helps', () => {
    for (const race of CAREER.races.slice(0, 24)) {
      for (const plan of plansFor(CAREER, race))
        expect(raceOutcome(CAREER, race.id, plan, race.level + 20, CAREER.push.taps).place, race.id).toBe(1)
    }
    const race = raceById(CAREER, 'bedroom-1')
    expect(teamPace(CAREER, race, race.level + 1)).toBeGreaterThan(teamPace(CAREER, race, race.level))
    expect(teamPace(CAREER, race, 0)).toBe(CAREER.team.least)
    expect(teamPace(CAREER, race, 999)).toBe(CAREER.team.most)
  })

  it('say what cost the time, and when the team was not ready', () => {
    const wet = raceOutcome(CAREER, 'kitchen-2', { setup: 'control', option: 'slicks' }, 124, 0)
    expect(wet.cost?.cause).toBe('wet')
    expect(wet.place).toBeGreaterThan(1)
    // Three changes of battery in the garden's long race, where one plan needs none.
    expect(raceOutcome(CAREER, 'garden-3', { setup: 'speed', option: 'small-battery' }, 179, 0).cost?.cause).toBe('swap')
    expect(raceOutcome(CAREER, 'bedroom-1', best('bedroom-1'), 60, 0)).toMatchObject({ levelsShort: 18, cost: null, medal: null })
  })
})

describe('a tow in the front hall', () => {
  it('blames the time lost getting past on getting past, not on the road it happened on', () => {
    const race = CAREER.races.find(each => each.id === 'hall-1')!
    const { passMs } = CAREER.options.hall.find(option => option.id === 'tow')!.effect
    const towed = runRace(CAREER, race, { setup: 'control', option: 'tow' })
    expect(towed.by.pass).toBeCloseTo(passMs!, 6)
    expect(runRace(CAREER, race, { setup: 'control', option: 'lead' }).by.pass).toBeUndefined()
    const total = Object.values(towed.by).reduce((sum, ms) => sum + ms, 0)
    expect(total).toBeCloseTo(towed.ms, 6)
    expect(towed.sectors.reduce((sum, ms) => sum + ms, 0) + (towed.by.swap ?? 0)).toBeCloseTo(towed.ms, 6)
  })
})

describe('medals', () => {
  const ready = state({ level: levels(110) })

  it('open the other two races of a room, and the next room', () => {
    expect(isRaceOpen(state({ track: 2 }), BALANCE, CAREER, 'bedroom-1')).toBe(false)
    expect(nextStep(state({ track: 2, gross: 1000 }), BALANCE, CAREER)).toMatchObject({ kind: 'build', track: { id: 'hallway' } })
    expect(nextStep(ready, BALANCE, CAREER)).toEqual({ kind: 'race', race: 'bedroom-1' })
    expect(isRaceOpen(ready, BALANCE, CAREER, 'bedroom-2')).toBe(false)
    const won = finishRace(ready, BALANCE, CAREER, 'bedroom-1', best('bedroom-1'), 110, 0)
    if (!won.ok)
      throw new Error(won.reason)
    expect(isRaceOpen(won.state, BALANCE, CAREER, 'bedroom-2')).toBe(true)
    expect(isRaceOpen(won.state, BALANCE, CAREER, 'landing-1')).toBe(false)
    expect(nextStep(won.state, BALANCE, CAREER)).toMatchObject({ kind: 'build', track: { id: 'landing' } })
    expect(roomsReached({ ...won.state, track: 5 }, BALANCE)).toEqual(['bedroom', 'landing', 'study'])
  })

  it('pay each prize once, and only the difference for a better one', () => {
    const plan = best('bedroom-1')
    const race = raceById(CAREER, 'bedroom-1')
    const third = finishRace(ready, BALANCE, CAREER, 'bedroom-1', { setup: 'range', option: null }, 74, 0)
    if (!third.ok)
      throw new Error(third.reason)
    expect(third.outcome.medal).toBe(1)
    expect(third.prize).toBe(prizeFor(ready, BALANCE, race, 1))
    const first = finishRace(third.state, BALANCE, CAREER, 'bedroom-1', plan, 110, 0)
    if (!first.ok)
      throw new Error(first.reason)
    expect(third.prize + first.prize).toBe(prizeFor(ready, BALANCE, race, 3))
    expect(first.state.coins).toBe(third.prize + first.prize)
    const again = finishRace(first.state, BALANCE, CAREER, 'bedroom-1', plan, 110, 0)
    expect(again).toMatchObject({ ok: true, prize: 0, better: false, state: { races: 3, medals: { 'bedroom-1': 3 } } })
    expect(prizeNow(first.state, BALANCE, race, 2)).toBe(0)
    expect(goldCount(first.state)).toBe(1)
  })

  it('cost nothing to miss, and remember the plan', () => {
    const lost = finishRace(state(), BALANCE, CAREER, 'bedroom-1', { setup: 'control', option: null }, 0, 0)
    expect(lost).toMatchObject({ ok: true, prize: 0, better: false, outcome: { place: 4, medal: null }, state: { coins: 0, medals: {}, plans: { 'bedroom-1': { setup: 'control', option: null } } } })
  })

  it('refuse a race that is not open, or a plan it does not have', () => {
    expect(finishRace(ready, BALANCE, CAREER, 'landing-1', best('landing-1'), 110, 0)).toEqual({ ok: false, reason: 'hidden' })
    expect(finishRace(ready, BALANCE, CAREER, 'bedroom-1', { setup: 'speed', option: 'wets' }, 110, 0)).toEqual({ ok: false, reason: 'plan' })
  })

  it('leave a save that settles the same after a perk shortens the turbo bar', () => {
    const won = finishRace(state({ level: levels(110), turbo: { charge: 39, leftMs: 0 } }), BALANCE, CAREER, 'bedroom-1', best('bedroom-1'), 110, 0)
    expect(won).toMatchObject({ ok: true, state: { turbo: { charge: BALANCE.perks['turbo-taps'].value - 1 } } })
    expect(won.ok && settle(won.state, BALANCE, 0).state).toBe(won.ok && won.state)
  })

  it('point on to the tour once the House cup is won, whatever is left to win at home', () => {
    const all = Object.fromEntries(CAREER.races.map(race => [race.id, 3])) as Record<RaceId, Medal>
    const done = state({ track: BALANCE.tracks.length - 1, medals: all, level: levels(100) })
    expect(nextStep(done, BALANCE, CAREER)).toEqual({ kind: 'move-on', house: 0 })
    expect(nextStep({ ...done, medals: { ...all, 'study-2': 2 } }, BALANCE, CAREER)).toEqual({ kind: 'move-on', house: 0 })
    const { 'cup-1': _gone, ...rest } = all
    expect(nextStep({ ...done, medals: rest }, BALANCE, CAREER)).toEqual({ kind: 'race', race: 'cup-1' })
    expect(teamLevel(done)).toBe(100)
  })
})
