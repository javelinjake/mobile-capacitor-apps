import type { Quest, Reward, Save, Village } from '../src'
import { describe, expect, it } from 'vitest'
import { answerQuest, answerTo, asksToday, decodeSave, find, findQuest, finishMaking, finishStep, fit, giftFor, giftName, isFreeToAsk, isOver, leaveQuest, monthOf, PRINTS_A_SPOOL, questsOffered, sleep, stepOf, stepsDone, takeQuest, underWay, village } from '../src'
import { quiet, readyFor } from './quest-player'
import { everywhere, fitted, plenty, saveWith } from './save-with'

/** Whose turn it is to ask, how a quest goes from one step to the next, and what you are given for it. */

const { list } = village.quests
const idsOf = (quests: readonly Quest[]) => quests.map(({ id }) => id)
const ids = idsOf(list)
/** In the small hours, so that the next thing is the morning. */
const nextMorning = (save: Save) => sleep(village, { ...save, minute: 23 * 60 })
/** The same, with only the light to go: once it is lit, somebody wants another of something most mornings. */
const stillDark = (day: number, changes: Partial<Save> = {}) => quiet(day, { fitted: fitted(...village.parts.map(({ id }) => id).filter(id => id !== 'lens-gear')), asked: ['lens-gear'], ...changes })

