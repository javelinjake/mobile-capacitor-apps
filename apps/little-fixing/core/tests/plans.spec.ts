import type { Plan, Save } from '../src'
import { describe, expect, it } from 'vitest'
import { ahead, amountsFor, arePlansOut, atTheBoard, atThePlan, boxForPlan, choosePlan, decodeSave, doorTowards, fillForMe, intoYourBag, isBuilt, isFree, layOut, morningBoxes, newSave, pegOut, planBoxes, plans, planToSeeTo, planWords, press, printsFor, printsInYourBag, putIn, putInto, ROOM_OF_PLAN, rooms, runPrinters, sleep, soFarOn, stageOfPlan, startPlate, talkTo, tallyOfPlans, tinyOnes, tinyPlaces, village, villages, wake } from '../src'
import { afterTheLight } from './other-light-player'
import { allPlans, boxOf, plenty, printers, withDrawings } from './save-with'

const NAME = 'A plan'
/** The morning after the light, with money, plastic and a good few printers. */
const morning = (changes: Partial<Save> = {}): Save => afterTheLight(47, 1, { cash: 9000, spools: plenty, printers: printers(12), ...changes })
const begun = (plan: Plan, save = morning()): Save => pegOut(plan.choices ? choosePlan(save, plan.id, plan.choices[0]!) : save, plan.id)

/** Stored, and opened again. */
function opened(save: Save): Save {
  const read = decodeSave(village, JSON.stringify(save))
  if (!read.ok)
    throw new Error('It would not open')
  return read.value
}

/** Lays out all that is left to print for a plan, starts it, and waits. */
function printAll(save: Save, plan: Plan): Save {
  let after = layOut(village, save, fillForMe(village, save, boxForPlan(save, plan), 'small'))
  after.plates.forEach(({ id }, index) => {
    after = startPlate(village, after, `printer-${index + 1}`, id)
  })
  return runPrinters(village, after, 24 * 60)
}

describe.each(plans.map(plan => [planWords[plan.id].name, plan] as const))('the plan for “%s”', (_, plan) => {
  it('takes money and prints a bit at a time, never more than it needs, and is built for good', () => {
    // 1. Set up: pegs in, and everything for it printed
    let save = printAll(begun(plan), plan)
    const start = save.cash
    const stages = [stageOfPlan(save, plan.id)]

    // 2. Do one thing: put in £70 and three prints, over and over, until nothing changes, and then try to put in far too much
    for (let last: Save | null = null; last !== save;) {
      last = save
      save = putIn(save, plan.id, { money: 70, prints: 3 }, NAME)
      stages.push(stageOfPlan(save, plan.id))
    }
    const over = putIn(save, plan.id, { money: 5000, prints: 500 }, NAME)

    // 3. Check: it went from pegs to half built to done, cost exactly what the board says, and nothing changes it after that
    expect([...new Set(stages)]).toEqual(['pegs', 'half', 'done'])
    expect(start - save.cash).toBe(plan.money)
    expect(soFarOn(save, plan.id)).toMatchObject({ money: plan.money, prints: printsFor(plan), day: 48 })
    expect(over).toBe(save)
    expect(stageOfPlan(sleep(village, save), plan.id)).toBe('done')
  })

  it('is on the board from the morning after the light, and not a day sooner', () => {
    // 1. Set up: the village on the night of the light, with seven pieces of the gear in, and the morning after
    const gear = morning().fitted['lens-gear']!
    const [night, short, after] = [{ ...gear, day: 48 }, { ...gear, day: 40, pieces: 7 }, { ...gear, day: 47 }].map(part => morning({ fitted: { ...morning().fitted, 'lens-gear': part } }))

    // 2. Do one thing: try to put pegs in each time
    const tried = [night!, short!, after!].map(save => pegOut(save, plan.id))

    // 3. Check: only the last time, and the other two are the very same village
    expect([night, short, after].map(save => arePlansOut(save!))).toEqual([false, false, true])
    expect([tried[0] === night, tried[1] === short, tried[2] === after]).toEqual([true, true, false])
  })

  it('can be seen to at the place itself, and has something to say there at every stage', () => {
    // 1. Set up: the thing on the map, and the village with this plan at each stage
    const thing = rooms[ROOM_OF_PLAN[plan.id]].things.find(({ use }) => use.kind === 'plan' && use.plan === plan.id)!
    const at = (['pegs', 'half', 'done'] as const).map(stage => morning({ plans: { [plan.id]: allPlans(stage)[plan.id]! } }))

    // 2. Do one thing: press A on it each time
    const pressed = at.map(save => press(village, save, { thing }, 0))

    // 3. Check: the page opens at this one until it is done, and then there is only something to look at
    expect(pressed.map(({ then }) => then)).toEqual([{ kind: 'plans', plan: plan.id }, { kind: 'plans', plan: plan.id }, undefined])
    expect(pressed[2]!.says).toHaveLength(1)
  })

  it('has somebody or two who say something about it, once each', () => {
    // 1. Set up: the village with only this one built
    let save = morning({ plans: { [plan.id]: allPlans('done')[plan.id]! } })
    const said: string[] = []
    const people = Object.entries(planWords[plan.id].thanks) as [Parameters<typeof talkTo>[2], string][]

    // 2. Do one thing: talk to each of them three times
    for (const [who] of [...people, ...people, ...people]) {
      const { save: after, says } = talkTo(village, save, who)
      save = after
      said.push(...says.map(({ words }) => words))
    }

    // 3. Check: it was said, and never twice
    expect(people.length).toBeGreaterThan(0)
    for (const [, words] of people)
      expect(said.filter(line => line === words)).toHaveLength(1)
  })
})

