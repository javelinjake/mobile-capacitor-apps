import type { Save } from '../src'
import type { Played } from '../src/simulate'
import { describe, expect, it } from 'vitest'
import { asksToday, BEST_ANSWER, canFind, closeStall, countFitted, find, fit, isItsTurn, isVillageOpen, nextStallDay, openPitch, partsOf, pitchToday, rooms, stageOf, stallDay, stallIsOn, tallyOf, village, villageCalled, villageOf, villages, villageStories, whatIsNext, whatWent, whoMinds, whoStops } from '../src'
import { checkOtherVillage } from '../src/check'
import { lookInto } from '../src/play/finding'
import { GOES_DOWN_THE_LINE, KINDS, LOOKS_INTO_EVERYTHING, playThrough, roughWalks } from '../src/simulate'
import * as told from '../src/story/told'
import { gameOf } from './games'
import { everywhere, fitted, plenty, saveWith } from './save-with'

const RATTLING = villageCalled('much-rattling')
const ALL = partsOf(RATTLING)
/** Noon on a Thursday, long after the railcar came out, with these done in the village. */
function downThere(done: readonly string[], more: Partial<Save> = {}): Save {
  return saveWith({ day: 32, minute: 720, open: everywhere, hasTicket: true, spools: plenty, fitted: fitted('ticket-machine-gear', 'reel-handle', ...done), ...more })
}
/** Fits one in the right plastic, straight out of your hands. */
function mend(save: Save, id: string): Save {
  const { plastic } = village.extras.find(part => part.id === id)!
  return fit(village, { ...save, asked: [...save.asked, id], carrying: [{ part: id, plastic }] }, id, 0)
}
const WEDNESDAY = 31
const at = (hour: number) => hour * 60