describe('who has a side quest to ask about', () => {
  it('is never more than two people, however many are due, and none once two are on the go', () => {
    // 1. Set up: a late day with nearly all of them due, and the same day with one and with two begun
    const none = quiet(50)
    const one = { ...none, quests: { hello: { step: 1, day: 40 } } }
    const two = { ...one, quests: { ...one.quests, 'owl-box': { step: 1, day: 41 } } }

    // 2. Do one thing: see who would like a word on each
    const offers = [none, one, two].map(save => questsOffered(village, save).length)

    // 3. Check: two between them, whether they are waiting to ask or waiting for you
    expect(offers).toEqual([2, 1, 0])
  })

  it('is nobody else on a day you have already said yes to one', () => {
    // 1. Set up: two people after a word
    const save = quiet(50)
    const [first] = questsOffered(village, save)

    // 2. Do one thing: say yes to the first, and see who is still asking that day and the next
    const taken = takeQuest(village, save, first!.id)
    const later = nextMorning(taken)

    // 3. Check: nobody until the morning, and then one, because one is on the go
    expect(questsOffered(village, taken)).toEqual([])
    expect(questsOffered(village, later)).toHaveLength(1)
  })

  it('is never somebody with a repair to ask for, or one of theirs in your notebook', () => {
    // 1. Set up: day 3, when Sunita’s table comes up, with her coffee machine broken: before she asks, after, and mended
    const mended = village.parts.filter(({ who }) => who === 'Sunita').map(({ id }) => id)
    const due = quiet(3)
    const without = Object.fromEntries(Object.entries(due.fitted).filter(([id]) => !mended.includes(id)))
    const asking = { ...due, fitted: without }
    const [hers] = asksToday(village, asking).filter(({ who }) => who === 'Sunita')
    const waiting = { ...asking, asked: [hers!.id] }

    // 2. Do one thing: see whether she brings up the table
    const offers = [asking, waiting, due].map(save => idsOf(questsOffered(village, save)).includes('wobbly-table'))

    // 3. Check: only when she has nothing else on her mind
    expect(offers).toEqual([false, false, true])
  })

  it('is about one thing at a time from any one person, but what you are making for them does not count as a repair', () => {
    // 1. Set up: a village where only Dev has side quests, two of them, on a day when both are due
    const devs: Village = { ...village, quests: { ...village.quests, list: list.filter(({ who }) => who === 'Dev') } }
    const save = quiet(50)
    const making = { ...save, quests: { 'missing-knight': { step: 3, day: 40, answer: 'cat' } }, asked: ['chess-knight'] }

    // 2. Do one thing: see what Dev asks about with neither begun, and with the knight in your notebook
    const offers = [save, making].map(now => idsOf(questsOffered(devs, now)))

    // 3. Check: the knight and nothing else, and then the bus stop, because the knight is not a repair
    expect(offers).toEqual([['missing-knight'], ['dark-stop']])
  })

  it('never sends you anywhere you cannot get to, or asks for something you have already made', () => {
    // 1. Set up: Pat’s shelf, up a lane that is open; then with the harbour shut, for Kit; then with the brackets made, or on your list
    const isOffered = (id: string, changes: Partial<Save> = {}) => idsOf(questsOffered(village, readyFor(id, changes))).includes(id)
    const made = { fitted: { ...quiet(20).fitted, 'shelf-brackets': { day: 2, plastic: 'ASA' as const, pieces: 1 } } }

    // 2. Do one thing: see whether each is offered
    const offers = [isOffered('the-gull'), isOffered('the-gull', { open: everywhere.filter(area => area !== 'harbour') }), isOffered('swap-shelf'), isOffered('swap-shelf', made), isOffered('swap-shelf', { asked: ['shelf-brackets'] })]

    // 3. Check: only when there is a way there and something to do
    expect(offers).toEqual([true, false, true, false, false])
  })

  it('waits for its day, for its month, and for whatever it follows from', () => {
    // 1. Set up: each quest the day before it can come up, with nothing else wrong, and on the day
    const isOffered = (id: string, changes: Partial<Save> = {}) => {
      const only: Village = { ...village, quests: { ...village.quests, list: [findQuest(village, id)!] } }
      return questsOffered(only, readyFor(id, changes)).length === 1
    }

    // 2. Do one thing: ask about them all, then the snow in the summer, and three that follow from the story without it
    const early = ids.filter(id => isOffered(id, { day: findQuest(village, id)!.from - 1 }))
    const due = ids.filter(id => isOffered(id))
    const inTheSnow = ['the-sledge', 'icy-steps'].map(id => [63, 64, 84 + 60].map(day => isOffered(id, { day })))
    const tooSoon = [isOffered('postcards', { seen: [] }), isOffered('last-ticket', { fitted: stillDark(78).fitted }), isOffered('fairs-fair', { seen: [] })]

    // 3. Check: none is early and all are due; January is when it snows, this year or next; and Ida, the light and Fitz’s cup come first
    expect(early).toEqual([])
    expect(due).toEqual(ids)
    expect(inTheSnow).toEqual([[true, false, true], [true, false, true]])
    expect(tooSoon).toEqual([false, false, false])
    expect(monthOf(findQuest(village, 'five-minutes')!.from)).toBe('March')
  })

  it('puts the ones with only a month to be done in first', () => {
    // 1. Set up: January, with a dozen others due that could be done any day
    const save = quiet(59, { seen: ['meeting-ida'] })

    // 2. Do one thing: see who asks
    const offered = idsOf(questsOffered(village, save))

    // 3. Check: the two about the ice, because the others will keep
    expect(offered.sort()).toEqual(['icy-steps', 'the-sledge'])
  })

  it('leaves the night of the light alone', () => {
    // 1. Set up: the lens gear has gone in today, and yesterday
    const lit = (day: number) => quiet(50, { fitted: { ...quiet(50).fitted, 'lens-gear': { day, plastic: 'Nylon', pieces: 8 } } })

    // 2. Do one thing: see who asks for something on each day
    const offers = [lit(50), lit(49)].map(save => questsOffered(village, save).length)

    // 3. Check: nobody that night
    expect(offers).toEqual([0, 2])
  })
})

