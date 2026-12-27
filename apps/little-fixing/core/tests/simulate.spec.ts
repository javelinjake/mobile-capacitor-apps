import type { AreaId, Save } from '../src/rules/types'
import type { Kind, Spot, Summary, Tiles, Walk } from '../src/simulate'
import { describe, expect, it } from 'vitest'
import { talkTo } from '../src/play/talk'
import { monthOf, yearOf } from '../src/rules/calendar'
import { PATS_VAN } from '../src/rules/deliveries'
import { newSave } from '../src/rules/save'
import { village } from '../src/rules/village'
import { TILES_A_SECOND } from '../src/rules/walk'
import { ALWAYS_WRONG, atTheEnd, balanceTable, BIKE_TILES_A_SECOND, daysOutside, furthestOff, GIVES_THINGS_AWAY, GOES_DOWN_THE_LINE, GOES_TO_THE_BEACH, KINDS, LOOKS_INTO_EVERYTHING, mapWalks, mayTable, median, NEAR_ENOUGH, openedTable, ORDERS_THE_NIGHT_BEFORE, placeOn, playThrough, readingInMay, roughWalks, secondsTo, simulate, storyParts, TAKES_THINGS_APART, targets, TRAM_SECONDS, whyMoreParts } from '../src/simulate'
import { orderAhead } from '../src/simulate/by-van'
import { errands, LETTERS_A_SECOND, whoAsks } from '../src/simulate/errands'
import { teaches } from '../src/story'
import { downTheLine, everywhere, fitted, saveWith } from './save-with'

const walk = roughWalks(village)
const [everything, storyOnly, noTravelling, noWheels, nothing] = KINDS as [Kind, Kind, Kind, Kind, Kind]

describe('getting about', () => {
  /** Ninety tiles outside and nine inside to anywhere, except the tram stops, which are all next to where you are. */
  const flat: Walk = (_, to) => to.startsWith('stop-') ? { outside: 0, inside: 0 } : { outside: 90, inside: 9 }

  it('is quicker on the bike, but only outside', () => {
    // 1. Set up: the same walk with and without one
    const saves = [saveWith(), saveWith({ gear: ['bike'] })]

    // 2. Do one thing: time it
    const seconds = saves.map(save => secondsTo(village, save, flat, false, 'bed', 'Pat'))

    // 3. Check: the nine tiles inside are walked both times
    expect(seconds[0]).toBeCloseTo(99 / TILES_A_SECOND)
    expect(seconds[1]).toBeCloseTo(90 / BIKE_TILES_A_SECOND + 9 / TILES_A_SECOND)
  })

  it('goes by tram once Len’s lever is on, for somebody who takes it', () => {
    // 1. Set up: two stops at either end of a long walk, and a village before and after the lever
    const long: Walk = (from, to) => from.startsWith('stop-') || to.startsWith('stop-') ? { outside: 5.4, inside: 0 } : { outside: 540, inside: 0 }
    const before = saveWith({ open: everywhere, hasTicket: true })
    const after = { ...before, fitted: fitted('tram-lever') }

    // 2. Do one thing: time it before, after, and after for somebody who will not
    const seconds = [secondsTo(village, before, long, true, 'bed', 'Dov'), secondsTo(village, after, long, true, 'bed', 'Dov'), secondsTo(village, after, long, false, 'bed', 'Dov')]

    // 3. Check: nine seconds on board, and one at each end
    expect(seconds.map(Math.round)).toEqual([100, TRAM_SECONDS + 2, 100])
  })

  it('keeps to the places that are open', () => {
    // 1. Set up: the allotments, by the back gate from home, or the long way round by the high street
    const open: AreaId[] = ['home', 'street', 'allotments']
    const ways = [walk('bed', 'part-hose-joint', open), walk('stop-street', 'works-1', ['home', 'street', 'works'])]

    // 2. Do one thing: shut everything but where they start and finish
    const shut = [walk('Pat', 'part-crane-switch', ['home', 'street'])]

    // 3. Check: there is a way to both, and none to a place that is shut
    expect(ways.every(({ outside }) => outside > 0 && Number.isFinite(outside))).toBe(true)
    expect(shut[0]!.outside).toBe(Number.POSITIVE_INFINITY)
  })
})