describe('a village down the line', () => {
  it('has six jobs, a side quest of three and a big one of two, all of its own', () => {
    // 1. Set up: every village there is
    // 2. Do one thing: count what is on its three lists, and look for anything it shares with another, or with the pegboard
    const counts = villages.map(({ jobs, side, big }) => [jobs.length, side.length, big.length])
    const everyOne = villages.flatMap(partsOf)
    const shared = everyOne.filter((id, index) => everyOne.indexOf(id) !== index || village.parts.some(part => part.id === id))

    // 3. Check: eleven each, nothing twice, and the pegboard still has its sixty
    expect(counts).toEqual(villages.map(() => [6, 3, 2]))
    expect(shared).toEqual([])
    expect(village.parts).toHaveLength(60)
  })

  it('opens the side quest at four jobs, and not at three', () => {
    // 1. Set up: the first three done, and the first four
    const [three, four] = [3, 4].map(many => downThere(RATTLING.jobs.slice(0, many)))

    // 2. Do one thing: ask how far it has got, and whether the ear trumpet could be asked for
    const found = [three!, four!].map(save => [stageOf(save, RATTLING), isItsTurn(save, 'ear-trumpet'), asksToday(village, save).some(({ id }) => id === 'ear-trumpet')])

    // 3. Check: not yet, and then yes. And any four will do
    expect(found).toEqual([['jobs', false, false], ['side', true, true]])
    expect(stageOf(downThere(RATTLING.jobs.slice(2)), RATTLING)).toBe('side')
  })

  it('has its side quest one job at a time, and the big one after the third', () => {
    // 1. Set up: four jobs done, and then each of the three in turn
    const four = RATTLING.jobs.slice(0, 4)
    const saves = [0, 1, 2, 3].map(many => downThere([...four, ...RATTLING.side.slice(0, many)]))

    // 2. Do one thing: see what is next each time, less the two ordinary jobs that are left
    const next = saves.map(save => whatIsNext(save, RATTLING).filter(id => !RATTLING.jobs.includes(id)))

    // 3. Check: one, one, one, and then both of the big one at once
    expect(next).toEqual([['ear-trumpet'], ['bell-rope-guide'], ['drumstick-tips'], ['bell-clapper-collar', 'viaduct-pads']])
  })

  it('has three of the six for you at a time, one from each of them to begin with, and another as each is mended', () => {
    // 1. Set up: the first visit, and then every number of the six done, whichever three were done first
    const first = downThere([])
    const later = RATTLING.jobs.map((_, many) => downThere(RATTLING.jobs.slice(0, many + 1)))
    const backwards = downThere(RATTLING.jobs.slice(0, 3).toReversed().slice(0, 1))

    // 2. Do one thing: count what could be taken on
    const jobsNow = (save: Save) => whatIsNext(save, RATTLING).filter(id => RATTLING.jobs.includes(id))
    const counts = [first, ...later].map(save => jobsNow(save).length)

    // 3. Check: never more than three, one from everybody who lives there on the first visit, and all six in the end
    expect(counts).toEqual([3, 3, 3, 3, 2, 1, 0])
    expect(new Set(jobsNow(first).map(id => find(village, id).who))).toEqual(new Set(RATTLING.people))
    expect(jobsNow(backwards)).toEqual([RATTLING.jobs[0], RATTLING.jobs[1], RATTLING.jobs[3]])
  })

  it('says a job can wait when you have three to be going on with, and never that somebody will ask', () => {
    // 1. Set up: the first visit, and the same with one of the three mended
    const [first, one] = [[], RATTLING.jobs.slice(0, 1)].map(done => downThere(done, { asked: ['gate-handle'], fitted: fitted('gate-handle', 'ticket-machine-gear', 'reel-handle', ...done) }))
    const fourth = find(village, RATTLING.jobs[3]!)

    // 2. Do one thing: look at the fourth, before and after
    const [before, after] = [first!, one!].map(save => lookInto(village, save, fourth, []))

    // 3. Check: it keeps, and then it goes in the notebook
    expect(before!.says.at(-1)).toEqual(told.oneThingAtATime[0])
    expect([before!.save.asked.includes(fourth.id), after!.save.asked.includes(fourth.id)]).toEqual([false, true])
  })

  it('lets you take on the six by looking at them, and never a job the story turns on', () => {
    // 1. Set up: a village with nothing done, with four jobs done, and with the whole side quest done
    const saves = [downThere([]), downThere(RATTLING.jobs.slice(0, 4)), downThere([...RATTLING.jobs, ...RATTLING.side])]

    // 2. Do one thing: look into everything there, and see who has something to ask
    const found = saves.map(save => ALL.filter(id => canFind(village, save, id)))
    const asking = saves.map(save => asksToday(village, save).map(({ id }) => id).filter(id => !RATTLING.jobs.includes(id) && ALL.includes(id)))

    // 3. Check: the first three, and then the last two. The rest you have to be asked, or you would never hear why
    expect(found).toEqual([RATTLING.jobs.slice(0, 3), RATTLING.jobs.slice(4), []])
    expect(asking).toEqual([[], ['ear-trumpet'], RATTLING.big])
  })

  it.each(villages)('$name is not open before its day, or before there is a railcar', ({ id, from }) => {
    // 1. Set up: the day before the first day and the day itself, with the ticket machine mended long ago, and never
    const mended = { fitted: fitted('ticket-machine-gear') }
    const saves = [saveWith({ day: from - 1, ...mended }), saveWith({ day: from, ...mended }), saveWith({ day: 60 })]

    // 2. Do one thing: ask if it is open
    const isOpen = saves.map(save => isVillageOpen(save, id))

    // 3. Check: only the second
    expect(isOpen).toEqual([false, true, false])
  })
})