describe('"Not now"', () => {
  it('is always fine: they ask again in three mornings, and somebody else can in the meantime', () => {
    // 1. Set up: Sunita, asking about her table on the first day she can, and Dev due two days later
    const save = stillDark(3)

    // 2. Do one thing: say not now, and sleep on it for three nights
    const mornings = [leaveQuest(village, save, 'wobbly-table')]
    for (let night = 0; night < 3; night++)
      mornings.push(nextMorning(mornings.at(-1)!))
    const offered = mornings.map(morning => idsOf(questsOffered(village, morning)))

    // 3. Check: nothing is begun, Dev has his turn, and then she asks again
    expect(mornings.map(morning => stepsDone(morning, 'wobbly-table'))).toEqual([0, 0, 0, 0])
    expect(offered).toEqual([[], [], ['missing-knight'], ['wobbly-table', 'missing-knight']])
  })

  it('costs nothing', () => {
    // 1. Set up: a save with one on offer
    const save = quiet(3)

    // 2. Do one thing: say not now
    const after = leaveQuest(village, save, 'wobbly-table')

    // 3. Check: the only thing in the save that has changed is the day you said it, and that it was the first time
    expect(after).toEqual({ ...save, quests: { 'wobbly-table': { step: 0, day: 3, nos: 1 } } })
  })
})

