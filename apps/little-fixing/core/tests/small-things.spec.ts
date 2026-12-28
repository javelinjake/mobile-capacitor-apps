import type { Save, SmallThing } from '../src'
import type { Kind } from '../src/simulate/kinds'
import { describe, expect, it } from 'vitest'
import { bigDayOn, book, createDice, decodeSave, EVENING_FROM, eveningOver, find, guide, isFree, labelFor, lineCovered, monthOf, oneLine, press, rooms, sleep, sleepsInUntil, smallThing, smallThings, smallThingsDone, smallThingToday, smallWords, talkLabel, talkTo, targetOn, thinkingOf, village, walkTo, whatsOn } from '../src'
import { checkSmallThings } from '../src/check/small-things'
import { putOff } from '../src/rules/big-days'
import { finishSmallThing, noSmallThings, SMALL_THINGS_IN_THE_BOOK, whatRattles } from '../src/rules/small-things'
import { roughWalks } from '../src/simulate'
import { smallErrands } from '../src/simulate/small-things'
import { allOfIt, fitted, LONGEST_AT_THE_BOTTOM } from './save-with'

const LATE = 22 * 60
const nextMorning = (save: Save): Save => sleep(village, { ...save, minute: LATE })
/** A quiet morning in this month, a year on from the light, with everything mended. */
const quiet = (day: number, changes: Partial<Save> = {}) => allOfIt({ day, minute: 600, small: noSmallThings(), ...changes })
/** The same with this to see to. */
const withOne = (id: string, changes: Partial<Save> = {}, small: Partial<Save['small']> = {}) => quiet(141, { small: { ...noSmallThings(), id, day: 141, came: { [id]: 141 }, ...small }, ...changes })
const idOf = (save: Save) => smallThingToday(save)?.id ?? null
const ordinary = (day: number) => ['January', 'February', 'March'].includes(monthOf(day)) && bigDayOn(day) === null
const all = <Wanted extends SmallThing['kind']>(kind: Wanted) => smallThings.filter((thing): thing is Extract<SmallThing, { kind: Wanted }> => thing.kind === kind)
const thingIn = (room: keyof typeof rooms, id: string) => rooms[room].things.find(thing => thing.id === id)!