describe('what a village gives you', () => {
  it('comes once, with the eleventh, whichever goes in last', () => {
    // 1. Set up: ten of the eleven in, less the pads, and less the lamp post collar
    const almost = ['viaduct-pads', 'lamp-post-collar'].map(last => ({ last, save: downThere(ALL.filter(id => id !== last)) }))

    // 2. Do one thing: fit the last one, and then the same one again, as you would if it cracked
    const after = almost.map(({ last, save }) => mend(save, last))
    const again = after.map((save, index) => mend(save, almost[index]!.last))

    // 3. Check: nothing before it, the stall and the horse with it, and no more of either after
    expect(almost.map(({ save }) => [save.rewards, save.designs])).toEqual([[[], []], [[], []]])
    expect(after.map(({ rewards, designs }) => [rewards, designs])).toEqual([[['lane-stall'], ['rocking-horse']], [['lane-stall'], ['rocking-horse']]])
    expect(again.map(({ rewards, designs }) => [rewards, designs])).toEqual(after.map(({ rewards, designs }) => [rewards, designs]))
  })

  it('waits for all eleven to be as they should be, and not only in', () => {
    // 1. Set up: ten in, and the teapot’s ring in your hand in PLA, which cannot stand the heat
    const id = 'teapot-lid-ring'
    const save = { ...downThere(ALL.filter(part => part !== id)), asked: [id], carrying: [{ part: id, plastic: 'PLA' as const }] }

    // 2. Do one thing: fit it, and when it has split, fit a good one
    const wrong = fit(village, save, id, 0)
    const right = mend(wrong, id)

    // 3. Check: nothing for the first, one short of eleven, and everything for the second
    expect([wrong, right].map(({ rewards, designs }) => [rewards, designs])).toEqual([[[], []], [['lane-stall'], ['rocking-horse']]])
    expect([wrong, right].map(after => tallyOf(village, after, 'much-rattling'))).toEqual([{ done: 10, of: 11 }, { done: 11, of: 11 }])
  })

  it('leaves the pegboard at sixty', () => {
    // 1. Set up: everything down the line in, and nothing at home but the two that got you there
    const save = downThere(ALL)

    // 2. Do one thing: count the hooks
    const count = countFitted(village, save)

    // 3. Check: two
    expect(count).toBe(2)
  })
})

