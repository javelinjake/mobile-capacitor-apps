import type { RoomId, Save } from '../src'
import { describe, expect, it } from 'vitest'
import { announcements, arriving, canGo, canRide, dayOut, guide, idle, isRattling, isTrainOver, labelFor, NOD_OFF, pageOver, partsOf, passTime, playScene, press, railcarRuns, rideTakes, roomOf, rooms, sceneAhead, sceneIn, scenes, stageOf, talkTo, towards, village, villageCalled, villages, wake, wayOn, whereIs, whoElse } from '../src'
import { downTheLine, everywhere, fitted, questsOver, saveWith, yourHouse } from './save-with'

const RATTLING = villageCalled('much-rattling')
const at = (hour: number) => hour * 60
const railcarIn = (room: RoomId) => ({ thing: rooms[room].things.find(({ use }) => use.kind === 'railcar')! })
/** Noon, long after the railcar came out and with nothing left to ask at home, and with these done in the village. */
function later(done: readonly string[] = [], more: Partial<Save> = {}): Save {
  return saveWith({ day: 32, minute: at(12), open: everywhere, hasTicket: true, place: 'works-2', canCarry: 4, quests: questsOver, fitted: fitted(...village.parts.map(({ id }) => id), ...yourHouse, ...done), seen: scenes.filter(({ id }) => !id.startsWith('much-') && !['did-it-strike', 'that-was-it', arriving('much-rattling')].includes(id)).map(({ id }) => id).concat('been-plans-board'), ...more })
}

describe('the railcar', () => {
  it('is under its sheet the day the ticket machine gear goes in, and out the morning after', () => {
    // 1. Set up: the gear in on day 24, on that day and the next one
    const gear = { 'ticket-machine-gear': { day: 24, plastic: 'Nylon' as const, pieces: 1 } }
    const saves = [24, 25].map(day => saveWith({ day, open: everywhere, hasTicket: true, fitted: gear }))

    // 2. Do one thing: go up to it on both days
    const found = saves.map(save => [labelFor(village, save, railcarIn('station')), press(village, save, railcarIn('station'), 0).then ?? null])

    // 3. Check: something under a sheet, and then a railcar
    expect(found).toEqual([['Look under the sheet', null], ['Catch the railcar', { kind: 'railcar' }]])
  })

  it('stays where it is until there is somewhere for it to go, however early the gear was in', () => {
    // 1. Set up: the gear in on day one, the day before the first village opens and the day it does
    const saves = [RATTLING.from - 1, RATTLING.from].map(day => saveWith({ day, fitted: fitted('ticket-machine-gear') }))

    // 2. Do one thing: ask if it runs
    const runs = saves.map(railcarRuns)

    // 3. Check: not before
    expect(runs).toEqual([false, true])
  })

  it('goes out from eight until six, and home whatever the time', () => {
    // 1. Set up: seven in the morning until the minute before you nod off
    const times = [at(7), at(8) - 1, at(8), at(18), at(18) + 1, at(23), NOD_OFF - 1].map(minute => later([], { minute }))

    // 2. Do one thing: ask to go there, and to go home
    const [out, home] = (['much-rattling', 'station'] as const).map(to => times.map(save => canRide(save, to)))

    // 3. Check: the first one and the last one out, and there is always a way home
    expect(out).toEqual([false, false, true, true, false, false, false])
    expect(home).toEqual(times.map(() => true))
  })

  it('can be got to from anywhere in a village, at any hour, so nobody is ever stranded', () => {
    // 1. Set up: every room down the line, every hour of a long day, before anything is mended and after
    const hours = [[], downTheLine].flatMap(done => Array.from({ length: 18 }, (_, hour) => later(done, { minute: at(7 + hour) })))
    const down = villages.flatMap(one => one.rooms as RoomId[])

    // 2. Do one thing: ask the way to bed from each
    const lost = hours.flatMap(save => down.filter(room => towards(save, room, 'bedroom').length === 0 || !canRide(save, 'station')))

    // 3. Check: there always is one
    expect(lost).toEqual([])
    expect(hours.length * down.length).toBeGreaterThan(100)
  })

  it('wakes you up at home, if you nod off on it or in a village', () => {
    // 1. Set up: half past midnight in the lane, with an hour to go
    const late = later([], { minute: NOD_OFF - 30 })

    // 2. Do one thing: get on, and see what you are told in the morning
    const morning = passTime(village, late, rideTakes(late))
    const { says } = wake(village, late, morning, 'nodded-off-riding')

    // 3. Check: the next day at seven, in your own bed, with everything you were carrying
    expect([morning.day, morning.minute]).toEqual([late.day + 1, at(7)])
    expect(morning.carrying).toEqual(late.carrying)
    expect(says[0]!.words).toContain('your own bed')
  })

  it('has something new to say every time, and never the wrong way round', () => {
    // 1. Set up: what Arthur can say on the way there for the first time, and on the way home after
    const there = announcements.filter(({ to, isHome, when }) => !isHome && (!to || to === 'much-rattling') && (!when || when(village, later())))
    const home = announcements.filter(({ to, when }) => !to && (!when || when(village, later([], { seen: ['rail-first'] }))))

    // 2. Do one thing: read the first of them
    const [first] = there

    // 3. Check: he introduces himself, there are enough to go round, and nothing about home on the way there
    expect(first!.id).toBe('rail-first')
    expect([there.length > 3, home.length > 3]).toEqual([true, true])
    expect(announcements.every(({ says }) => says.every(({ who }) => who === 'Arthur'))).toBe(true)
  })

  it('says how long the ride home is, with a seat by the window and without', () => {
    // 1. Set up: on the way home, by somebody who has heard about the workbench. Then the same with the seat
    const save = later([], { seen: ['rail-first', 'rail-bench'] })
    const saves = [save, { ...save, rewards: ['window-seat'] }]

    // 2. Do one thing: read everything Arthur could say that has a time in it
    const times = saves.map(each => announcements.filter(({ isHome, when }) => isHome && (!when || when(village, each))).flatMap(({ says }) => says.map(({ words }) => words)).filter(words => /hour|minutes/.test(words)))

    // 3. Check: an hour when it takes an hour, and twenty minutes when it takes twenty
    expect(saves.map(rideTakes)).toEqual([60, 20])
    expect(times).toEqual([[expect.stringContaining('Home in an hour')], [expect.stringContaining('Home in twenty minutes')]])
  })

  it('tells you about the workbench on the first way home, unless you have a printer you can carry', () => {
    // 1. Set up: somebody without one, somebody who has heard, and somebody with one in the bag
    const [bag] = [{ id: 'mine', kind: 'travelling' as const, job: null }]
    const saves = [later(), later([], { seen: ['rail-first', 'rail-bench'] }), later([], { printers: [{ id: 'one', kind: 'small', job: null }, bag!] })]

    // 2. Do one thing: find what he has been saving up for the ride home
    const news = saves.map(save => announcements.filter(({ isNews, isHome, when }) => isNews && isHome && when!(village, save)).map(({ id }) => id))

    // 3. Check: only the first of them, only the once
    expect(news).toEqual([['rail-bench'], [], []])
  })
})