describe('something small to see to, from January to March', () => {
  it('is there every ordinary day after the light, and on no other day', () => {
    // 1. Set up: the last night of December, after the light, and the same night with no light yet
    const [after, before] = [quiet(56), quiet(56, { seen: [], fitted: fitted('gate-handle') })]

    // 2. Do one thing: sleep all the way into April, twice over
    const nights = (save: Save) => Array.from({ length: 29 }).reduce<Save[]>(days => [...days, nextMorning(days.at(-1)!)], [save]).slice(1)
    const [since, never] = [nights(after), nights(before)]

    // 3. Check: one on each day that is not a big one, none in April, and none at all before the light
    expect(since.filter(save => idOf(save) !== null).map(({ day }) => day)).toEqual(since.map(({ day }) => day).filter(ordinary))
    expect(never.map(idOf)).toEqual(never.map(() => null))
  })

  it('leaves the evening alone that a big day was put off to, and is there on the one it was put off from', () => {
    // 1. Set up: the first big day of the new year, which the light has put off to the day after
    const day = [57, 58, 59, 60, 61, 62, 63].find(one => bigDayOn(one) !== null)!
    const before = quiet(day - 1)
    const putOffIt = { ...before, seen: [...before.seen, putOff(day)] }

    // 2. Do one thing: sleep until that day, and until the one after
    const first = nextMorning(putOffIt)
    const second = nextMorning(first)

    // 3. Check: the small thing goes by where the big day is, and not by the calendar
    expect([first, second].map(save => idOf(save) !== null)).toEqual([true, false])
    expect(idOf(nextMorning(before))).toBeNull()
  })

  it('is never the same kind of thing two days running, nor the same thing twice in two years', () => {
    // 1. Set up: twenty villages, on the last night of December
    const villages = Array.from({ length: 20 }, (_, seed) => quiet(56, { seed }))
    const mornings = [...Array.from({ length: 21 }, (_, index) => 57 + index), ...Array.from({ length: 21 }, (_, index) => 141 + index)].filter(ordinary)

    // 2. Do one thing: wake up on every ordinary day of two years in each
    const years = villages.map((start) => {
      let save = start
      return mornings.map((day) => {
        save = nextMorning({ ...save, day: day - 1 })
        return smallThingToday(save)!
      })
    })

    // 3. Check: a different kind from the day before every time, and nothing that has been before
    for (const things of years) {
      const kinds = things.map(({ kind }) => kind)
      expect(kinds.filter((kind, index) => index > 0 && mornings[index]! - mornings[index - 1]! === 1 && kind === kinds[index - 1])).toEqual([])
      expect(new Set(things.map(({ id }) => id)).size).toBe(things.length)
    }
  })

  it('is gone the next morning if you leave it, and nobody says a word', () => {
    // 1. Set up: a day with the high street to grit
    const save = withOne('line-street')

    // 2. Do one thing: go to bed without
    const after = nextMorning(save)

    // 3. Check: something else, and nothing lost by it
    expect(idOf(after)).not.toBe('line-street')
    expect([after.cash >= save.cash, smallThingsDone(after)]).toEqual([true, 0])
  })

  it('stops a lie-in, and the bed still offers one', () => {
    // 1. Set up: a Monday in January with nothing on, and what was there to do seen to
    const save = finishSmallThing(withOne('line-street', { minute: 600 }))

    // 2. Do one thing: ask the bed how long you could sleep in
    const until = sleepsInUntil(village, save)

    // 3. Check: until tomorrow, because there is something then as well
    expect(until).toBe(save.day + 1)
  })

  it('is not mentioned after three in a row are let go by, until Monday or until you do one', () => {
    // 1. Set up: a Thursday with the high street to grit, when the last two, the last three, and the last three but one were let go by
    const came = { 'line-pier': 141, 'rattle-post': 142, 'evening-len': 143 }
    const thursday = (small: Partial<Save['small']>, day = 144) => withOne('line-street', { day }, { day, came: { ...came, 'line-street': day }, ...small })
    const [two, three] = [thursday({ came: { 'line-pier': 142, 'rattle-post': 143, 'line-street': 144 } }), thursday({})]
    const didOne = thursday({ done: { 'rattle-post': 142 } })

    // 2. Do one thing: read the line at the bottom on each, and the Monday after
    const isMentioned = [two, three, didOne, thursday({}, 148)].map(save => guide(village, save, 'bedroom').words === smallWords.hintFor('line-street'))

    // 3. Check: only the third Thursday running goes without, and the street can still be gritted then
    expect(isMentioned).toEqual([true, false, true, true])
    expect(press(village, three, { thing: thingIn('street', 'line-street') }, 0).then).toEqual({ kind: 'one-line', thing: 'line-street' })
  })

  it('is on the calendar, today and once it is done', () => {
    // 1. Set up: a day with something small on it, and that day done
    const save = withOne('line-street')
    const done = finishSmallThing(save)

    // 2. Do one thing: look at today, and look back at it tomorrow
    const [now, then] = [whatsOn(village, save, 141), whatsOn(village, { ...done, day: 142 }, 141)].map(on => on.filter(({ kind }) => kind === 'small'))

    // 3. Check: to be done, and then done
    expect([now, then]).toEqual([[{ kind: 'small', id: 'line-street', isDone: false }], [{ kind: 'small', id: 'line-street', isDone: true }]])
  })

  it('fills a line in the book, which is full after twelve', () => {
    // 1. Set up: twelve different ones done, and one of them done again
    const done = Object.fromEntries(smallThings.slice(0, SMALL_THINGS_IN_THE_BOOK + 3).map(({ id }, index) => [id, 57 + index]))

    // 2. Do one thing: read the line with one done, and with all of those
    const lines = [{ 'line-pier': 60 }, done].map(some => book(village, quiet(141, { small: { ...noSmallThings(), done: some } })).lines.find(({ id }) => id === 'small-things'))

    // 3. Check: one, and then twelve and no more
    expect(lines.map(line => [line!.done, line!.of])).toEqual([[1, 12], [12, 12]])
  })

  it('opens a village from before there were any, and lets go of one it has never heard of', () => {
    // 1. Set up: an old village in January, and one with something from some other version
    const { small: _none, ...old } = quiet(141)
    const newer = withOne('ice-cream')

    // 2. Do one thing: open both, and go to bed in the first
    const opened = [old, newer].map(save => decodeSave(village, save)).map(read => read.ok ? read.value : null)

    // 3. Check: nothing today in either, and something tomorrow
    expect(opened.map(save => idOf(save!))).toEqual([null, null])
    expect(idOf(nextMorning(opened[0]!))).not.toBeNull()
  })

  it('has words for each, short enough for the line at the bottom, and is of things there are', () => {
    // 1. Set up: every one there is, one that nobody has written, and one about a gate that is open
    const unwritten = [...smallThings, { ...smallThings[0]!, id: 'blown-moon' }, { ...smallThing('warm-tap')!, part: 'gate-handle' } as SmallThing]

    // 2. Do one thing: check them
    const [asItIs, withThat] = [checkSmallThings(), checkSmallThings(unwritten)]

    // 3. Check: nothing wrong, both of those are found, and every line fits
    expect(asItIs).toEqual([])
    expect(withThat).toEqual(['Nobody has written “blown-moon”', '“blown-moon” has a different number of places and lines', '“warm-tap” is about “gate-handle”, and you walk over that once it is mended'])
    expect(smallThings.map(({ id }) => smallWords.hintFor(id)).filter(words => words.length > LONGEST_AT_THE_BOTTOM)).toEqual([])
    expect(Object.values(smallWords.warm).map(({ take }) => take).filter(words => words.length > LONGEST_AT_THE_BOTTOM)).toEqual([])
  })
})