describe('the drawn maps', () => {
  const end = atTheEnd(village, newSave(1))
  const measured = mapWalks(village, end, walk)
  const far = ({ outside, inside }: Tiles) => outside + inside

  it('say how far it is to walk, there and back', () => {
    // 1. Set up: the maps, with everything mended
    // 2. Do one thing: walk from bed to the garden gate, and back
    const [there, back] = [measured('bed', 'part-gate-handle', everywhere), measured('part-gate-handle', 'bed', everywhere)]

    // 3. Check: some of it is inside and some is not, and the way back is about as far
    expect(there.inside).toBeGreaterThan(5)
    expect(there.outside).toBeGreaterThan(2)
    expect(Math.abs(far(there) - far(back))).toBeLessThan(6)
  })

  it('agree with the rough distances to within a third, all over the village', () => {
    // 1. Set up: everything worth walking to
    const spots: Spot[] = ['bed', 'garage', 'shop', 'works-2', 'Pat', 'Dov', 'stall', ...village.parts.map(({ id }) => `part-${id}` as const)]
    const onAMap = spots.filter(spot => placeOn(village, end, spot))
    const pairs = onAMap.flatMap((from, index) => onAMap.slice(index + 1).map(to => [from, to] as const))

    // 2. Do one thing: walk from each to every other, both ways of measuring
    const [onTheMaps, roughly] = [measured, walk].map(how => pairs.reduce((sum, [from, to]) => sum + far(how(from, to, everywhere)), 0)) as [number, number]

    // 3. Check: every one of them is on a map, and the two totals are near enough
    expect(onAMap).toHaveLength(spots.length)
    expect(onTheMaps / roughly).toBeGreaterThan(2 / 3)
    expect(onTheMaps / roughly).toBeLessThan(4 / 3)
  })

  it('make the game take as long as the rough distances do, to within a tenth', () => {
    // 1. Set up: the same village, walked both ways
    const ways = [measured, walk]

    // 2. Do one thing: play it to the end on each
    const [onTheMaps, roughly] = ways.map(way => playThrough(village, way, everything, 1).seconds) as [number, number]

    // 3. Check: so the table means the same whichever it is made from
    expect(Math.abs(onTheMaps / roughly - 1)).toBeLessThan(0.1)
  })
})

/** What the story player has to do on the way, because the same people ask for it first. */
const ASKED_FIRST = ['Printer feet', 'Shelf pegs', 'Shower bracket', 'Parcel scale feet', 'Fender plugs', 'Hive roof catch', 'Stall pegs', 'Guard’s whistle', 'Skylight catch']