describe('the stall in the lane', () => {
  const withBoth = (more: Partial<Save> = {}) => downThere(ALL, { rewards: ['lane-stall'], day: WEDNESDAY, minute: at(12), stock: { 'gate-handle': 3 }, ...more, fitted: fitted('gate-handle', 'stall-pegs', ...ALL) })

  it('is the day you are printing for next, unless the pier comes first', () => {
    // 1. Set up: every day of a week with both stalls, and a Wednesday and a Saturday once they have packed up
    const week = Array.from({ length: 7 }, (_, index) => withBoth({ day: WEDNESDAY - 2 + index }))
    const over = [withBoth({ minute: at(17) }), withBoth({ day: WEDNESDAY + 3, minute: at(18), lastStall: WEDNESDAY + 3 })]

    // 2. Do one thing: ask what day the next one is, with both of them, with the lane and no awning, and in your first week with neither
    const days = [...week, ...over].map(nextStallDay)
    const onlyOne = nextStallDay({ ...over[0]!, fitted: fitted(...ALL) })

    // 3. Check: whichever comes first, not one that is over. Without an awning it is Pat’s step on the Saturday, and nothing at all in the first week
    expect(days).toEqual(['Wednesday', 'Wednesday', 'Wednesday', 'Saturday', 'Saturday', 'Saturday', 'Wednesday', 'Saturday', 'Wednesday'])
    expect([onlyOne, nextStallDay({ ...downThere([]), day: 4, fitted: {} })]).toEqual(['Saturday', null])
  })

  it('has visitors at it, and Cyril and Bea, and nobody who lives at home', () => {
    // 1. Set up: a hundred different Wednesdays, and a hundred Saturdays on the pier, with a full box
    const stock = Object.fromEntries(village.parts.filter(({ pieces }) => !pieces).map(({ id }) => [id, 1]))
    const days = [WEDNESDAY, WEDNESDAY + 3].map(day => Array.from({ length: 100 }, (_, seed) => withBoth({ day, seed, stock })))

    // 2. Do one thing: see who stops at each
    const [lane, pier] = days.map(saves => new Set(saves.flatMap(save => whoStops(village, save, stallDay(village, save).talkers).map(({ name }) => name))))

    // 3. Check: the two of them, and nobody else with a name, and neither of them has ever been to the pier
    expect([...lane!].filter(name => !name.startsWith('A ')).toSorted()).toEqual(['Bea', 'Cyril'])
    expect([...pier!].filter(name => ['Bea', 'Cyril', 'Hilda'].includes(name))).toEqual([])
  })

  it('is on Wednesdays from eleven until five, once you have been given it', () => {
    // 1. Set up: a Wednesday without it, and with it from before eleven until five, and a Thursday
    const saves = [withBoth({ rewards: [] }), ...[10.9, 11, 16.9, 17].map(hour => withBoth({ minute: at(hour) })), withBoth({ day: WEDNESDAY + 1 })]

    // 2. Do one thing: ask where the stall is
    const places = saves.map(save => openPitch(save)?.area ?? null)

    // 3. Check: in the lane, on the day and at the time, and nowhere else
    expect(places).toEqual([null, null, 'much-rattling', 'much-rattling', null, null])
  })

  it('leaves Saturday on the pier as it was', () => {
    // 1. Set up: a Saturday evening, with both stalls to your name
    const saturday = withBoth({ day: WEDNESDAY + 3, minute: at(18) })

    // 2. Do one thing: ask where it is, and who minds it, there and in the lane
    const found = [saturday, withBoth()].map(save => [stallIsOn(save), pitchToday(save)!.area, whoMinds(save)])

    // 3. Check: Bex on the pier, and Hilda in the lane
    expect(found).toEqual([[true, 'pier', 'Bex'], [false, 'much-rattling', 'Hilda']])
  })

  it('sells out of the same box, by the same rules, and once a day', () => {
    // 1. Set up: three gate handles in the box on a Wednesday
    const save = withBoth()
    const day = stallDay(village, save)

    // 2. Do one thing: say the right thing to everybody, pack up, and try to open again
    const after = closeStall(village, save, day, day.talkers.map(({ kind }) => BEST_ANSWER[kind]))

    // 3. Check: paid for all three, an empty box, and nothing more today
    const paid = whatWent(village, day, day.talkers.map(({ kind }) => BEST_ANSWER[kind])).reduce((sum, sale) => sum + sale.paid, 0)
    expect(after.cash - save.cash).toBe(paid)
    expect(after.stock).toEqual({})
    expect(openPitch(after)).toBeNull()
  })
})

describe('somebody playing the whole game', () => {
  const walk = roughWalks(village)

  it.each([GOES_DOWN_THE_LINE, LOOKS_INTO_EVERYTHING])('finishes every village: $name', (kind) => {
    // 1. Set up: three different villages at home
    const seeds = [1, 2, 3]

    // 2. Do one thing: play each to the end
    const games = seeds.map(seed => gameOf(kind, seed))

    // 3. Check: everything down the line is mended in every one, with all it gives, and home is as well
    expect(games.map(({ finished }) => finished)).toEqual([true, true, true])
    const theirs = villages.map(({ gives }) => gives.reward)
    expect(games.map(({ save }) => save.rewards.filter(id => theirs.includes(id)))).toEqual(seeds.map(() => theirs))
    expect(games.flatMap(({ save }) => villages.flatMap(partsOf).filter(id => !save.fitted[id]))).toEqual([])
  })

  it('gets to the ending on the same day if they never once go down the line', () => {
    // 1. Set up: the game as it is, and the same one with nothing down the line at all
    const without = { ...village, extras: village.extras.filter(({ id }) => !villageOf(id)) }
    const [everything] = KINDS

    // 2. Do one thing: play three games of each, by somebody who stays at home
    const [withThem, withoutThem] = [village, without].map(which => [1, 2, 3].map(seed => playThrough(which, walk, everything!, seed)))

    // 3. Check: the light comes back on the same day, to the minute, and not a thing about the game is different, but that there is less in the book, so half of it comes sooner
    const asPlayed = ({ save }: Played): Save => ({ ...save, seen: save.seen.filter(id => !id.startsWith('shell-')) })
    expect(withThem!.map(({ finished }) => finished)).toEqual([true, true, true])
    expect(withThem!.map(asPlayed)).toEqual(withoutThem!.map(asPlayed))
  })
})