describe('things that have blown about', () => {
  it.each(all('blown').map(thing => [thing.id, thing] as const))('%s are on open ground, and each can be walked to', (_, { id, room, spots }) => {
    // 1. Set up: the place on that day, from the way in
    const save = withOne(id)
    const from = Object.values(rooms[room].entrances)[0]!.at

    // 2. Do one thing: walk to each of them
    const ends = spots.map(([x, y]) => walkTo(rooms[room], save, from, { x, y }, []).path.at(-1)!)

    // 3. Check: you get right up to it, and there was room to stand there the day before
    expect(ends.map((end, index) => Math.abs(end.x - spots[index]![0]) + Math.abs(end.y - spots[index]![1]))).toEqual([1, 1, 1, 1])
    expect(spots.every(([x, y]) => isFree(rooms[room], quiet(141), { x, y }, []))).toBe(true)
  })

  it('are picked up one at a time, in any order, and the last is the end of it', () => {
    // 1. Set up: four dragon eggs on the high street
    let save = withOne('blown-street')
    const said: string[] = []

    // 2. Do one thing: pick them up, starting with the third
    for (const spot of [3, 1, 4, 2]) {
      const thing = thingIn('street', `blown-street-${spot}`)
      expect(labelFor(village, save, { thing })).toBe(smallWords.PICK_IT_UP)
      const after = press(village, save, { thing }, 0)
      said.push(after.says[0]!.words)
      save = after.save
    }

    // 3. Check: the four lines came in order, none of them is there any more, and it counts
    expect(said).toEqual(smallWords.blown['blown-street']!.found)
    expect(rooms.street.things.filter(({ id, when }) => id.startsWith('blown-street') && when!(save))).toEqual([])
    expect([idOf(save), smallThingsDone(save)]).toEqual([null, 1])
  })
})