describe('the five kinds of player', () => {
  it('include one who does the 23 parts the ending needs, and the nine they cannot skip', () => {
    // 1. Set up: the lens gear, and everything it waits for
    const needed = storyParts(village)

    // 2. Do one thing: play that game
    const { save, finished } = playThrough(village, walk, storyOnly, 1)

    // 3. Check: the light comes back with those in, and nothing else but what somebody asks for before one of them
    const others = village.parts.filter(({ id }) => save.fitted[id] && !needed.has(id)).map(({ name }) => name)
    expect([needed.size, finished]).toEqual([23, true])
    expect([...needed].filter(id => !save.fitted[id])).toEqual([])
    expect(others).toEqual(ASKED_FIRST)
  })

  it('is never kept waiting for more than half an hour, in the villages where it used to be', () => {
    // 1. Set up: the three villages out of a hundred where Noor was longest in asking for the lantern clips
    const seeds = [70, 40, 51]

    // 2. Do one thing: play each of them for the story and nothing else
    const waits = seeds.map(seed => playThrough(village, walk, storyOnly, seed).longestWait / 60)

    // 3. Check: half an hour at the very most between one part and the next
    expect(Math.max(...waits)).toBeLessThan(30)
  })

  it('are asked for the same thing as you are, when you talk to somebody', () => {
    // 1. Set up: Unit 4 is open. Bex wants the drawer pulls, which the story needs, and before that something for home
    const save = saveWith({ day: 20, open: everywhere, hasTicket: true, place: 'garage', fitted: fitted('gate-handle', 'radio-knob', 'works-door-crank'), seen: ['first-morning'] })
    const forBex = (after: Save) => [
      whoAsks(village, storyParts(village))(after).filter(({ who }) => who === 'Bex').map(({ id }) => id),
      talkTo(village, after, 'Bex').save.asked,
    ]

    // 2. Do one thing: see what she asks each of them for, and again once her three things for home are done
    const [now, later] = [save, { ...save, fitted: { ...save.fitted, ...fitted('printer-feet', 'shelf-pegs', 'shower-bracket') } }].map(forBex)

    // 3. Check: the same as in the game, both times, and never straight to the drawer pulls
    expect(now).toEqual([['printer-feet'], ['printer-feet']])
    expect(later).toEqual([['pattern-drawer-pulls'], ['pattern-drawer-pulls']])
  })

  it('leave somebody be when what they want is no help to the story, now or later', () => {
    // 1. Set up: Arthur wants his bench ends, and after the nylon his ticket gear. Tomasz wants a whistle, and has his crank
    const station = ['station-clock-hand', 'signal-lever-cap', 'works-door-crank']
    const saves = [station, [...station, 'reel-handle']].map(parts => saveWith({ day: 20, open: everywhere, hasTicket: true, fitted: fitted(...parts) }))

    // 2. Do one thing: see what the story player would do for the two of them, before the nylon and after
    const atTheStation = saves.map(save => whoAsks(village, storyParts(village))(save).filter(({ who }) => who === 'Arthur' || who === 'Tomasz').map(({ id }) => id))

    // 3. Check: nothing, and then only the gear. The bench ends come after it, and the crank was all the story needed of Tomasz
    expect(atTheStation).toEqual([[], ['ticket-machine-gear']])
  })

  it('never buy what they go without, and buy the rest', () => {
    // 1. Set up: the three who go without something, and what the first one buys
    const kinds = [everything, noTravelling, noWheels, nothing]

    // 2. Do one thing: play one game of each
    const gear = kinds.map(kind => playThrough(village, walk, kind, 1).save.gear.filter(id => id !== 'small-printer' && id !== 'large-printer').sort())

    // 3. Check: each is missing just what it should be
    expect(gear).toEqual([['backpack', 'bike', 'travelling-printer'], ['backpack', 'bike'], ['backpack', 'travelling-printer'], []])
  })

  it('play the same game twice in the same village', () => {
    // 1. Set up: one seed, and another
    const seeds = [7, 7, 8]

    // 2. Do one thing: play them
    const [first, again, other] = seeds.map(seed => playThrough(village, walk, everything, seed))

    // 3. Check: the same to the last penny, and a different village is a different game
    expect(again).toEqual(first)
    expect(other!.seconds).not.toBe(first!.seconds)
  })

  it('hold every target, with everything mended in the first November and in 4.5 hours or near it', () => {
    // 1. Set up: somebody who does everything
    // 2. Do one thing: play four villages, and take the middle of them
    const summary = simulate(village, walk, everything, 4)

    // 3. Check: all seven targets, the month, and the hours within a tenth
    expect(targets(summary).filter(({ isHeld }) => !isHeld)).toEqual([])
    expect([monthOf(summary.days), yearOf(summary.days)]).toEqual(['November', 1])
    expect(Math.abs(summary.hours - 4.5)).toBeLessThanOrEqual(0.45)
  })

  it('hold every target for somebody who looks into everything too, and who still cannot get ahead of the year', () => {
    // 1. Set up: somebody who waits to be asked, and somebody who never does. Both of them go down the line
    const kinds = [GOES_DOWN_THE_LINE, LOOKS_INTO_EVERYTHING]

    // 2. Do one thing: play three villages of each
    const [asked, found] = kinds.map(kind => simulate(village, walk, kind, 3))

    // 3. Check: all 60 parts, the eight in the house and everything down the line, in less of their time, all seven targets, and each place in the same month as anybody
    const months = (opened: Summary['opened']) => Object.values(opened).map(monthOf)
    expect(targets(found!).filter(({ isHeld }) => !isHeld)).toEqual([])
    expect([found!.parts, found!.hours < asked!.hours]).toEqual([68 + downTheLine.length, true])
    expect(months(found!.opened)).toEqual(months(asked!.opened))
  })

  it('all have the year in the same order: the harbour as June comes in, and the light in November', () => {
    // 1. Set up: all eight kinds of player, those who go without things, the one who goes down the line and the one who is always wrong included
    const kinds = [...KINDS, GOES_DOWN_THE_LINE, LOOKS_INTO_EVERYTHING, ALWAYS_WRONG]

    // 2. Do one thing: play two villages of each
    const summaries = kinds.map(kind => simulate(village, walk, kind, 2))

    // 3. Check: they all get to the end, nothing is more than three days from its month, and nobody is left with nothing on for three mornings
    expect(summaries.map(({ finished }) => finished)).toEqual(kinds.map(() => 2))
    expect(summaries.filter(({ offMonth }) => offMonth.days > NEAR_ENOUGH).map(({ kind }) => kind.name)).toEqual([])
    expect(summaries.filter(({ emptyMornings }) => emptyMornings > 2).map(({ kind }) => kind.name)).toEqual([])
  })
})