describe('putting something in', () => {
  const [bench, vane] = plans as [Plan, Plan]

  it('takes no more than you have, and hands back the very same village when that is nothing', () => {
    // 1. Set up: £35 and no prints, and then nothing at all
    const poor = begun(bench, morning({ cash: 35 }))

    // 2. Do one thing: offer it £100 and six prints, twice
    const once = putIn(poor, bench.id, { money: 100, prints: 6 }, NAME)
    const twice = putIn(once, bench.id, { money: 100, prints: 6 }, NAME)

    // 3. Check: it had the £35, which is on the bedtime page, and then nothing happened
    expect([once.cash, soFarOn(once, bench.id).money, soFarOn(once, bench.id).prints]).toEqual([0, 35, 0])
    expect(once.today.at(-1)).toMatchObject({ what: 'bought', name: NAME, money: -35 })
    expect(twice).toBe(once)
  })

  it('offers a few handfuls worth the walk, and all it needs or all you have, and never an amount twice', () => {
    // 1. Set up: a bench that needs £450, with plenty of money, with £50 and with none, and a plinth that needs thousands
    const saves = [9000, 50, 0].map(cash => begun(bench, morning({ cash })))
    const plinth = plans.at(-1)!

    // 2. Do one thing: ask what it can have
    const amounts = [...saves.map(save => amountsFor(save, bench.id)), amountsFor(begun(plinth), plinth.id)]

    // 3. Check: the last is always the most it can take, and nobody is asked about £20 for the dear one
    expect(amounts).toEqual([[20, 50, 100, bench.money], [20, 50], [], [50, 100, 500, plinth.money]])
  })

  it('never uses a print somebody ordered, and an order never uses one that is for a plan', () => {
    // 1. Set up: an order in the book in the bench’s own plastic, and pegs in for the bench
    const order = boxOf('box-1', ['cable-clips', 'cable-clips'], { plastic: bench.plastic })
    const save = begun(bench, morning({ boxes: [order] }))

    // 2. Do one thing: print all of the order, and then all of the bench
    const ordered = printAllOf(save, order)
    const both = printAll(ordered, bench)

    // 3. Check: the order was ready and the bench had nothing, and then the bench had its six and the order was as it was
    expect([printsInYourBag(ordered, bench), ordered.shelf.filter(({ for: whoFor }) => whoFor === 'box-1').length]).toEqual([0, 1])
    expect(printsInYourBag(both, bench)).toBe(printsFor(bench))
    expect([both.shelf, both.boxes, both.stock]).toEqual([ordered.shelf, ordered.boxes, ordered.stock])
  })

  it('lets you take part of a plate out of your bag, and leaves the rest there', () => {
    // 1. Set up: all six of the bench’s prints in your bag
    const save = printAll(begun(bench), bench)

    // 2. Do one thing: put two of them in
    const after = putIn(save, bench.id, { prints: 2 }, NAME)

    // 3. Check: two are in, four are still yours, and it cost nothing
    expect([soFarOn(after, bench.id).prints, printsInYourBag(after, bench), after.cash]).toEqual([2, 4, save.cash])
  })

  it('never prints more than a plan wants, and forgets nothing that is already laid out', () => {
    // 1. Set up: the whole of the bench laid out, and not started
    const save = begun(bench)
    const laid = layOut(village, save, fillForMe(village, save, boxForPlan(save, bench), 'small'))

    // 2. Do one thing: try to lay it all out again
    const again = layOut(village, laid, fillForMe(village, save, boxForPlan(save, bench), 'small'))

    // 3. Check: there was nothing left to lay out, so nothing happened
    expect(laid.plates.length).toBeGreaterThan(0)
    expect(fillForMe(village, laid, boxForPlan(laid, bench), 'small')).toEqual([])
    expect(again).toBe(laid)
  })

  it('keeps no more in your bag than there is a place for, whatever comes off the printers', () => {
    // 1. Set up: all six of the bench’s prints in your bag
    const save = printAll(begun(bench), bench)
    const [item] = Object.keys(bench.pieces)

    // 2. Do one thing: have one more of them come off a printer
    const after = intoYourBag(save, [{ part: item!, plastic: bench.plastic, for: `plan-${bench.id}` }])

    // 3. Check: it is still all it needs, and no more
    expect(printsInYourBag(after, bench)).toBe(printsFor(bench))
  })

  it('leaves the order book alone, however many plans are begun', () => {
    // 1. Set up: the same morning with no plans, and with pegs in for all twelve
    const [without, withAll] = [morning(), morning({ plans: allPlans('pegs') })]

    // 2. Do one thing: see what comes in the post for each
    const [plain, busy] = [without, withAll].map(save => morningBoxes(village, save).boxes)

    // 3. Check: the same orders, and what there is to print for the plans is kept apart from them
    expect(busy).toEqual(plain)
    expect(planBoxes(withAll)).toHaveLength(plans.length)
  })

  it('stops you for the last of it, and for nothing before that', () => {
    // 1. Set up: everything for the weather vane printed
    const save = printAll(begun(vane), vane)

    // 2. Do one thing: put in half of the money, and then all the rest
    const half = putInto(save, vane.id, { money: vane.money / 2 })
    const all = putInto(half.save, vane.id, { money: vane.money / 2, prints: 4 })

    // 3. Check: only the last says anything
    expect(half.says).toEqual([])
    expect(all.says.map(({ words }) => words)).toEqual([planWords.vane.built])
    // You are standing in front of it already.
    expect(all.to).toBeUndefined()
  })
})