describe('something frozen', () => {
  it.each([['at once', 0, 'hot'], ['after a good long walk', 120, 'cool']] as const)('is thawed out %s, whatever it was like by then', (_, walked, how) => {
    // 1. Set up: Bex, with a flask for the water butt
    const save = withOne('warm-tap')
    const [thing, words] = [thingIn('allotments', 'water-butt-tap'), smallWords.warm['warm-tap']!]
    expect(labelFor(village, save, { thing })).not.toBe(smallWords.POUR_IT)
    const given = talkTo(village, save, 'Bex')

    // 2. Do one thing: walk there, and pour it on
    const there = { ...given.save, minute: save.minute + walked }
    const after = press(village, there, { thing }, 0)

    // 3. Check: Bex gave it to you, the line at the bottom said where, and it is done either way
    expect(given.says).toEqual([{ who: 'Bex', words: words.gives }])
    expect(guide(village, given.save).to).toEqual({ room: 'allotments', thing: 'water-butt-tap' })
    expect(labelFor(village, there, { thing })).toBe(smallWords.POUR_IT)
    expect(after.says[0]!.words).toBe(words[how])
    expect(smallThingsDone(after.save)).toBe(1)
  })

  it('is only ever something you have mended', () => {
    // 1. Set up: somebody past the light with none of those things mended
    const parts = new Set(all('warm').map(({ part }) => part))
    const some = allOfIt().fitted
    const start = quiet(56, { fitted: Object.fromEntries(Object.entries(some).filter(([id]) => !parts.has(id))) })

    // 2. Do one thing: wake up on every day of January and February
    const mornings = Array.from({ length: 14 }).reduce<Save[]>(days => [...days, nextMorning(days.at(-1)!)], [start])

    // 3. Check: nobody has the kettle on
    expect(mornings.map(save => smallThingToday(save)?.kind)).not.toContain('warm')
  })
})

describe('one line', () => {
  it('can always be done, in every patch there is, on a hundred days', () => {
    // 1. Set up: the eight patches, and a hundred days of each
    const patches = all('line').flatMap(({ id, size, cells }) => Array.from({ length: 100 }, (_, day) => ({ cells, patch: oneLine.makePatch(createDice({ seed: 7, day }, id), size, cells) })))

    // 2. Do one thing: draw each the way it was made
    const drawn = patches.map(({ patch }) => patch.way.slice(1).reduce<ReturnType<typeof oneLine.drawTo>>((line, square) => oneLine.drawTo(patch, line, square), [patch.way[0]!]))

    // 3. Check: all covered, and each as big as it was meant to be
    expect(drawn.every((line, index) => oneLine.isCovered(patches[index]!.patch, line))).toBe(true)
    expect(patches.every(({ patch, cells }) => patch.way.length === cells)).toBe(true)
  })

  it('is never only a corridor', () => {
    // 1. Set up: the eight patches, on a hundred days
    const patches = all('line').flatMap(({ id, size, cells }) => Array.from({ length: 100 }, (_, day) => oneLine.makePatch(createDice({ seed: 11, day }, id), size, cells)))

    // 2. Do one thing: count the squares in each with more than one way out besides the way in
    const choices = patches.map(({ way }) => way.filter(square => way.filter(other => oneLine.areSideBySide(square, other)).length > 2).length)

    // 3. Check: there is something to work out every time
    expect(Math.min(...choices)).toBeGreaterThanOrEqual(6)
  })

  it('never jumps or goes over itself, and goes back when you press where you have been', () => {
    // 1. Set up: a two by two patch, with one square drawn
    const [one, two, three, four] = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }] as const
    const patch = { size: 2, way: [one, two, three, four] }
    const line = [one, two, three]

    // 2. Do one thing: press a corner across from it, one off the edge, one already done, and the next
    const [across, off, back, on] = [oneLine.drawTo(patch, [one], three), oneLine.drawTo(patch, line, { x: 2, y: 1 }), oneLine.drawTo(patch, line, two), oneLine.drawTo(patch, line, four)]

    // 3. Check: no, no, back to there, and all of it
    expect([across, off, back, on]).toEqual([[one], line, [one, two], [...line, four]])
    expect(oneLine.isCovered(patch, on)).toBe(true)
  })

  it('knows when you are stuck, and shows you one square from where it went wrong', () => {
    // 1. Set up: a patch like a T, with the line gone up the wrong arm of it
    const way = [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 0 }, { x: 2, y: 0 }]
    const patch = { size: 3, way }
    const wrong = [way[0]!, way[3]!, way[4]!]

    // 2. Do one thing: ask for help, twice
    const first = oneLine.helpAlong(patch, wrong)
    const second = oneLine.helpAlong(patch, first)

    // 3. Check: it was stuck, and the help goes back and then on
    expect(oneLine.isStuckOn(patch, wrong)).toBe(true)
    expect([first, second]).toEqual([way.slice(0, 2), way.slice(0, 3)])
  })

  it('opens at the grit, and is done when the page says so', () => {
    // 1. Set up: grit out on the high street
    const save = withOne('line-street')
    const thing = thingIn('street', 'line-street')

    // 2. Do one thing: press A on it, and then cover it
    const { then } = press(village, save, { thing }, 0)
    const after = lineCovered(save)

    // 3. Check: its page, its own words, and nothing more from doing it twice
    expect(then).toEqual({ kind: 'one-line', thing: 'line-street' })
    expect(after.says[0]!.words).toBe(smallWords.oneLines['line-street']!.done)
    expect(lineCovered(after.save).save).toBe(after.save)
  })
})