describe('somebody who never misses a kerb day', () => {
  it('has nearly all of the twelve apart by the time the light is on, and the village mended as soon as anybody', () => {
    // 1. Set up: somebody who walks past, and somebody who takes everything home
    const kinds = [everything, TAKES_THINGS_APART]

    // 2. Do one thing: play a village with each
    const [passer, taker] = kinds.map(kind => playThrough(village, walk, kind, 1))
    const { designs, apart } = taker!.save
    // With Mending Morning in it as well, May is near the top of what it may take, so it is measured as `simulate` does: the middle of a few villages.
    const may = simulate(village, walk, TAKES_THINGS_APART, 5).may + readingInMay(village) / 60

    // 3. Check: ten or more drawings, three in the jar for each, within three days of each other, and the free month still between 50 and 75 minutes
    expect([passer!.save.designs, designs.length >= 10, apart.jar]).toEqual([[], true, designs.length * 3])
    expect(Math.abs(taker!.save.day - passer!.save.day)).toBeLessThanOrEqual(3)
    expect(may).toBeGreaterThan(50)
    expect(may).toBeLessThan(75)
  })

  it('changes nothing by giving everybody a present and seeing to the notice board: every part, and the light on the same evening or near it', () => {
    // 1. Set up: somebody who never does, and somebody who never misses a card and knows what everybody would love
    const kinds = [everything, GIVES_THINGS_AWAY]

    // 2. Do one thing: play a year as each
    const [keeper, giver] = kinds.map(kind => playThrough(village, walk, kind, 1))

    // 3. Check: plenty given and plenty of cards seen to, nothing left undone, and nobody waited longer for the light
    expect([keeper!.save.cardsDone, Object.keys(keeper!.save.presents).length]).toEqual([0, 0])
    expect(Object.keys(giver!.save.presents).length).toBeGreaterThanOrEqual(5)
    expect(giver!.save.cardsDone).toBeGreaterThan(10)
    expect([keeper!.finished, giver!.finished]).toEqual([true, true])
    expect(Math.abs(giver!.save.day - keeper!.save.day)).toBeLessThanOrEqual(3)
  })
})