describe('a quest', () => {
  /** One nobody has written, with all six kinds of step in it. */
  const madeUp: Quest = {
    id: 'made-up',
    who: 'Kit',
    from: 1,
    steps: [{ kind: 'hear' }, { kind: 'look', at: 'kite' }, { kind: 'find', at: 'string' }, { kind: 'choose' }, { kind: 'make', part: 'kite-reel' }, { kind: 'give', who: 'Pat' }],
    answers: ['up', 'down'],
    things: [],
    stands: {},
    gives: { stamps: 2 },
  }
  const reel = { ...find(village, 'table-foot'), id: 'kite-reel', who: 'Kit' as const, pays: 9 }
  const withIt: Village = { ...village, extras: [reel], quests: { ...village.quests, list: [madeUp] } }
  const start = quiet(3, { cash: 0 })

  it('nobody has written code for goes from start to finish on its data alone', () => {
    // 1. Set up: a quest made up for this test, and Kit asking about it
    const kinds: (string | undefined)[] = []
    let save = takeQuest(withIt, start, 'made-up')
    const goOn = (change: (now: Save) => Save) => {
      kinds.push(stepOf(save, madeUp)?.kind)
      save = change(save)
    }

    // 2. Do one thing: do each step as it comes
    goOn(now => finishStep(withIt, now, 'made-up'))
    goOn(now => finishStep(withIt, now, 'made-up'))
    goOn(now => answerQuest(withIt, now, 'made-up', 'down'))
    goOn(now => finishMaking(withIt, fit(withIt, { ...now, carrying: [{ part: 'kite-reel', plastic: 'TPU' }] }, 'kite-reel', 0), 'kite-reel'))
    goOn(now => finishStep(withIt, now, 'made-up'))

    // 3. Check: all six kinds, the money for the part, the stamps for the quest, and what was chosen, kept
    expect(kinds).toEqual(['look', 'find', 'choose', 'make', 'give'])
    expect([save.cash, save.stamps, isOver(save, madeUp), answerTo(save, 'made-up')]).toEqual([9, start.stamps + 2, true, 'down'])
  })

  it('never skips a step, takes an answer that is not one of the two, or changes its mind', () => {
    // 1. Set up: just begun, at the choice, and after it
    const begun = takeQuest(withIt, start, 'made-up')
    const choosing = finishStep(withIt, finishStep(withIt, begun, 'made-up'), 'made-up')
    const chosen = answerQuest(withIt, choosing, 'made-up', 'up')

    // 2. Do one thing: try each thing that cannot happen
    const tries = [
      [begun, answerQuest(withIt, begun, 'made-up', 'up')],
      [begun, takeQuest(withIt, begun, 'made-up')],
      [choosing, finishStep(withIt, choosing, 'made-up')],
      [choosing, answerQuest(withIt, choosing, 'made-up', 'sideways')],
      [chosen, answerQuest(withIt, chosen, 'made-up', 'down')],
      [chosen, finishMaking(withIt, chosen, 'table-foot')],
    ]

    // 3. Check: each gives back the very same save
    expect(tries.map(([before, after]) => before === after)).toEqual(tries.map(() => true))
  })

  it('puts what it wants made in the notebook, like any repair, without holding up any repair', () => {
    // 1. Set up: Kit has a mop clip due, and you are part way through something else for Kit
    const mop = village.parts.find(({ who }) => who === 'Kit')!
    const save = quiet(30, { fitted: Object.fromEntries(Object.entries(quiet(30).fitted).filter(([id]) => id !== mop.id)), lastFitted: { Kit: 20 }, quests: { 'the-gull': { step: 2, day: 29 } } })

    // 2. Do one thing: choose, make the bird and put it up
    const chosen = answerQuest(village, save, 'the-gull', 'gull')
    const after = finishMaking(village, fit(village, { ...chosen, carrying: [{ part: 'decoy-bird', plastic: 'ASA' }] }, 'decoy-bird', 0), 'decoy-bird')

    // 3. Check: the bird was a job, Kit could still ask about the mop, and still can the same day
    expect(chosen.asked).toEqual(['decoy-bird'])
    expect(isFreeToAsk(village, chosen, mop)).toBe(true)
    expect([after.asked, after.lastFitted, isFreeToAsk(village, after, mop)]).toEqual([[], { Kit: 20 }, true])
  })

  it('does not keep a repair that cracked waiting, however long you leave it', () => {
    // 1. Set up: Dev’s knight in your notebook, and one of the repairs you did for Dev about to give way
    const [repair] = village.parts.filter(({ who }) => who === 'Dev')
    const save = stillDark(50, { quests: { 'missing-knight': { step: 3, day: 9, answer: 'cat' } }, asked: ['lens-gear', 'chess-knight'], cracks: [{ part: repair!.id, day: 51 }] })

    // 2. Do one thing: sleep on it
    const morning = nextMorning(save)

    // 3. Check: Dev has asked for another that very morning, and the knight is still there for when you like
    expect(morning.asked).toEqual(['lens-gear', 'chess-knight', repair!.id])
    expect(morning.cracks).toEqual([])
  })

  it('comes after the ones you said yes to before it', () => {
    // 1. Set up: two on the go, the later one first in the save and in the village
    const save = quiet(50, { quests: { 'wobbly-table': { step: 1, day: 48 }, 'hello': { step: 1, day: 30 } } })

    // 2. Do one thing: ask for the ones under way
    const begun = idsOf(underWay(village, save))

    // 3. Check: Arthur has been waiting longest
    expect(begun).toEqual(['hello', 'wobbly-table'])
  })

  it('cracks in the wrong plastic like anything else, and mending that is only a repair', () => {
    // 1. Set up: Sunita’s table done, with a foot in PLA that has given way
    const over = { 'wobbly-table': { step: 4, day: 3, answer: 'tall' } }
    const save = stillDark(20, { quests: over, fitted: { ...stillDark(20).fitted, 'table-foot': { day: 4, plastic: 'PLA', pieces: 1 } }, cracks: [{ part: 'table-foot', day: 21 }], cash: 50 })
    const morning = nextMorning(save)

    // 2. Do one thing: put a good one on
    const after = finishMaking(village, fit(village, { ...morning, carrying: [{ part: 'table-foot', plastic: 'TPU' }] }, 'table-foot', 0), 'table-foot')

    // 3. Check: she asked again, and there is no second lot of money or presents, and she has the feet you chose
    expect(morning.asked).toEqual(['lens-gear', 'table-foot'])
    expect([after.cash, after.spools, after.quests]).toEqual([morning.cash, morning.spools, over])
  })
})