describe('the check', () => {
  it('says what a village is still missing, by name', () => {
    // 1. Set up: Much Rattling with a job nobody has written, one for a stranger, and one put in the wrong place
    const extras = village.extras.filter(({ id }) => id !== 'drum-foot').map((part) => {
      if (part.id === 'window-wedges')
        return { ...part, who: 'Pat' as const }
      return part.id === 'ear-trumpet' ? { ...part, area: 'street' as const } : part
    })

    // 2. Do one thing: check it, and the real one
    const [found, real] = [{ ...village, extras }, village].map(which => checkOtherVillage(which, RATTLING))

    // 3. Check: a line each, in plain words, and nothing at all wrong with the real one
    expect(found).toEqual([
      'Much Rattling: drum-foot is in villages.json and not in rules/parts/much-rattling.json',
      'Much Rattling: ear-trumpet is mended in Much Rattling, so its area should be “much-rattling”',
      'Much Rattling: window-wedges is for Pat, who does not live there',
    ])
    expect(real).toEqual([])
  })

  it('says so when there are too few jobs, or nobody has drawn a map', () => {
    // 1. Set up: a village with five jobs, and one with a fourth room
    const short = { ...RATTLING, jobs: RATTLING.jobs.slice(0, 5) }
    const roomy = { ...RATTLING, rooms: [...RATTLING.rooms, 'signal-box'] }

    // 2. Do one thing: check them
    const found = [short, roomy].map(one => checkOtherVillage(village, one))

    // 3. Check: how many there should be, and which room it is
    expect(found[0]![0]).toBe('Much Rattling: “jobs” in villages.json has 5 in it, and it should be 6')
    expect(found[1]).toEqual(['Much Rattling: there is no map of signal-box in places/villages'])
  })

  it('says so when part of the story could be missed', () => {
    // 1. Set up: an ear trumpet you could take on by looking at it, and a last scene that nothing tells you is waiting
    const extras = village.extras.map(part => part.id === 'ear-trumpet' ? { ...part, findAfter: [] } : part)
    const last = villageStories['much-rattling'].scenes.at(-1)!
    const { leads } = last

    // 2. Do one thing: check each of them
    const early = checkOtherVillage({ ...village, extras }, RATTLING)
    delete last.leads
    const quiet = checkOtherVillage(village, RATTLING)
    last.leads = leads

    // 3. Check: both are named, and what to do about them
    expect(early).toEqual(['Much Rattling: ear-trumpet has a “findAfter”, and the story turns on it: somebody has to ask, or you could mend it and never be told why'])
    expect(quiet).toEqual(['Much Rattling: you could go home without “much-rattling-mended”, and never know: it needs a “leads” to say that they are waiting'])
  })

  it('says so when somebody would stand in front of what they want mended', () => {
    // 1. Set up: Bea right in front of her drumsticks, where a tap on them is a word with her
    const { spots } = rooms['much-rattling']
    const kept = spots['by-drumstick-tips']!
    spots['by-drumstick-tips'] = { at: { x: 20, y: 7 }, facing: 'up' }

    // 2. Do one thing: check the village
    const found = checkOtherVillage(village, RATTLING)
    spots['by-drumstick-tips'] = kept

    // 3. Check: it names the spot. Where she really stands there is nothing to say
    expect(found).toEqual(['Much Rattling: whoever stands at “by-drumstick-tips” is in front of it, and you would only ever get to talk to them'])
  })
})