describe('the last of it, put in at the board', () => {
  it.each(plans.map(({ id }) => [id] as const))('takes you to see the %s, and leaves you where you were for anything less', (id) => {
    // 1. Set up: everything for it printed, and all but £1 of the money in
    const plan = plans.find(one => one.id === id)!
    const save = putInto(printAll(begun(plan), plan), id, { money: plan.money - 1 }, true)

    // 2. Do one thing: put in the prints, and then the last £1
    const nearly = putInto(save.save, id, { prints: printsFor(plan) }, true)
    const all = putInto(nearly.save, id, { money: 1 }, true)

    // 3. Check: only the last moves you, and it is to a free tile in the right place, with somewhere to walk to after
    expect([save.to, nearly.to]).toEqual([undefined, undefined])
    expect(all.to!.room).toBe(ROOM_OF_PLAN[id])
    expect(isFree(rooms[all.to!.room], all.save, all.to!.at, [])).toBe(true)
    expect(rooms[all.to!.room].things.find(thing => thing.id === `plan-${id}`)!.at).toContainEqual(ahead(all.to!.at, all.to!.facing))
  })
})

describe('the empty plinth', () => {
  const plinth = plans.at(-1)!

  it('takes nothing until you have said what goes on it, and you can think again until it is up', () => {
    // 1. Set up: pegs in, and nothing chosen
    const save = pegOut(morning(), plinth.id)

    // 2. Do one thing: put money in, choose the cat, put money in again, and change to the tram
    const nothing = putIn(save, plinth.id, { money: 100 }, NAME)
    const cat = putIn(choosePlan(save, plinth.id, 'cat'), plinth.id, { money: 100 }, NAME)
    const tram = choosePlan(cat, plinth.id, 'tram')
    const up = morning({ plans: allPlans('done') })

    // 3. Check: nothing went in before you chose, nothing was lost by thinking again, and what is up stays up
    expect(nothing).toBe(save)
    expect(soFarOn(tram, plinth.id)).toMatchObject({ money: 100, choice: 'tram' })
    expect(choosePlan(tram, plinth.id, 'a very big egg')).toBe(tram)
    expect(choosePlan(up, plinth.id, 'tram')).toBe(up)
  })

  it('says what is on it, whichever of the three it is', () => {
    // 1. Set up: it finished with each of the three
    const saves = plinth.choices!.map(choice => morning({ plans: { plinth: { ...allPlans('done').plinth!, choice } } }))

    // 2. Do one thing: look at it
    const seen = saves.map(save => atThePlan(save, plinth.id).says[0]!.words)

    // 3. Check: three different things
    expect(new Set(seen).size).toBe(3)
  })
})