describe('somebody who orders filament the night before', () => {
  it('fills in a slip in time for the van, and does not go to a counter while it is coming', () => {
    // 1. Set up: two jobs that take ASA with none left, at noon and after the van has gone, and somebody who never orders
    const save = saveWith({ day: 3, minute: 720, cash: 64, open: ['home', 'street'], seen: [PATS_VAN], asked: ['gate-handle', 'radio-knob'], measured: ['gate-handle', 'radio-knob'], spools: { PLA: 9, PETG: 9, TPU: 9, ASA: 0, Nylon: 0 } })

    // 2. Do one thing: let each of them order
    const [noon, evening, other] = [orderAhead(village, save, ORDERS_THE_NIGHT_BEFORE), orderAhead(village, { ...save, minute: 1030 }, ORDERS_THE_NIGHT_BEFORE), orderAhead(village, save, everything)]

    // 3. Check: ASA in the parcel for the first, and nothing at all for the others. The first is not going to Pat's for a spool now
    expect(noon!.deliveries[0]!.spools.ASA).toBeGreaterThanOrEqual(1)
    expect([evening!.deliveries, other]).toEqual([[], save])
    expect(errands(village, noon!, ORDERS_THE_NIGHT_BEFORE, []).filter(({ at }) => at === 'Pat')).toEqual([])
    expect(errands(village, save, everything, []).filter(({ at }) => at === 'Pat')).toHaveLength(1)
  })

  it('does every one of the 60 and the eight in the house, as soon as anybody else does or near it', () => {
    // 1. Set up: somebody who goes to the counter, and somebody who waits for the van
    const kinds = [everything, ORDERS_THE_NIGHT_BEFORE]

    // 2. Do one thing: play three villages of each
    const [counter, byVan] = kinds.map(kind => simulate(village, walk, kind, 3))

    // 3. Check: all of it done, never half an hour without a part going in, and within three days of each other
    expect(byVan!.parts).toBe(68)
    expect(byVan!.longestWait).toBeLessThan(30)
    expect(Math.abs(byVan!.days - counter!.days)).toBeLessThanOrEqual(3)
  })
})

describe('somebody who goes to the beach some mornings', () => {
  it('has most of the finds by the time the light is lit, and gets there no later than anybody else', () => {
    // 1. Set up: somebody who never goes, and somebody who does
    const kinds = [everything, GOES_TO_THE_BEACH]

    // 2. Do one thing: play three villages of each, and look in the pockets of the second
    const [never, goes] = kinds.map(kind => simulate(village, walk, kind, 3))
    const { save } = playThrough(village, walk, GOES_TO_THE_BEACH, 1)

    // 3. Check: all 60 and the eight in the house done, within three days of each other, and twelve or more of the 18 finds
    expect(goes!.parts).toBe(68)
    expect(Math.abs(goes!.days - never!.days)).toBeLessThanOrEqual(3)
    expect(Object.keys(save.finds).length).toBeGreaterThanOrEqual(12)
  })
})

describe('the table', () => {
  it('says why the story player has more parts to do than the spec has', () => {
    // 1. Set up: one game each for somebody who does everything and somebody who is after the story
    const summaries = [everything, storyOnly].map(kind => simulate(village, walk, kind, 1))

    // 2. Do one thing: print their rows, and what goes under them
    const [, all, story] = balanceTable(summaries).split('\n')
    const why = whyMoreParts(summaries)

    // 3. Check: the 60 and the eight in the house for the one, the spec's 23 beside today's 32 for the other, and one note, about that player only, that names the nine
    expect(all).toContain('68 of 68  ')
    expect(story).toContain('32 of 68 (23)')
    expect(why).toHaveLength(1)
    expect(why[0]).toContain(storyOnly.name)
    expect(why[0]).toContain(`These 9 come first: ${ASKED_FIRST.join(', ')}.`)
  })
})

