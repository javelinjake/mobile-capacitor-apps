import type { Target } from '../src/places/looking'
import type { Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { rooms } from '../src/places/rooms'
import { labelFor, press } from '../src/play/press'
import { sceneIn } from '../src/play/scenes'
import { isOnlyKerbDay, sleepIn, sleepsInUntil } from '../src/play/sleeping-in'
import { wake } from '../src/play/waking'
import { bigDayOn } from '../src/rules/big-days'
import { boxPays } from '../src/rules/boxes'
import { BEDTIME, DAY_STARTS, DAYS_IN_A_YEAR, FULL_DAY } from '../src/rules/calendar'
import { passTime, sleep } from '../src/rules/day'
import { placeOrder } from '../src/rules/deliveries'
import { asksToday } from '../src/rules/jobs'
import { layOut, withSpareSquares } from '../src/rules/plates'
import { FOR_THE_STALL } from '../src/rules/printing'
import { findQuest, leaveQuest, questsOffered } from '../src/rules/quests'
import { newSave } from '../src/rules/save'
import { STALL_CLOSES } from '../src/rules/stall'
import { village } from '../src/rules/village'
import * as told from '../src/story/told'
import { play, SENSIBLE } from './player'
import { everyScene, quiet } from './quiet-village'
import { boxOf, fitted, plenty, printers, questsOver } from './save-with'

const bed: Target = { thing: rooms.bedroom.things.find(({ use }) => use.kind === 'bed')! }
/** Monday in June, and nobody needs anything until the water butt on Thursday. */
const monday = (changes: Partial<Save> = {}) => quiet(8, ['water-butt-tap'], changes)

describe('sleeping in', () => {
  it('stops for kerb day, says that is all it is, and lets you turn over again', () => {
    // 1. Set up: the same Monday, with something due outside a door on Wednesday
    const save = monday({ apart: newSave(1).apart })

    // 2. Do one thing: sleep in, and look at the bed again when you wake up
    const morning = sleepIn(village, save)

    // 3. Check: up on Wednesday, which nobody calls needing you, with the rest of the week still on offer
    expect([sleepsInUntil(village, save), morning.day, isOnlyKerbDay(village, save, 10)]).toEqual([10, 10, true])
    expect([sleepsInUntil(village, morning), isOnlyKerbDay(village, morning, 11)]).toEqual([11, false])
  })

  it('stops on the first morning that somebody needs you', () => {
    // 1. Set up: Monday, with only the water butt left, which can wait until Thursday
    const save = monday()

    // 2. Do one thing: sleep in
    const after = sleepIn(village, save)

    // 3. Check: Thursday, first thing, and somebody is asking
    expect([sleepsInUntil(village, save), after.day, after.minute]).toEqual([11, 11, DAY_STARTS])
    expect([8, 9, 10].flatMap(day => asksToday(village, { ...save, day }))).toEqual([])
    expect(asksToday(village, after).map(({ id }) => id)).toEqual(['water-butt-tap'])
  })

  it('goes through every night on the way, just as if you had sat them all out', () => {
    // 1. Set up: a long print on for a box, and the same village for somebody who sits on the bed until eight each day
    const box = boxOf('box-900', ['gate-handle'])
    const job = { part: 'gate-handle', plastic: 'ASA' as const, left: 1500, takes: 1500, for: box.id }
    const save = monday({ boxes: [box], printers: [{ id: 'printer-1', kind: 'small', job }, ...printers(3).slice(1)] })
    let satThrough = save
    while (satThrough.day < 11)
      satThrough = sleep(village, passTime(village, satThrough, BEDTIME - satThrough.minute))

    // 2. Do one thing: sleep in
    const after = sleepIn(village, save)

    // 3. Check: the same village to the last screw, with the print made, packed by Marta and paid for, and new boxes in
    expect(after).toEqual(satThrough)
    expect(after.boxes.some(({ id }) => id === box.id)).toBe(false)
    expect(after.cash).toBe(save.cash + boxPays(box))
    expect(after.boxes.length).toBeGreaterThan(save.boxes.length)
  })

  it('never goes past a big day, nor further than a week, on any day of the year', () => {
    // 1. Set up: a village with nothing left to mend, at breakfast on every day of two years
    const days = Array.from({ length: 2 * DAYS_IN_A_YEAR }, (_, index) => index + 1)

    // 2. Do one thing: see how far the bed would go on each
    const offers = days.map(day => ({ day, until: sleepsInUntil(village, quiet(day)) }))

    // 3. Check: nothing is slept through, a week is the most, and the only days with no lie-in are the big ones
    const sleptThrough = offers.filter(({ day, until }) => until && days.some(other => other > day && other < until && bigDayOn(other)))
    expect(sleptThrough).toEqual([])
    expect(Math.max(...offers.map(({ day, until }) => (until ?? day) - day))).toBeLessThanOrEqual(village.rules.day.longestSleepIn)
    expect(offers.filter(({ until }) => !until).map(({ day }) => day)).toEqual(days.filter(day => bigDayOn(day)))
  })

  it('is there again on a big day once it is over', () => {
    // 1. Set up: the Long Table, from six until nine on a Saturday in June, for somebody nobody else needs
    const { closes } = bigDayOn(13)!
    const minutes = [600, closes - 1]

    // 2. Do one thing: look at the bed that morning, a minute before the end, and the morning after
    const [morning, nearly] = minutes.map(minute => sleepsInUntil(village, quiet(13, [], { minute })))
    const after = sleepsInUntil(village, quiet(14))

    // 3. Check: not until it has finished
    expect([morning, nearly]).toEqual([null, null])
    expect(after).toBeGreaterThan(14)
  })

  it('is there again on a big day as soon as you have done your part, and not while you are half way through it', () => {
    // 1. Set up: the evening of the Long Table, half way through your part and then done
    const [half, done] = [{ year: 1, went: 'gravy', isGoing: true }, { year: 1, went: 'gravy' }].map(been => quiet(13, [], { minute: 19 * 60, bigDays: { 'long-table': been } } as Partial<Save>))

    // 2. Do one thing: look at the bed
    const offers = [half!, done!].map(save => sleepsInUntil(village, save))

    // 3. Check: only when it is behind you, though everybody else is still at the table
    expect(offers[0]).toBeNull()
    expect(offers[1]).toBeGreaterThan(14)
  })

  it('is not offered when there is anything on, and then it changes nothing', () => {
    // 1. Set up: a job in the notebook, somebody asking, a scene you have not had, and the light about to come on
    const saves = [
      monday({ asked: ['water-butt-tap'] }),
      quiet(11, ['water-butt-tap']),
      quiet(44, [], { seen: everyScene.filter(id => id !== 'the-dark-lens') }),
      quiet(46, [], { fitted: fitted(...village.parts.map(({ id }) => id)), seen: everyScene.filter(id => id !== 'the-light') }),
    ]

    // 2. Do one thing: try to sleep in on each
    const after = saves.map(save => sleepIn(village, save))

    // 3. Check: the very same village back
    expect(after.map((save, index) => save === saves[index])).toEqual([true, true, true, true])
  })

  it('gets you up for the stall when there is something in the box, and lets you lie when there is not', () => {
    // 1. Set up: a Sunday in March, when Saturday is only the stall, with a dragon egg in the box and with nothing
    const boxes: Save['stock'][] = [{ 'dragon-eggs': 1 }, {}]
    const saves = boxes.map(stock => quiet(71, [], { stock }))

    // 2. Do one thing: see how far the bed would go
    const until = saves.map(save => sleepsInUntil(village, save))

    // 3. Check: up on Saturday, or on Sunday, when the clocks go forward
    expect(until).toEqual([76, 77])
  })

  it('gets you up for the stall when all there is to sell is still on the printer', () => {
    // 1. Set up: that Sunday with an empty box. A gate handle for the stall is on, and then on as slowly as it could be, and still not done on Saturday night
    const job = (left: number): Save['printers'] => [{ id: 'printer-1', kind: 'small', job: { part: 'gate-handle', plastic: 'ASA', left, takes: left, for: FOR_THE_STALL } }]
    const untilTenOnSaturday = 5 * FULL_DAY + STALL_CLOSES - DAY_STARTS
    const saves = [300, untilTenOnSaturday, untilTenOnSaturday + 1].map(left => quiet(71, [], { place: 'box-room', printers: job(left) }))

    // 2. Do one thing: sleep in
    const mornings = saves.map(save => sleepIn(village, save))

    // 3. Check: up on Saturday for the first two, and it is no use to anybody once the stall has shut
    expect(mornings.map(({ day }) => day)).toEqual([76, 76, 77])
    expect(mornings[0]!.stock).toEqual({ 'gate-handle': 1 })
    expect(sleepsInUntil(village, mornings[1]!)).toBeNull()
  })

  it('gets you up for the stall when all there is to sell is on a plate that whoever helps you will put on', () => {
    // 1. Set up: that Sunday with an empty box and a plate for the stall laid out, which Bex starts when a printer is free. Then no plate, and then none of its plastic
    const sunday = quiet(71, [], { printers: printers(2).map(printer => ({ ...printer, job: { part: 'pier-lamp', plastic: 'PETG' as const, left: 300, takes: 300 } })), spools: plenty })
    const laid = layOut(village, sunday, [withSpareSquares(village, sunday, { kind: 'small', plastic: 'PLA', things: [] })])
    const saves = [laid, sunday, { ...laid, spools: { PLA: 1, PETG: 1, TPU: 1, ASA: 1, Nylon: 1 } }]

    // 2. Do one thing: see how far the bed would go, and sleep in after the first
    const until = saves.map(save => sleepsInUntil(village, save))
    const morning = sleepIn(village, saves[0]!)

    // 3. Check: up on Saturday, with something to sell. Nobody is got up for a box that will still be empty
    expect(until).toEqual([76, 77, 77])
    expect(Object.keys(morning.stock).length).toBeGreaterThan(0)
  })

  it('lets you sleep through a big day you have no way of getting to', () => {
    // 1. Set up: the morning of the Regatta, on the quay past the tram, with the ticket and without it
    const saves = [true, false].map(hasTicket => quiet(27, [], { hasTicket }))

    // 2. Do one thing: see whether the bed offers a lie-in
    const offers = saves.map(save => sleepsInUntil(village, save) !== null)

    // 3. Check: only when you could not have gone
    expect(bigDayOn(27)?.id).toBe('regatta')
    expect(offers).toEqual([false, true])
  })

  it('gets you up on the morning something has given way', () => {
    // 1. Set up: a Sunday in March with nothing on until the clocks change, and a gate handle in the wrong plastic that will crack on Wednesday
    const save = quiet(71, [], { cracks: [{ part: 'gate-handle', day: 74 }] })

    // 2. Do one thing: sleep in
    const after = sleepIn(village, save)

    // 3. Check: Wednesday, with the handle back in the notebook
    expect([sleepsInUntil(village, save), after.day, after.asked]).toEqual([74, 74, ['gate-handle']])
  })

  it('does not wait up for somebody you have no way to reach', () => {
    // 1. Set up: a Monday in June when all that is left is something Wren has to say, past the tram, with a ticket and without one
    const saves = [true, false].map(hasTicket => quiet(8, [], { hasTicket, seen: everyScene.filter(id => id !== 'wren-joins') }))

    // 2. Do one thing: see whether the bed offers a lie-in
    const offers = saves.map(save => sleepsInUntil(village, save) !== null)

    // 3. Check: not while you could go and hear it, and otherwise you are never left with a bed that will not have you
    expect(offers).toEqual([false, true])
  })

  it('leaves the morning after the light where it is, on the very next day', () => {
    // 1. Set up: home off the last tram on a Tuesday, with nothing else on that week before Friday, and every part in a plastic that nobody would want another of
    const wrong = Object.fromEntries(village.parts.map(({ id, plastic, pieces }) => [id, { day: 44, plastic: plastic === 'PLA' ? 'PETG' as const : 'PLA' as const, pieces: pieces ?? 1 }]))
    const night = quiet(44, [], { minute: BEDTIME + 90, fitted: wrong, seen: everyScene.filter(id => id !== 'morning-after' && id !== 'the-bolt') })

    // 2. Do one thing: see what the bed offers
    const until = sleepsInUntil(village, night)

    // 3. Check: only a night’s sleep, and Bex is there when you wake up
    expect(until).toBeNull()
    expect(sceneIn(village, sleep(village, night), 'bedroom')?.id).toBe('morning-after')
  })

  it('leaves the last night of a wait to going to bed as usual', () => {
    // 1. Set up: after eight, on the night before anybody asks and on the one before that
    const late = { minute: BEDTIME }
    const saves = [quiet(10, ['water-butt-tap'], late), quiet(9, ['water-butt-tap'], late)]

    // 2. Do one thing: see what the bed offers
    const until = saves.map(save => sleepsInUntil(village, save))

    // 3. Check: nothing but bed, and then Thursday
    expect(until).toEqual([null, 11])
  })

  it('gets up for a parcel, on the morning it comes', () => {
    // 1. Set up: an empty Monday with filament ordered before the van went, ordered after it had gone, and on the step already
    const ordering = monday({ cash: 200, minute: 16 * 60 })
    const slip = { spools: { PLA: 3 }, finishes: {} }
    const [before, after] = [ordering, { ...ordering, minute: 18 * 60 }].map(save => placeOrder(village, save, slip)) as [Save, Save]
    const onTheStep = monday({ deliveries: [{ id: 'van-1', day: 7, spools: { PLA: 3 } }] })

    // 2. Do one thing: see how far the bed would go in each, and sleep in after the second
    const until = [monday(), before, after, onTheStep].map(save => sleepsInUntil(village, save))
    const morning = sleepIn(village, after)

    // 3. Check: Thursday with nothing coming, and otherwise Tuesday, Wednesday, and nowhere until it is opened
    expect(until).toEqual([11, 9, 10, null])
    expect([morning.day, morning.deliveries.map(({ day }) => day)]).toEqual([10, [10]])
    expect(wake(village, after, morning, 'slept-in').says).toEqual(expect.arrayContaining([...told.sleptIn(10), ...told.vanCame]))
  })

  it('says the day it will really stop on, all through a game', () => {
    // 1. Set up: a whole game by somebody sensible, who has heard everything
    let offers = 0
    const wrong: number[] = []
    const lookAtTheBed = (save: Save) => {
      const until = sleepsInUntil(village, save)
      if (until === null)
        return
      offers++
      const { day } = sleepIn(village, save)
      if (day !== until || Array.from({ length: until - save.day - 1 }, (_, index) => save.day + 1 + index).some(between => asksToday(village, { ...save, day: between }).length > 0))
        wrong.push(save.day)
    }

    // 2. Do one thing: look at the bed after every trip, and try it whenever it offers
    play({ ...newSave(6), seen: everyScene }, () => false, 50, SENSIBLE, lookAtTheBed)

    // 3. Check: it offered often enough, and it was right every time
    expect(offers).toBeGreaterThan(50)
    expect(wrong).toEqual([])
  })
})

describe('sleeping in, with side quests about', () => {
  it('gets you up for somebody with a new one, on the day it comes', () => {
    // 1. Set up: Kit, who has one from day 16, with the other eighteen done, on day 14
    const { 'the-gull': _, ...others } = questsOver
    const save = quiet(14, [], { quests: others })

    // 2. Do one thing: sleep in
    const after = sleepIn(village, save)

    // 3. Check: day 16, and Kit is asking
    expect([after.day, questsOffered(village, after).map(({ id }) => id)]).toEqual([16, ['the-gull']])
    expect(sleepsInUntil(village, after)).toBeNull()
  })

  it('leaves you in bed after one “Not now”, until that one is asked again', () => {
    // 1. Set up: the last Sunday in June. Sunita and Dev each have a new one, with Pat behind them, and Kit has one from Tuesday
    const save = quiet(14, [], { quests: {} })
    const asking = questsOffered(village, save)

    // 2. Do one thing: say not now to the first, and sleep in
    const left = leaveQuest(village, save, asking[0]!.id)
    const after = sleepIn(village, left)

    // 3. Check: one was enough, though two more would still like a word and Kit is on the way. It is three mornings until it is asked again
    expect([asking.length, questsOffered(village, left).length]).toEqual([2, 2])
    expect([sleepsInUntil(village, save), sleepsInUntil(village, left)]).toEqual([null, 17])
    expect(questsOffered(village, after).map(({ id }) => id)).toContain(asking[0]!.id)
  })

  it('keeps you up for one you said yes to, whichever step it is at', () => {
    // 1. Set up: Kit’s gull at each of its steps, with a “Not now” to somebody else the same morning
    const no = { 'swap-shelf': { step: 0, day: 17 } }
    const steps = findQuest(village, 'the-gull')!.steps.map(({ kind }) => kind)
    const at = (step: number, more: Partial<Save> = {}) => quiet(17, [], { quests: { ...questsOver, ...no, 'the-gull': { step, day: 16, ...step > 2 ? { answer: 'owl' } : {} } }, ...more })
    const saves = [at(1), at(2), at(3, { asked: ['decoy-bird'] }), at(4)]

    // 2. Do one thing: see whether the bed offers on each
    const offers = saves.map(save => sleepsInUntil(village, save) !== null)

    // 3. Check: not to look, not to choose and not to make it, and then it is over
    expect(steps).toEqual(['hear', 'look', 'choose', 'make'])
    expect(offers).toEqual([false, false, false, true])
  })
})

describe('the bed by day', () => {
  it('offers a lie-in when nobody needs you, and is only somewhere to sit when they do', () => {
    // 1. Set up: an empty Monday, and one with a job in the notebook
    const saves = [monday(), monday({ asked: ['water-butt-tap'] })]

    // 2. Do one thing: walk up to the bed, and press A
    const labels = saves.map(save => labelFor(village, save, bed))
    const pages = saves.map(save => press(village, save, bed, 0).then)

    // 3. Check: the bedtime page, and then the bed
    expect(labels).toEqual(['Sleep in', 'Sit on the bed'])
    expect(pages).toEqual([{ kind: 'bedtime' }, 'sit'])
  })

  it('asks in words that say how long it is', () => {
    // 1. Set up: a Monday, and somebody who needs you tomorrow, on Thursday, or not for a whole week
    const mornings = [9, 11, 15]

    // 2. Do one thing: read what the bed says
    const words = mornings.map(until => told.sleepInUntil(8, until))

    // 3. Check: tomorrow, the day, and next Monday, because today is Monday too
    expect(words).toEqual([
      'Nobody needs anything until tomorrow. Sleep in until then?',
      'Nobody needs anything until Thursday. Sleep in until then?',
      'Nobody needs anything until next Monday. Sleep in until then?',
    ])
  })

  it('says which day it is when you wake up', () => {
    // 1. Set up: an empty Monday, slept through to Thursday
    const evening = monday()
    const morning = sleepIn(village, evening)

    // 2. Do one thing: wake up
    const { says } = wake(village, evening, morning, 'slept-in')

    // 3. Check: Thursday, before anything else
    expect(says.slice(0, 1)).toEqual(told.sleptIn(11))
    expect(says[0]!.words).toContain('Thursday')
  })

  it('has nothing to say when you never went to sleep', () => {
    // 1. Set up: a job in the notebook, so the bed has no lie-in to offer
    const save = monday({ asked: ['water-butt-tap'] })

    // 2. Do one thing: try to sleep in, and wake up
    const after = wake(village, save, sleepIn(village, save), 'slept-in')

    // 3. Check: the very same village, and no good morning
    expect(after.says).toEqual([])
    expect(after.save).toBe(save)
  })
})