describe('the two that are a way to somewhere', () => {
  it.each([['harbour', 'sandbank', 'stones'], ['sandbank', 'harbour', 'stones'], ['observatory', 'allotments', 'path'], ['allotments', 'observatory', 'path']] as const)('from the %s to the %s there is a new way once the %s are done, and not before', (from, to, plan) => {
    // 1. Set up: the plan at every stage, in a village where Mags has asked you out to the sandbank
    const at = [{}, allPlans('pegs'), allPlans('half'), allPlans('done')].map(begunPlans => morning({ rewards: ['harbour'], plans: begunPlans }))

    // 2. Do one thing: ask the way each time
    const straight = at.map(save => doorTowards(save, from, to)?.to.room === to && doorTowards(save, from, to)!.when !== undefined)

    // 3. Check: straight there, only the last time
    expect(straight).toEqual([false, false, false, true])
    expect(isBuilt(at[3]!, plan)).toBe(true)
  })

  it('has the stepping stones wait until Mags has asked you, like the boat', () => {
    // 1. Set up: the stones done, and nobody has asked you out there
    const save = morning({ rewards: [], plans: allPlans('done') })

    // 2. Do one thing: try the first stone
    const door = rooms.harbour.doors.find(({ to }) => to.room === 'sandbank')!
    const { says } = press(village, save, { door }, 0)

    // 3. Check: you are told why, kindly
    expect(says.map(({ words }) => words).join(' ')).toContain('polite to wait')
  })
})

describe('the village, very small', () => {
  it('has one for every place you have finished, and gets another when you finish another', () => {
    // 1. Set up: nothing finished, then your house, then every reward there is
    const none = saveWithRewards()
    const every = saveWithRewards('housewarming', 'pats-window', 'harbour', 'maize', 'painted-sign', 'window-seat', 'big-plate', 'night-boats', ...villages.map(({ gives }) => gives.reward))

    // 2. Do one thing: see what is standing
    const standing = [none, saveWithRewards('housewarming'), every].map(save => tinyOnes(village, save))

    // 3. Check: none, then one, then all of them but the light across the water, which is not over
    expect(standing[0]).toEqual([])
    expect(standing[1]).toEqual(['home'])
    expect(standing[2]).toEqual(tinyPlaces.map(({ id }) => id).filter(id => id !== 'other-light'))
  })
})

describe('the board', () => {
  it('is mentioned on the first morning, and once', () => {
    // 1. Set up: the night of the light, and the morning after it
    const evening = morning({ day: 47, letters: [] })
    const after = morning()

    // 2. Do one thing: wake up, and wake up again the next day
    const first = wake(village, evening, after, 'slept')
    const second = wake(village, first.save, { ...first.save, day: 49 }, 'slept')

    // 3. Check: there it is, and then not again
    expect(first.says.map(({ words }) => words).join(' ')).toContain('board up in the post office')
    expect(second.says.map(({ words }) => words).join(' ')).not.toContain('board up')
  })

  it('is somewhere to go when nobody needs you, until you have been, and then only when there are prints for one', () => {
    // 1. Set up: a village before you have been, once you have only looked, with pegs in for a bench, and with its prints in your bag
    const [bench] = plans as [Plan]
    const fresh = morning()
    const looked = atTheBoard(fresh).save
    const pegs = begun(bench)
    const ready = printAll(pegs, bench)

    // 2. Do one thing: ask what there is to see to
    const next = [newSave(1), fresh, looked, pegs, ready].map(save => planToSeeTo(save)?.to ?? null)

    // 3. Check: nothing in May, the board, nothing twice, and then the sea wall
    expect(next).toEqual([null, { room: 'post-office', thing: 'plans-board' }, null, null, { room: 'harbour', thing: 'plan-bench' }])
  })

  it('counts how many are done, out of how many, for whoever wants to know', () => {
    // 1. Set up: none, two and all of them done
    const all = allPlans('done')
    const saves = [{}, { bench: all.bench!, path: all.path! }, all].map(some => morning({ plans: some }))

    // 2. Do one thing: count them
    const counts = saves.map(tallyOfPlans)

    // 3. Check: the count
    expect(counts).toEqual([{ done: 0, of: 12 }, { done: 2, of: 12 }, { done: 12, of: 12 }])
  })
})