describe('the year', () => {
  it('counts how far a day is from its month, before it and after it', () => {
    // 1. Set up: June is days 8 to 14
    const days = [6, 7, 8, 14, 15, 24]

    // 2. Do one thing: see how far outside it each one is
    const outside = days.map(day => daysOutside(day, 'June'))

    // 3. Check: nothing on the first day and the last, and a day for each one either side
    expect(outside).toEqual([2, 1, 0, 0, 1, 10])
  })

  it('goes by the worst of all the games, and by any place that somebody never got to', () => {
    // 1. Set up: a game that keeps to the year, the same one with the pier in September, and one that never got to the works
    const good = playThrough(village, walk, everything, 1)
    const late = { ...good, opened: { ...good.opened, pier: 30 } }
    const { works: _, ...withoutTheWorks } = good.opened

    // 2. Do one thing: find what was furthest off
    const worst = [[good, late], [late, { ...good, opened: withoutTheWorks }]].map(furthestOff)

    // 3. Check: the pier by nine days, and then the works by for ever
    expect(worst).toEqual([{ milestone: 'pier', days: 9 }, { milestone: 'works', days: Number.POSITIVE_INFINITY }])
  })

  it('prints the month and the day for each place', () => {
    // 1. Set up: one game
    const summary = simulate(village, walk, everything, 1)

    // 2. Do one thing: print its row
    const [heading, row] = openedTable(village, [summary]).split('\n')

    // 3. Check: the month it should be is over the month it was
    expect(heading).toMatch(/harbour, June.*pier, July.*station, August.*works, September.*observatory, October.*lighthouse, November.*the light, November/)
    expect(row).toMatch(/July, day \d+ .*August, day \d+ .*September, day \d+ .*October, day \d+ .*November, day \d+ .*November, day \d+/)
  })

  it('has a free May of 50 to 75 minutes, for somebody new who reads everything once', () => {
    // 1. Set up: somebody who does everything, and what there is to read in the house and on the high street
    const summary = simulate(village, walk, everything, 5)
    const reading = readingInMay(village) / 60

    // 2. Do one thing: print how long May takes
    const [, row] = mayTable([summary], readingInMay(village)).split('\n')

    // 3. Check: the reading is a good part of it, the two come to what the plan wants, and both are in the table
    const together = summary.may + reading
    expect(reading).toBeGreaterThan(10)
    expect([together >= 50, together <= 75]).toEqual([true, true])
    expect(row).toContain(`${Math.round(summary.may)}m`)
    expect(row).toContain(`${Math.round(together)}m`)
  })

  it('counts the time it takes to be taught what the repairs of May ask for at the bench', () => {
    // 1. Set up: the village, and the same one with nothing in it asking for a first layer
    const quick = { ...village, parts: village.parts.map(part => ({ ...part, skills: [] })), extras: village.extras.map(part => ({ ...part, skills: [] })) }

    // 2. Do one thing: see how long there is to read in May in both
    const [reading, without] = [village, quick].map(readingInMay)

    // 3. Check: the difference is Pat’s three lines about the first layer, and nothing about the fit, which waits for June
    const lesson = teaches.layer.reduce((sum, { words }) => sum + words.length, 0) / LETTERS_A_SECOND
    expect(reading! - without!).toBeCloseTo(lesson)
  })
})

describe('the targets', () => {
  it('are missed when the game is worse', () => {
    // 1. Set up: a real summary, spoiled in each of the seven ways
    const good = simulate(village, walk, everything, 1)
    const spoiled: Partial<Summary>[] = [{ averageWalk: 20 }, { walking: 0.5 }, { longestWait: 31 }, { boughtAll: 0 }, { offMonth: { days: 4, milestone: 'pier' } }, { emptyMornings: 3 }, { finished: 0 }]

    // 2. Do one thing: see which target each one misses
    const missed = spoiled.map(change => targets({ ...good, ...change }).findIndex(({ isHeld }) => !isHeld))

    // 3. Check: its own
    expect(missed).toEqual([0, 1, 2, 3, 4, 5, 6])
  })

  it('go by the middle game', () => {
    // 1. Set up: an odd number of games, and an even one, out of order
    const games = [[9, 1, 2], [4, 1, 3, 100]]

    // 2. Do one thing: find the middle
    const middles = games.map(median)

    // 3. Check: one long game does not move it
    expect(middles).toEqual([2, 3.5])
  })
})
