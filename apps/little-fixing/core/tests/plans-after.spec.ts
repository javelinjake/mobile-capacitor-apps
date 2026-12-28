import type { PlanId, PlanStage, PlanTurn, Save } from '../src'
import { describe, expect, it } from 'vitest'
import { atThePlan, benchSitter, decodeSave, findPlan, isAsking, isBenchFree, isBuilt, lookAtPlan, MONTHS, planLabel, plans, planTurned, press, putInto, roofWaiter, ROOM_OF_PLAN, rooms, soFarOn, stageOfPlan, turnWords, village, weatherOn } from '../src'
import { inTheBeds, onTheBench, underTheRoof, youSit } from '../src/story/plans-after'
import { afterTheLight } from './other-light-player'
import { allPlans, plenty } from './save-with'

const withPlans = (stage: PlanStage, changes: Partial<Save> = {}): Save => afterTheLight(47, 1, { cash: 9000, spools: plenty, plans: allPlans(stage), ...changes })
const built = (changes: Partial<Save> = {}) => withPlans('done', changes)
/** The days of a whole year, from just after the light. */
const year = Array.from({ length: 84 }, (_, index) => 60 + index)
const asking = plans.filter(({ turns }) => turns)

describe('the bench, once it is built', () => {
  it('has somebody different on it each time, and nobody comes back until everybody has been', () => {
    // 1. Set up: a year of mornings, afternoons and teatimes, keeping only the dry ones
    const times = year.flatMap(day => [600, 840, 1080].map(minute => built({ day, minute })))

    // 2. Do one thing: see who is on it each time, and count how long until each of them is back
    const said = times.map(save => benchSitter(save)?.says ?? null)
    const gaps = said.flatMap((words, index) => words === null ? [] : [said.indexOf(words, index + 1) - index].filter(gap => gap > 0))

    // 3. Check: all twelve have been, never again within four days, and never in the wet
    expect(new Set(said.filter(words => words !== null)).size).toBe(onTheBench.length)
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(onTheBench.length)
    expect(times.filter((save, index) => said[index] && weatherOn(save) === 'rain')).toEqual([])
  })

  it('is yours when nobody is on it, for a quarter of an hour of the sea', () => {
    // 1. Set up: a dry day, at half past twelve when it is empty, and at ten when it is not
    const day = year.find(one => weatherOn(built({ day: one })) === 'dry')!
    const [empty, taken] = [built({ day, minute: 750 }), built({ day, minute: 600 })]
    const thing = rooms[ROOM_OF_PLAN.bench].things.find(({ use }) => use.kind === 'plan' && use.plan === 'bench')!

    // 2. Do one thing: press A on it both times
    const [sat, looked] = [empty, taken].map(save => press(village, save, { thing }, 0))

    // 3. Check: you sit for fifteen minutes and nothing else changes, or you see who has got there first and no time goes by
    expect([isBenchFree(empty), isBenchFree(taken)]).toEqual([true, false])
    expect([planLabel(empty, 'bench'), planLabel(taken, 'bench')]).toEqual(['Sit on the bench', expect.stringMatching(/^Look at/)])
    expect(sat!.save).toMatchObject({ day, minute: 765, cash: empty.cash })
    expect(youSit).toContain(sat!.says[0]!.words)
    expect(looked!.save).toBe(taken)
    expect(onTheBench.map(({ says }) => says)).toContain(looked!.says[0]!.words)
  })

  it('cannot be sat on before it is there, in the rain, or in the middle of the night', () => {
    // 1. Set up: half of a bench, a wet dinnertime and nearly midnight
    const [dry, wet] = (['dry', 'rain'] as const).map(kind => year.find(day => weatherOn(built({ day })) === kind)!)
    const saves = [withPlans('half', { day: dry!, minute: 750 }), built({ day: wet!, minute: 750 }), built({ day: dry!, minute: 1430 })]

    // 2. Do one thing: ask if it is free
    const free = saves.map(isBenchFree)

    // 3. Check: not one of them
    expect(free).toEqual([false, false, false])
  })
})

describe('the roof over the last bus stop, once it is built', () => {
  it('has somebody under it whenever it rains or snows, not the same one twice running, and nobody when it is dry', () => {
    // 1. Set up: a year of mornings and afternoons
    const times = year.flatMap(day => [600, 840].map(minute => built({ day, minute })))

    // 2. Do one thing: see who is under it
    const wet = times.filter(save => ['rain', 'snow'].includes(weatherOn(save)))
    const under = wet.map(save => roofWaiter(save)?.says)

    // 3. Check: always somebody in the wet, most of the eight in a year, a different one from last time, and never in the dry
    expect(under.every(Boolean)).toBe(true)
    expect(new Set(under).size).toBeGreaterThanOrEqual(underTheRoof.length - 1)
    expect(under.filter((words, index) => index > 0 && words === under[index - 1])).toEqual([])
    expect(times.filter(save => !wet.includes(save) && roofWaiter(save))).toEqual([])
  })
})