describe('a stored village', () => {
  it('opens with its plans as they were, and with prints on a printer and on a plate for one', () => {
    // 1. Set up: a bench half built, with the rest of it on a printer, and the vane’s plates in the queue
    const [bench, vane] = plans as [Plan, Plan]
    const half = begun(vane, morning({ plans: { bench: allPlans('half').bench! } }))
    const laid = layOut(village, half, fillForMe(village, half, boxForPlan(half, bench), 'small'))
    const printing = startPlate(village, laid, 'printer-1', laid.plates[0]!.id)
    const save = withDrawings(layOut(village, printing, fillForMe(village, printing, boxForPlan(printing, vane), 'small')))

    // 2. Do one thing: store it and open it
    const after = opened(save)

    // 3. Check: all of it is still there
    expect(after).toEqual(save)
  })

  it('opens one from before there was anything to print for a plan, and lets go of a plan nobody has heard of', () => {
    // 1. Set up: what an early save could have in it: £40 and two prints, too much of everything, and a plan for a moat
    const old = morning({ plans: { bench: { money: 40, prints: 2 }, vane: { money: 9999, prints: 99 }, moat: { money: 5, prints: 1 } } })

    // 2. Do one thing: open it
    const after = opened(old)

    // 3. Check: the bench is as it was, the vane has no more than it needs, and there is no moat
    expect(soFarOn(after, 'bench')).toMatchObject({ money: 40, prints: 2 })
    expect(soFarOn(after, 'vane')).toMatchObject({ money: plans[1]!.money, prints: 4 })
    expect(Object.keys(after.plans)).toEqual(['bench', 'vane'])
    expect(printsInYourBag(after, plans[0]!)).toBe(0)
  })

  it.each(['stones', 'bandstand', 'path', 'small-village', 'plinth'] as const)('builds the %s, begun when it cost more, for nothing once all it needs now is in it', (id) => {
    // 1. Set up: every print and £1,600 in, which was not enough when it was stored and is now, and not a penny left
    const plan = plans.find(one => one.id === id)!
    const old = morning({ cash: 0, plans: { [id]: { money: 1600, prints: printsFor(plan), made: plan.pieces, ...(plan.choices ? { choice: plan.choices[0] } : {}) } } })
    const waiting = opened(old)

    // 2. Do one thing: ask for it to be built, with nothing to put in
    const { save: after, says } = putInto(waiting, id, {})

    // 3. Check: it was not up until then, it is now, somebody says so, and nobody paid for it
    expect(isBuilt(waiting, id)).toBe(false)
    expect(soFarOn(after, id)).toMatchObject({ money: plan.money, prints: printsFor(plan), day: after.day })
    expect(says.length).toBeGreaterThan(0)
    expect([after.cash, after.today]).toEqual([0, waiting.today])
  })

  it('does not build one that is a pound or a print short because somebody asks with nothing in their hands', () => {
    // 1. Set up: the bench with £1 to find, and with one print to find
    const bench = plans[0]!
    const short = [{ money: bench.money - 1, prints: printsFor(bench) }, { money: bench.money, prints: printsFor(bench) - 1 }]
    const saves = short.map(so => morning({ plans: { bench: so } }))

    // 2. Do one thing: put nothing into each
    const after = saves.map(save => putInto(save, 'bench', {}).save)

    // 3. Check: the very same village, both times
    expect(after.map((save, index) => save === saves[index])).toEqual([true, true])
  })
})

/** An order all on plates, printed and in its box. */
function printAllOf(save: Save, order: Save['boxes'][number]): Save {
  let after = layOut(village, save, fillForMe(village, save, order, 'small'))
  after.plates.forEach(({ id }, index) => {
    after = startPlate(village, after, `printer-${index + 1}`, id)
  })
  return runPrinters(village, after, 24 * 60)
}

function saveWithRewards(...rewards: string[]): Save {
  return morning({ rewards: rewards as Save['rewards'], plans: allPlans('done') })
}