describe('an evening with somebody', () => {
  it('is only when it is evening, with the one who asked', () => {
    // 1. Set up: Len, who is in this evening
    const [afternoon, evening] = [withOne('evening-len', { minute: EVENING_FROM - 1 }), withOne('evening-len', { minute: EVENING_FROM })]

    // 2. Do one thing: talk to him at each, and to Fitz
    const labels = [talkLabel(village, afternoon, 'Len'), talkLabel(village, evening, 'Len'), talkLabel(village, evening, 'Fitz')]
    const { then } = talkTo(village, evening, 'Len')

    // 3. Check: the page only opens in the evening, and it counts once it is over
    expect(labels).toEqual(['Talk to Len', 'Spend the evening with Len', 'Talk to Fitz'])
    expect(then).toEqual({ kind: 'evening', thing: 'evening-len' })
    expect(smallThingsDone(eveningOver(evening).save)).toBe(1)
  })

  it('is three things you have mended, with the answer among six and a clue that all but gives it away', () => {
    // 1. Set up: fifty evenings in a village with all sixty mended
    const { fitted: mended } = allOfIt()

    // 2. Do one thing: have somebody think of something on each
    const rounds = Array.from({ length: 50 }, (_, day) => thinkingOf.thinkOf(village, { fitted: mended }, createDice({ seed: 3, day }, 'evening')))

    // 3. Check: three each, no thing twice in an evening, and no clue that says nothing
    for (const evening of rounds) {
      expect(evening).toHaveLength(thinkingOf.ROUNDS)
      expect(new Set(evening.flatMap(({ options }) => options)).size).toBe(18)
      for (const { answer, options, clues } of evening) {
        expect(options).toContain(answer)
        expect(clues.at(-1)).toBe('letter')
        const alike = clues.slice(0, -1).map(clue => options.filter(id => thinkingOf.FACTS[clue](village, id) === thinkingOf.FACTS[clue](village, answer)).length)
        expect(Math.max(0, ...alike)).toBeLessThan(options.length)
      }
    }
    expect(find(village, rounds[0]![0]!.answer).name).toBeTruthy()
  })
})