describe('the raised beds, once they are built', () => {
  it('have something different to look at in every month of the year', () => {
    // 1. Set up: the first day of each month
    const days = MONTHS.map((_, index) => built({ day: 85 + index * 7 }))

    // 2. Do one thing: look at them
    const seen = days.map(save => lookAtPlan(save, 'beds'))

    // 3. Check: twelve things, one of them the plan’s own, which is for May
    expect(new Set(seen).size).toBe(12)
    expect(Object.keys(inTheBeds)).toHaveLength(11)
    expect(Object.keys(inTheBeds)).not.toContain('May')
  })
})

describe('a question half way through one of the bigger plans', () => {
  it('is asked from the bandstand on, and never about anything before it', () => {
    // 1. Set up: the plans in the order they are on the board
    const order = plans.map(({ id }) => id)

    // 2. Do one thing: see which of them have one
    const which = asking.map(({ id }) => id)

    // 3. Check: the bandstand, the path and the small village. The plinth has always asked what goes on it
    expect(which).toEqual(['bandstand', 'path', 'small-village'])
    expect(Math.min(...which.map(id => order.indexOf(id)))).toBe(order.indexOf('bandstand'))
    expect(Object.keys(turnWords)).toEqual(which)
  })

  it.each(asking)('is asked once, when it gets to half built: $id', ({ id, money }) => {
    // 1. Set up: pegs in, and plenty of money
    let save = withPlans('pegs')
    const said: string[] = []
    const opens: unknown[] = []

    // 2. Do one thing: put in all of the money, a tenth at a time
    for (let go = 0; go < 10; go++) {
      const { save: after, says, then } = putInto(save, id, { money: money / 10 })
      save = after
      opens.push(...then ? [then] : [])
      said.push(...says.map(({ words }) => words))
    }

    // 3. Check: it is half built, the note was there once, and the page opened again after it, to answer on
    expect(stageOfPlan(save, id)).toBe('half')
    expect(said).toEqual([turnWords[id as 'path'].asks.words])
    expect(opens).toEqual([{ kind: 'plans', plan: id }])
  })

  it.each(asking.flatMap(({ id, turns }) => turns!.map(turn => [id, turn] as const)))('shows what you said once it is up, and can be changed: %s, %s', (id, turn) => {
    // 1. Set up: half of it, answered the other way
    const other = findPlan(id).turns!.find(one => one !== turn)!
    const half = planTurned(withPlans('half'), id, other).save

    // 2. Do one thing: think again, store it, open it, and finish it
    const again = planTurned(half, id, turn).save
    const opened = decodeSave(village, JSON.stringify(again))
    const done = opened.ok ? { ...opened.value, plans: { ...allPlans('done'), [id]: { ...allPlans('done')[id]!, turn: soFarOn(opened.value, id).turn! } } } : null

    // 3. Check: it was kept, and it is what you are told about when you look
    expect(atThePlan(done!, id).says[0]!.words).toBe(turnWords[id as 'path'].options[turn]!.done)
  })

  it('never stops anything: nothing is asked before half way, and without an answer it is built all the same', () => {
    // 1. Set up: a bandstand with only pegs in, and one that is done with nothing ever said
    const [pegs, done] = [withPlans('pegs'), built()]
    const bandstand = findPlan('bandstand')

    // 2. Do one thing: try to answer too early, with something nobody offered, and very late
    const early = planTurned(pegs, 'bandstand', 'stars').save
    const odd = planTurned(done, 'bandstand', 'bell' as PlanTurn).save
    const late = planTurned(done, 'bandstand', 'stars').save

    // 3. Check: only the last did anything, and it was built, with something to say, before that
    expect([isAsking(pegs, bandstand), early === pegs, odd === done]).toEqual([false, true, true])
    expect([isBuilt(done, 'bandstand'), lookAtPlan(done, 'bandstand').length > 0]).toEqual([true, true])
    expect(lookAtPlan(late, 'bandstand')).toMatch(/stars/)
  })

  it('opens a stored village that has an answer nobody has heard of, without the answer', () => {
    // 1. Set up: a bandstand with spots, and a bench with stripes
    const plans: Save['plans'] = { bandstand: { ...allPlans('done').bandstand!, turn: 'spots' }, bench: { ...allPlans('done').bench!, turn: 'stripes' } }

    // 2. Do one thing: open it
    const opened = decodeSave(village, JSON.stringify(built({ plans })))

    // 3. Check: both are still built, and neither has an answer
    const got = (['bandstand', 'bench'] as PlanId[]).map(id => opened.ok && [isBuilt(opened.value, id), soFarOn(opened.value, id).turn])
    expect(got).toEqual([[true, undefined], [true, undefined]])
  })
})