describe('what you are given', () => {
  /** What each is worth in the shops: a finish is £24, a design about the same, and a stamp is a fifth of a spool. */
  function worth(quest: Quest): number {
    const { gives } = quest
    const pays = quest.steps.reduce((sum, step) => step.kind === 'make' ? sum + find(village, step.part).pays : sum, 0)
    if ('spool' in gives)
      return pays + village.plastics.find(({ id }) => id === gives.spool)!.costs
    return pays + ('stamps' in gives ? gives.stamps * 4 : 24)
  }

  it('is a finish, a design, a spool or some stamps, and is there when you look', () => {
    // 1. Set up: one quest that gives each, with only its last step to go
    const last = ['missing-knight', 'icy-steps', 'the-gull', 'hello'].map(id => findQuest(village, id)!)
    const start = { cash: 0, spools: plenty, designs: [], stamps: 1 }

    // 2. Do one thing: finish each
    const [wood, clip, spool, stamps] = last.map((quest) => {
      const save = quiet(80, { ...start, quests: { [quest.id]: { step: quest.steps.length - 1, day: 79, answer: quest.answers![0] } } })
      return finishStep(village, save, quest.id)
    }) as [Save, Save, Save, Save]

    // 3. Check: six prints of wood, a design, a whole spool, and three stamps
    expect(wood.finishes.wood).toBe(village.rules.finishes.printsInASpool)
    expect(clip.designs).toEqual(['giant-paper-clip'])
    expect(spool.spools.ASA).toBe(plenty.ASA + PRINTS_A_SPOOL)
    expect(stamps.stamps).toBe(4)
  })

  it('is written the way the parcel and the rack write it: a finish in small letters, and a plastic in capitals', () => {
    // 1. Set up: one of each finish, and one of each plastic
    const finishes = village.finishes.map(({ id }) => ({ finish: id }))
    const plastics = village.plastics.map(({ id }) => ({ spool: id }))

    // 2. Do one thing: read them out
    const [made, plain] = [finishes, plastics].map(gifts => (gifts as Reward[]).map(giftName))

    // 3. Check: "a spool of silk", and "a spool of PLA"
    expect(made).toEqual(['a spool of silk', 'a spool of wood', 'a spool of glow', 'a spool of beach'])
    expect(plain).toEqual(['a spool of PLA', 'a spool of PETG', 'a spool of TPU', 'a spool of ASA', 'a spool of Nylon'])
  })

  it('is a spool of silk if it would have been a design you have already', () => {
    // 1. Set up: Fitz’s callipers, with only fitting them to go, and the cup already in your book
    const quest = findQuest(village, 'fairs-fair')!
    const save = quiet(80, { designs: ['second-place-cup'], quests: { 'fairs-fair': { step: 3, day: 79, answer: 'inch' } } })

    // 2. Do one thing: finish it
    const after = finishStep(village, save, 'fairs-fair')

    // 3. Check: one of each, and never two of the same drawing
    expect(giftFor(village, save, quest)).toEqual({ finish: 'silk' })
    expect([after.designs, after.finishes.silk]).toEqual([['second-place-cup'], save.finishes.silk + 6])
  })

  it('is fair: they climb steadily from the first to the last, and none is much better than its neighbours', () => {
    // 1. Set up: all 20, in the order they come up
    const inOrder = [...list].sort((one, other) => one.from - other.from)

    // 2. Do one thing: add up the money and the present for each
    const worths = inOrder.map(worth)
    const steps = worths.slice(1).map((now, index) => now - worths[index]!)

    // 3. Check: from about £25 to about £55, and never more than £10 up or down from one to the next
    expect(worths[0]).toBeLessThan(30)
    expect(Math.max(...worths)).toBeLessThan(60)
    expect(steps.filter(step => Math.abs(step) > 10)).toEqual([])
    expect(new Set(list.flatMap(({ gives }) => Object.keys(gives)))).toEqual(new Set(['finish', 'design', 'spool', 'stamps']))
  })
})