describe('the way there', () => {
  it('goes to the yard, and then from the railcar, wherever you start', () => {
    // 1. Set up: from the kitchen to the clock tower, and from the clock tower back to the kitchen
    const save = later()
    const steps: [RoomId, RoomId][] = [['station', 'clock-tower'], ['much-rattling', 'kitchen']]

    // 2. Do one thing: ask what to walk to in each
    const found = steps.map(([from, to]) => towards(save, from, to))

    // 3. Check: the railcar on each side, and a door when you are in neither
    expect(found).toEqual([railcarIn('station').thing.at, railcarIn('much-rattling').thing.at])
    expect(towards(save, 'clock-tower', 'kitchen')).toEqual(rooms['clock-tower'].doors[0]!.at)
    expect(towards(save, 'kitchen', 'tea-room')).toEqual(towards(save, 'kitchen', 'station'))
  })
})

describe('the line at the bottom, with a railway in it', () => {
  it('sees to where you are first, and to the other end of the line after that', () => {
    // 1. Set up: a job to measure at home and one in the village, from the kitchen and from the tea room
    const save = later([], { fitted: fitted('ticket-machine-gear'), asked: ['radio-knob', 'cup-rail-caps'] })

    // 2. Do one thing: ask what is next in both
    const rows = (['kitchen', 'tea-room'] as const).map(here => guide(village, save, null, here).to)

    // 3. Check: the one you could walk to, each time
    expect(rows.map(to => to && roomOf(village, save, to))).toEqual(['cottage', 'tea-room'])
  })

  it('takes you home when there is nothing left to do down there', () => {
    // 1. Set up: all six measured and none of them made, standing in the lane with nobody left to talk to
    const save = later([], { asked: RATTLING.jobs, measured: RATTLING.jobs })

    // 2. Do one thing: ask what is next
    const next = guide(village, save, null, 'much-rattling')

    // 3. Check: the railcar, and not somebody’s shelf an hour away
    expect(next).toEqual({ words: 'The railcar’s waiting to take you home', to: { room: 'much-rattling', thing: 'railcar' } })
  })

  it('never sends you down the line when nothing goes there', () => {
    // 1. Set up: a finished part for the tea room in your hands, in the afternoon, at seven in the evening and at seven in the morning
    const saves = [14, 19, 7].map(hour => later([], { minute: at(hour), asked: ['cup-rail-caps'], measured: ['cup-rail-caps'], carrying: [{ part: 'cup-rail-caps', plastic: 'PLA' }] }))

    // 2. Do one thing: ask what is next at home
    const next = saves.map(save => guide(village, save, null, 'kitchen'))

    // 3. Check: off you go, and then when it goes again
    expect(next.map(({ words }) => words)).toEqual(['Fit the caps, in the tea room', 'The railcar goes again at 8:00am', 'The railcar goes at 8:00am'])
    expect(next.slice(1).map(({ to }) => to)).toEqual([null, null])
  })

  it('mentions the village only when there is nothing else to do, and somewhere to go', () => {
    // 1. Set up: nothing to do at home and nobody met yet, then having been, and then everything mended
    const saves = [later(), later([], { seen: [...later().seen, arriving('much-rattling')] }), later(downTheLine, { seen: [...scenes.map(({ id }) => id), 'been-plans-board'] })]

    // 2. Do one thing: ask what is next
    const words = saves.map(save => guide(village, save).words)

    // 3. Check: somewhere to go, more to do there, and then nothing at all until there is something to mend in the morning
    expect(words).toEqual(['The railcar goes to Much Rattling', 'There’s more to mend at Much Rattling', 'Nobody needs you until tomorrow. There’s bed'])
    expect(dayOut(village, saves[2]!, null)).toBeNull()
  })

  it('does not send you off for the day when the last railcar will have gone by the time you have walked there', () => {
    // 1. Set up: the same empty day, at noon, at a quarter past five and at half past seven
    const saves = [12 * 60, 17 * 60 + 15, 19 * 60 + 30].map(minute => later([], { minute }))

    // 2. Do one thing: ask for a day out
    const out = saves.map(save => dayOut(village, save, null)?.words ?? null)

    // 3. Check: only while there is time to walk to the station and catch it
    expect(out).toEqual(['The railcar goes to Much Rattling', null, null])
  })

  it('still tells you about the last railcar when you are standing next to it', () => {
    // 1. Set up: the same empty day, at a quarter past five and at half past seven
    const saves = [17 * 60 + 15, 19 * 60 + 30].map(minute => later([], { minute }))

    // 2. Do one thing: ask for a day out in your kitchen and at the station
    const out = saves.map(save => (['kitchen', 'station'] as const).map(here => dayOut(village, save, here)?.words ?? null))

    // 3. Check: only at the station, and only while there is one
    expect(out).toEqual([[null, 'The railcar goes to Much Rattling'], [null, null]])
  })

  it('takes you to a scene that is waiting in the village before it takes you home, and back there if you went without it', () => {
    // 1. Set up: the last of the eleven is in and the last scene has not been seen, by day and when the railcar has stopped for the night
    const waiting = later(partsOf(RATTLING), { seen: scenes.map(({ id }) => id).filter(id => id !== 'much-rattling-mended').concat('been-plans-board') })
    const late = { ...waiting, minute: at(19) }

    // 2. Do one thing: ask what is next in the tea room and at home, by day, and at home in the evening
    const [there, home, evening] = ([[waiting, 'tea-room'], [waiting, 'kitchen'], [late, 'kitchen']] as const).map(([save, here]) => guide(village, save, null, here))
    const glances = ([[waiting, 'tea-room'], [waiting, 'kitchen']] as const).map(([save, here]) => wayOn(village, save, { following: null, isLed: false, here }).words)

    // 3. Check: to Cyril, and to the railcar from home while it goes, and nobody is sent out in the evening for it
    expect(there).toEqual({ words: 'Everybody’s out by the clock tower', to: { who: 'Cyril' } })
    expect(home).toEqual({ words: 'They’re waiting for you at Much Rattling', to: { room: 'station', thing: 'railcar' } })
    expect(evening!.words).toBe('Nobody needs you until tomorrow. There’s bed')
    expect(glances).toEqual([there!.words, home!.words])
  })

  it('says nothing about Ida to somebody down the line, and nothing about Cyril to somebody at home', () => {
    // 1. Set up: the small door is open at home and nobody has been through it, and the last scene is waiting in the village
    const both = later(partsOf(RATTLING), { fitted: fitted('ticket-machine-gear', 'telescope-focus-knob', ...partsOf(RATTLING)), seen: ['the-note', arriving('much-rattling'), 'did-it-strike', 'that-was-it'] })

    // 2. Do one thing: ask what is ahead on each side
    const ahead = (['kitchen', 'much-rattling'] as const).map(here => sceneAhead(village, both, here)?.id)

    // 3. Check: each side has its own
    expect(ahead).toEqual(['meeting-ida', 'much-rattling-mended'])
  })

  it('counts who is after a word on your side of the line', () => {
    // 1. Set up: all three of the village with something to ask, and nobody at home
    const save = later()

    // 2. Do one thing: ask who else there is, from the kitchen and from the lane
    const found = (['kitchen', 'much-rattling'] as const).map(here => whoElse(village, save, here))

    // 3. Check: nobody at home, and the three of them there
    expect(found.map(people => people.toSorted())).toEqual([[], ['Bea', 'Cyril', 'Hilda']])
  })
})