describe('something rattling', () => {
  it.each(all('rattle').map(thing => [thing.id, thing] as const))('%s is found by listening, and never by looking', (_, thing) => {
    // 1. Set up: the room on that day
    const save = withOne(thing.id)
    const right = whatRattles(save, thing)
    const { names, mended } = smallWords.rattles[thing.id]!

    // 2. Do one thing: listen to all of it, and leave what it is until last
    const order = [...thing.looks.keys()].sort((one, other) => Number(one === right) - Number(other === right))
    let now = save
    const said = order.map((index) => {
      const target = { thing: thingIn(thing.room, thing.looks[index]!) }
      expect(labelFor(village, now, target)).toBe(smallWords.listenTo(names[index]!))
      const after = press(village, now, target, 0)
      now = after.save
      return after.says.map(({ words }) => words)
    })

    // 3. Check: only how loud it is until the last, and that is the end of it
    const heard: string[] = Object.values(smallWords.HEARD).flat()
    expect(said.slice(0, -1).flat().every(words => heard.includes(words))).toBe(true)
    expect(said.at(-1)).toEqual([smallWords.itIs(names[right]!), mended])
    expect(smallThingsDone(now)).toBe(1)
  })

  it('is never behind something else, whatever side quests you have done', () => {
    // 1. Set up: every room with a rattle in it, with every side quest done and with none begun
    const saves = [quiet(141), quiet(141, { quests: {} })]
    const hidden = { ...smallThing('rattle-cafe')!, looks: ['cakes', 'menu', 'corner-table', 'plant', 'umbrellas', 'window-seat'] } as SmallThing

    // 2. Do one thing: walk up to each thing in it that could be the one, from the way in
    const missed = saves.flatMap(save => all('rattle').flatMap(({ id, room, looks }) => looks.filter((look) => {
      const thing = thingIn(room, look)
      const from = Object.values(rooms[room].entrances)[0]!.at
      return !thing.at.some((tile) => {
        const target = targetOn(rooms[room], save, tile, [])
        return target && 'thing' in target && target.thing === thing && walkTo(rooms[room], save, from, tile, []).then === 'press'
      })
    }).map(look => `${id}: ${look}`)))

    // 3. Check: A gets you every one, and the check finds the café’s corner table, which a side quest stands in front of
    expect(missed).toEqual([])
    expect(checkSmallThings([hidden])).toContain('“rattle-cafe” listens to “corner-table”, and something else can be in front of it')
  })

  it('leaves the clock in every other room alone', () => {
    // 1. Set up: something rattling at Pat’s, where there is a clock, and the clocks in the flats
    const save = withOne('rattle-post')

    // 2. Do one thing: see what A does at each
    const labels = [thingIn('post-office', 'clock'), thingIn('flats', 'clocks')].map(thing => labelFor(village, save, { thing }))

    // 3. Check: only the one at Pat’s is worth listening to
    expect(labels).toEqual(['Listen to the clock', 'Look at the alarm clocks'])
  })
})

describe('whoever plays the game by itself', () => {
  it('sees to each kind of small thing, and only if they are somebody who would', () => {
    // 1. Set up: somebody who does, somebody who does not, and one of each of them, in the evening
    const [does, doesNot] = [{ seesToSmallThings: true }, {}] as Kind[]
    const saves = smallThings.map(({ id }) => withOne(id, { minute: EVENING_FROM }))

    // 2. Do one thing: do every errand there is, until there are none
    const after = saves.map((save) => {
      let now = save
      for (let errand = smallErrands(village, now, does!)[0]; errand; errand = smallErrands(village, now, does!)[0])
        now = errand.act(now)
      return now
    })

    // 3. Check: all of them done, and none by the other
    expect(after.filter(save => smallThingsDone(save) !== 1).map(({ small }) => small.id)).toEqual([])
    expect(saves.flatMap(save => smallErrands(village, save, doesNot!))).toEqual([])
    expect(saves.flatMap(save => smallErrands(village, save, does!).map(({ at }) => roughWalks(village)('bed', at, save.open).outside)).every(tiles => tiles > 0)).toBe(true)
    expect(smallThing('moon')).toBeUndefined()
  })
})