describe('a kept save', () => {
  it('has your side quests in it, and what you chose, when you open it again', () => {
    // 1. Set up: one done, one half way, and one you said not now to
    const quests = { 'wobbly-table': { step: 4, day: 3, answer: 'tall' }, 'missing-knight': { step: 1, day: 5 }, 'swap-shelf': { step: 0, day: 11 } }
    const save = quiet(12, { quests })

    // 2. Do one thing: close the game, and open it
    const opened = decodeSave(village, JSON.parse(JSON.stringify(save)))

    // 3. Check: all three, just as they were
    expect(opened.ok && opened.value.quests).toEqual(quests)
  })

  it('lets go of a quest that could not go on, and whoever it was asks again', () => {
    // 1. Set up: one this game has not got, one past its choice with no answer, and one waiting for a part nobody asked for
    const quests = { 'nobodys': { step: 2, day: 3 }, 'missing-knight': { step: 3, day: 5 }, 'wobbly-table': { step: 3, day: 5, answer: 'tall' }, 'hello': { step: 2, day: 24 } }
    const save = quiet(30, { quests })

    // 2. Do one thing: open it
    const opened = decodeSave(village, JSON.parse(JSON.stringify(save)))

    // 3. Check: only the good one is left, and Dev can ask you again
    expect(opened.ok && opened.value.quests).toEqual({ hello: { step: 2, day: 24 } })
    expect(opened.ok && underWay(village, opened.value).map(({ id }) => id)).toEqual(['hello'])
  })
})

describe('a save that has got in a muddle', () => {
  it('has the part taken off your list as well, or nobody could ever ask you again', () => {
    // 1. Set up: Pat’s shelf, past the choice with no answer to it, with the brackets on your list and measured, and then fitted
    const muddle = { quests: { 'swap-shelf': { step: 3, day: 12 } } }
    const listed = readyFor('swap-shelf', { ...muddle, asked: ['shelf-brackets'], measured: ['shelf-brackets'] })
    const made = readyFor('swap-shelf', { ...muddle, fitted: { ...listed.fitted, 'shelf-brackets': { day: 12, plastic: 'ASA', pieces: 1 } } })

    // 2. Do one thing: open each
    const opened = [listed, made].map(save => decodeSave(village, JSON.stringify(save)))

    // 3. Check: the quest and its part have both gone, nothing else has, and Pat is asking
    expect(opened.map(save => save.ok && [save.value.asked, save.value.measured, idsOf(questsOffered(village, save.value))])).toEqual([[[], [], ['swap-shelf']], [[], [], ['swap-shelf']]])
    expect(opened.map(save => save.ok && save.value.fitted)).toEqual([listed.fitted, listed.fitted])
  })

  it('is over if it says you did more than there is to do', () => {
    // 1. Set up: the table, from a version of the game where there was more to it
    const save = quiet(30, { quests: { 'wobbly-table': { step: 9, day: 3, answer: 'tall' } } })

    // 2. Do one thing: open it
    const opened = decodeSave(village, JSON.stringify(save))

    // 3. Check: it is done, with the feet you chose
    expect(opened.ok && opened.value.quests).toEqual({ 'wobbly-table': { step: 4, day: 3, answer: 'tall' } })
  })
})

describe('somebody who skips every one', () => {
  it('is asked for the same repairs on the same days as in a village that has none', () => {
    // 1. Set up: day 25 in a village with side quests on offer, and one with none written
    const none: Village = { ...village, quests: { ...village.quests, list: [] } }
    const save = saveWith({ day: 25, open: everywhere, hasTicket: true, fitted: fitted(...village.parts.slice(0, 20).map(({ id }) => id)) })
    const skipped = questsOffered(village, save).reduce((now, { id }) => leaveQuest(village, now, id), save)

    // 2. Do one thing: see who asks for what in each
    const asks = [asksToday(village, skipped), asksToday(none, save)].map(parts => parts.map(({ id }) => id))

    // 3. Check: the very same list
    expect(questsOffered(village, save).length).toBeGreaterThan(0)
    expect(asks[0]).toEqual(asks[1])
  })
})