describe('the village at the other end', () => {
  it('has nobody in it, and lets nobody in, before the railcar goes there', () => {
    // 1. Set up: the day before its first day
    const early = saveWith({ day: RATTLING.from - 1, open: everywhere, hasTicket: true, fitted: fitted('ticket-machine-gear') })

    // 2. Do one thing: look for its people, and try to go
    const found = RATTLING.people.map(who => whereIs(village, early, who))

    // 3. Check: not there, and no way in
    expect(found).toEqual([null, null, null])
    expect(canGo(early, 'much-rattling')).toBe(false)
  })

  it('shouts hello, once, as you get off', () => {
    // 1. Set up: the first time there
    const save = later()

    // 2. Do one thing: play what is waiting in the lane
    const scene = sceneIn(village, save, 'much-rattling')!
    const after = playScene(village, save, scene)

    // 3. Check: Hilda, and it does not happen twice
    expect([scene.id, scene.cast]).toEqual([arriving('much-rattling'), ['Hilda']])
    expect(sceneIn(village, after.save, 'much-rattling')).toBeNull()
  })

  it('has Cyril ask you whether it strikes, once four jobs are done', () => {
    // 1. Set up: three jobs done, and four, having arrived
    const saves = [3, 4].map(many => later(RATTLING.jobs.slice(0, many), { seen: [...later().seen, arriving('much-rattling')] }))

    // 2. Do one thing: talk to him
    const says = saves.map(save => talkTo(village, save, 'Cyril').says.map(({ words }) => words).join(' '))

    // 3. Check: only the second time
    expect(says.map(words => words.includes('Does it strike?'))).toEqual([false, true])
  })

  it('has Bea drum the hour for him, on the hour, after the third job of the side quest', () => {
    // 1. Set up: the drumstick tips have just gone in, at twenty to three
    const save = later([...RATTLING.jobs, ...RATTLING.side], { minute: at(14) + 40, seen: [...later().seen, arriving('much-rattling'), 'did-it-strike'] })

    // 2. Do one thing: play what is waiting in the lane
    const scene = sceneIn(village, save, 'much-rattling')!
    const after = playScene(village, save, scene)

    // 3. Check: her scene, and it lasts until three o’clock exactly
    expect(scene.id).toBe('that-was-it')
    expect(after.save.minute).toBe(at(15))
  })

  it('has everybody in the last scene, which counts as seen when it is over and not before', () => {
    // 1. Set up: all eleven in, and everything else there has been seen
    const save = later(partsOf(RATTLING), { minute: at(15) + 10, seen: scenes.map(({ id }) => id).filter(id => id !== 'much-rattling-mended') })

    // 2. Do one thing: play it, put the phone down half way through, and then see it to the end
    const scene = sceneIn(village, save, 'much-rattling')!
    const half = playScene(village, save, scene)
    const over = pageOver(half.save, half.then as { kind: 'finale', village: 'much-rattling' })

    // 3. Check: all three of them, the hour, a page of its own, and it comes round again until it has been seen
    expect(scene.cast!.toSorted()).toEqual(RATTLING.people.toSorted())
    expect([half.save.minute, half.then]).toEqual([at(16), { kind: 'finale', village: 'much-rattling' }])
    expect([sceneIn(village, half.save, 'much-rattling')?.id, sceneIn(village, over, 'much-rattling')]).toEqual(['much-rattling-mended', null])
  })

  it('keeps the last scene until nothing there is drooping or cracked, so that nothing can rattle in it', () => {
    // 1. Set up: all eleven in, with the pads in the wrong plastic, before they split and after, and then in the right one
    const done = later(partsOf(RATTLING), { seen: scenes.map(({ id }) => id).filter(id => id !== 'much-rattling-mended') })
    const wrong = { ...done, fitted: { ...done.fitted, 'viaduct-pads': { ...done.fitted['viaduct-pads']!, plastic: 'PLA' as const } } }
    const split = { ...wrong, asked: ['viaduct-pads'] }

    // 2. Do one thing: see what is waiting in the lane, and what is next, each time
    const waiting = [wrong, split, done].map(save => sceneIn(village, save, 'much-rattling')?.id ?? null)

    // 3. Check: not until they are as they should be, by the same rule as a place at home. Split, they are a job to do first
    expect(waiting).toEqual([null, null, 'much-rattling-mended'])
    expect(guide(village, split, null, 'much-rattling').words).toBe('Measure the foot of the viaduct, at the end of the lane')
  })

  it('shakes for as long as a train is going over, on every hour, until the pads are in', () => {
    // 1. Set up: just before the hour, on it, and well after it, with everything loose, with the pads in, and with one split
    const minutes = [at(15) - 1, at(15), at(15) + 7, at(15) + 8]
    const pads = later(['viaduct-pads'])
    const split = { ...pads, asked: ['viaduct-pads'], fitted: { ...pads.fitted, 'viaduct-pads': { ...pads.fitted['viaduct-pads']!, plastic: 'PLA' as const } }, cracks: [{ part: 'viaduct-pads', day: pads.day }] }

    // 2. Do one thing: look at each of the three at each of those times
    const found = [later(), pads, split].map(save => minutes.map(minute => [isTrainOver({ minute }), isRattling({ ...save, minute })]))

    // 3. Check: the trains never stop, and the rattling does
    expect(found[0]).toEqual([[false, false], [true, true], [true, true], [false, false]])
    expect(found[1]).toEqual([[false, false], [true, false], [true, false], [false, false]])
    expect(found[2]).toEqual(found[0])
  })

  it('says nothing about the pegboard at home when a job goes in', () => {
    // 1. Set up: the caps for Hilda’s cup rail, in your hands
    const save = later([], { fitted: fitted('ticket-machine-gear'), asked: ['cup-rail-caps'], measured: ['cup-rail-caps'], carrying: [{ part: 'cup-rail-caps', plastic: 'PLA' }] })
    const thing = rooms['tea-room'].things.find(({ id }) => id === 'cup-rail-caps')!

    // 2. Do one thing: fit them
    const { save: after, says, fitted: done } = press(village, save, { thing }, 0)

    // 3. Check: in, and paid for, and not a word about hooks
    expect([done, after.cash - save.cash]).toEqual(['cup-rail-caps', 18])
    expect(says.some(({ words }) => /peg|hook/.test(words))).toBe(false)
  })

  it('changes what its people say as things are mended', () => {
    // 1. Set up: the day you arrive, half way, and at the end
    const saves = [later(), later(RATTLING.jobs), later(partsOf(RATTLING), { seen: scenes.map(({ id }) => id) })]

    // 2. Do one thing: read the newest thing each of them has to say
    const newest = RATTLING.people.map(who => saves.map(save => idle[who].filter(({ when }) => !when || when(village, save)).at(-1)!.says))

    // 3. Check: three different things each, and at least three to choose from every time
    expect(newest.map(lines => new Set(lines).size)).toEqual([3, 3, 3])
    expect(saves.flatMap(save => RATTLING.people.map(who => idle[who].filter(({ when }) => !when || when(village, save)).length)).filter(count => count < 3)).toEqual([])
  })

  it('is talked about at home by Bex, Arthur and Pat, once you have been', () => {
    // 1. Set up: before you go, and after
    const saves = [later(), later([], { seen: [...later().seen, arriving('much-rattling')] })]

    // 2. Do one thing: count what each of them could say
    const counts = saves.map(save => (['Bex', 'Arthur', 'Pat'] as const).map(who => idle[who].filter(({ when }) => !when || when(village, save)).length))

    // 3. Check: one more each
    expect(counts[1]!.map((count, index) => count - counts[0]![index]!)).toEqual([1, 1, 1])
    expect(stageOf(saves[1]!, RATTLING)).toBe('jobs')
  })
})
