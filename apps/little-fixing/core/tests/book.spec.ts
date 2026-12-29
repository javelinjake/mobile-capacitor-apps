import type { RowId } from '../src/rules/book'
import type { Save, Who } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { DUCKS } from '../src/games/ducks'
import { whereIs, whoIsIn } from '../src/places/people'
import { rooms } from '../src/places/rooms'
import { gateTalk } from '../src/play/book'
import { wayOn } from '../src/play/glance'
import { guide } from '../src/play/guide'
import { playScene, sceneIn, starOf } from '../src/play/scenes'
import { sleepsInUntil } from '../src/play/sleeping-in'
import { talkTo } from '../src/play/talk'
import { wake } from '../src/play/waking'
import { LETTERS_IN_A_LAP } from '../src/rules/away'
import { bigDays, firstDayOf } from '../src/rules/big-days'
import { book, bookRows, bookShells, countUp, EVERYTHING, howFull, inTheBook, isEverybodyAtTheGate, keepBookShells } from '../src/rules/book'
import { DAYS_IN_A_YEAR } from '../src/rules/calendar'
import { sleep } from '../src/rules/day'
import { drawingsOwed } from '../src/rules/drawings-owed'
import { everyPart } from '../src/rules/items'
import { doAgain } from '../src/rules/neat'
import { decodeSave } from '../src/rules/save'
import { isPutRight } from '../src/rules/sets'
import { village } from '../src/rules/village'
import { atTheGate, bookWords, HELLO_FIRST, SAY_HELLO } from '../src/story/book'
import { idle } from '../src/story/people'
import { allOfIt, fitted, saveWith } from './save-with'

const EVERYBODY = Object.keys(idle) as Who[]
const LATE = 22 * 60
const lineOf = (save: Save, id: RowId) => book(village, save).lines.find(line => line.id === id)!
/** The morning after all of it. */
const theMorningAfter = (changes: Partial<Save> = {}) => countUp(village, allOfIt(changes))

describe('the book', () => {
  it('is empty to begin with, with a line and words for each kind of thing there is', () => {
    // 1. Set up: the first morning
    const save = saveWith()

    // 2. Do one thing: add it all up
    const { lines, done, noTop } = book(village, save)

    // 3. Check: none of anything, and fifteen lines, each with its words
    expect([done, noTop]).toEqual([0, []])
    expect(lines.map(({ id }) => id)).toEqual(['repairs', 'neat', 'house', 'quests', 'villages', 'presents', 'designs', 'finds', 'ducks', 'big-days', 'postcards', 'printers', 'plans', 'chapters', 'small-things'])
    expect(Object.keys(bookWords)).toEqual(lines.map(({ id }) => id))
  })

  it('counts what there is in this version of the game, and comes from one list', () => {
    // 1. Set up: a village where everything is done
    const save = allOfIt()

    // 2. Do one thing: add it all up
    const { lines, done, of } = book(village, save)

    // 3. Check: how many there are of each, every line full, and nothing in the total that is not a line
    expect(Object.fromEntries(lines.map(line => [line.id, line.of]))).toEqual({ 'repairs': 60, 'neat': 60, 'house': 12, 'quests': village.quests.list.length, 'villages': 33, 'presents': 20, 'designs': 20, 'finds': 24, 'ducks': 9, 'big-days': 13, 'postcards': LETTERS_IN_A_LAP, 'printers': LETTERS_IN_A_LAP, 'plans': 12, 'chapters': 13, 'small-things': 12 })
    expect(lines.filter(line => line.done !== line.of)).toEqual([])
    expect(done).toBe(of)
    expect(of).toBe(bookRows.reduce((sum, row) => sum + row.of(village), 0))
  })

  it.each<[RowId, Partial<Save>, number]>([
    ['presents', { presents: { Bex: 60 } }, 1],
    ['designs', { designs: ['bee', 'bee', 'toast-rack', 'something-nobody-has'] }, 2],
    ['ducks', { finds: { 'duck-swan': 1 } }, 1],
    ['finds', { finds: { 'duck-swan': 1 } }, 0],
    ['big-days', { bigDays: { regatta: { year: 1, went: 'sailed' }, fete: { year: 0, heard: 1 } } }, 1],
    ['postcards', { letters: [{ id: 'postcard:1:neat:1', day: 9, isRead: true }, { id: 'postcard:1:fine:2', day: 9, isRead: true }, { id: 'postcard:2:wrong:1', day: 9 }] }, 1],
    ['plans', { plans: {} }, 0],
    ['quests', { quests: {} }, 0],
  ])('counts only what is really done of the %s', (id, changes, done) => {
    // 1. Set up: a full book, with no more than that left in one line
    const save = allOfIt(changes)

    // 2. Do one thing: read that line
    const line = lineOf(save, id)

    // 3. Check: only that many, and the book is not full
    expect(line.done).toBe(done)
    expect(howFull(village, save)).toBe('filling')
  })

  it('shows how many letters and puzzles you have done, and never counts them', () => {
    // 1. Set up: a full book, and the same with forty puzzles done and three more letters mended than there are places on the wall
    const all = allOfIt()
    const more = allOfIt({ daily: { count: 40, done: [] }, letters: [...all.letters, ...[25, 26, 27].map(number => ({ id: `postcard:${number}:neat:1`, day: 70, isRead: true as const }))] })

    // 2. Do one thing: add them both up
    const [before, after] = [all, more].map(save => book(village, save))

    // 3. Check: the numbers go on rising, and the total is the same
    expect([before!.noTop, after!.noTop]).toEqual([[{ id: 'letters', done: 24 }], [{ id: 'letters', done: 27 }, { id: 'puzzles', done: 40 }]])
    expect([after!.done, after!.of]).toEqual([before!.done, before!.of])
  })

  it('counts nothing that came in a letter as a repair, so that it can be filled', () => {
    // 1. Set up: the first morning, with everything there is that comes in an envelope mended
    const away = everyPart(village).filter(({ set }) => set === 'away')
    const save = saveWith({ fitted: fitted(...away.map(({ id }) => id)) })

    // 2. Do one thing: add it up
    const { done } = book(village, save)

    // 3. Check: there are some, and not one of them counts
    expect(away.length).toBeGreaterThan(0)
    expect(done).toBe(0)
  })

  it('leaves a line blank until you have heard of it', () => {
    // 1. Set up: a morning in June with nothing done, and one with a present given
    const [none, one] = [saveWith({ day: 8 }), saveWith({ day: 8, presents: { Bex: 8 } })]

    // 2. Do one thing: see which lines are blank in each
    const [blank, after] = [none, one].map(save => book(village, save).lines.filter(({ isBlank }) => isBlank).map(({ id }) => id))

    // 3. Check: only what nobody has told you about, and never a line with something in it
    expect(blank).toEqual(['villages', 'presents', 'ducks', 'postcards', 'printers', 'plans', 'small-things'])
    expect(after).toEqual(['villages', 'ducks', 'postcards', 'printers', 'plans', 'small-things'])
  })
})

describe('what the book gives you', () => {
  it('is a plastic at a quarter, a good part, most and all of it, and brass is the very last thing', () => {
    // 1. Set up: one thing short of everything, and everything
    const saves = [allOfIt({}, 1), allOfIt()]

    // 2. Do one thing: see what is yours
    const [before, after] = saves.map(save => bookShells(village, save).filter(({ isYours }) => isYours).map(({ id }) => id))

    // 3. Check: the shares are of all there is, rounded up, and one short is not all of it
    expect(bookShells(village, allOfIt()).map(({ at }) => at)).toEqual([22, 38, 69, 100].map(share => Math.ceil(inTheBook(village) * share / 100)))
    expect(before).toEqual(['wood', 'silk', 'glow'])
    expect(after).toEqual(['wood', 'silk', 'glow', 'brass'])
  })

  it('comes on the very thing that makes a quarter, and not on the one before', () => {
    // 1. Set up: a village with nothing done but finds, ducks, drawings, big days and presents, which can be counted out to one short of a quarter
    const { finds, designs, bigDays: been, presents } = allOfIt()
    const { at } = bookShells(village, saveWith())[0]!
    const without = saveWith({ day: 90, finds, designs, bigDays: been })
    const people = Object.entries(presents).slice(0, at - 1 - book(village, without).done)
    const short = { ...without, presents: Object.fromEntries(people) }

    // 2. Do one thing: give one more
    const next = { ...short, presents: Object.fromEntries(Object.entries(presents).slice(0, people.length + 1)) }

    // 3. Check: one short, and then there
    expect([short, next].map(save => book(village, save).done)).toEqual([at - 1, at])
    expect([short, next].map(save => bookShells(village, save)[0]!.isYours)).toEqual([false, true])
  })

  it('is yours for good, whatever comes loose or is added', () => {
    // 1. Set up: somebody who had all of it
    const kept = keepBookShells(village, allOfIt())

    // 2. Do one thing: look at what is theirs with not one thing done
    const yours = bookShells(village, saveWith({ seen: kept.seen }))

    // 3. Check: all four, and writing it down twice changes nothing
    expect(yours.map(({ isYours }) => isYours)).toEqual([true, true, true, true])
    expect(keepBookShells(village, kept)).toBe(kept)
  })

  it('keeps out of May altogether', () => {
    // 1. Set up: a book as full as you like, on the last day of May and the first of June
    const [may, june] = [allOfIt({ day: 7 }), allOfIt({ day: 8 })]

    // 2. Do one thing: wake up on each
    const mornings = [may, june].map(save => countUp(village, save))

    // 3. Check: nothing happens in May, and it does in June
    expect(mornings[0]).toBe(may)
    expect(mornings[1]!.seen).toContain('shell-wood')
  })

  it('is said once, the morning after, and only the best of them', () => {
    // 1. Set up: more than a third of it done, and nobody told about any of it
    const evening = allOfIt({ minute: LATE, sent: [], letters: [], plans: {}, presents: {}, bigDays: {}, finds: {} }, 30)
    const wakeUp = (before: Save) => wake(village, before, sleep(village, before), 'slept')
    const about = (says: { words: string }[]) => says.map(({ words }) => words).filter(words => words.includes('handheld'))

    // 2. Do one thing: wake up, two mornings running
    const first = wakeUp(evening)
    const second = wakeUp({ ...first.save, minute: LATE })

    // 3. Check: silk the first time, with nothing about wood, and nothing the second
    expect(about(first.says)).toEqual([expect.stringContaining('in silk')])
    expect(about(second.says)).toEqual([])
  })
})

describe('all of it', () => {
  it('has everybody at your gate the next morning until twelve, and not for one thing short', () => {
    // 1. Set up: an evening with one thing still to do, and one with nothing
    const evenings = [allOfIt({ minute: LATE }, 1), allOfIt({ minute: LATE })]

    // 2. Do one thing: go to bed
    const [short, full] = evenings.map(save => sleep(village, save)) as [Save, Save]

    // 3. Check: hardly anybody for the one, everybody there is for the other, and by twelve they have gone
    const outside = (save: Save) => whoIsIn(village, save, 'garden').map(({ who }) => who).toSorted()
    expect(outside(short).length).toBeLessThan(3)
    expect(outside(full)).toEqual(EVERYBODY.toSorted())
    expect(outside({ ...full, minute: 12 * 60 }).length).toBeLessThan(3)
  })

  it('has Pat say so as you come out, opens the book, and never does it twice', () => {
    // 1. Set up: that morning
    const save = theMorningAfter()

    // 2. Do one thing: come out of the front door
    const { save: after, says, then } = playScene(village, save, sceneIn(village, save, 'garden')!)

    // 3. Check: the two things Pat says, the page, and nobody there the morning after
    expect(says.filter(({ who }) => who === 'Pat').map(({ words }) => words).slice(-2)).toEqual(['That’s everything.', 'So far.'])
    expect(then).toEqual({ kind: 'book' })
    expect(sceneIn(village, after, 'garden')).toBeNull()
    expect(isEverybodyAtTheGate(sleep(village, { ...after, minute: LATE }))).toBe(false)
  })

  it('leaves the way clear from your front door to everywhere, and to every one of them', () => {
    // 1. Set up: where everybody is standing
    const { map, entrances, things } = rooms.garden
    const people = whoIsIn(village, theMorningAfter(), 'garden').map(({ at }) => `${at.x},${at.y}`)
    const inTheWay = things.filter(({ id }) => id !== 'gate').flatMap(({ at }) => at.map(({ x, y }) => `${x},${y}`))
    const isOpen = (x: number, y: number) => map[y]?.[x] === '.' && !people.includes(`${x},${y}`) && !inTheWay.includes(`${x},${y}`)
    const around = (x: number, y: number) => [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as [number, number][]

    // 2. Do one thing: walk everywhere there is to walk
    const been = new Set<string>()
    const todo: [number, number][] = [[entrances['from-kitchen']!.at.x, entrances['from-kitchen']!.at.y]]
    while (todo.length > 0) {
      const [x, y] = todo.pop()!
      if (been.has(`${x},${y}`) || !isOpen(x, y))
        continue
      been.add(`${x},${y}`)
      todo.push(...around(x, y))
    }

    // 3. Check: one to a place and none of them in a hedge, the garage and both ends of the lane can be got to, and so can everybody
    const spots = people.map(spot => spot.split(',').map(Number) as [number, number])
    expect(new Set(people).size).toBe(EVERYBODY.length)
    expect(spots.filter(([x, y]) => map[y]?.[x] !== '.' || inTheWay.includes(`${x},${y}`))).toEqual([])
    expect(['17,7', '25,13', '0,13'].filter(tile => !been.has(tile))).toEqual([])
    expect(spots.filter(([x, y]) => !around(x, y).some(([nextX, nextY]) => been.has(`${nextX},${nextY}`)))).toEqual([])
  })

  it('gives everybody one thing of their own to say that morning, once', () => {
    // 1. Set up: after Pat has said it
    const before = theMorningAfter()
    const { save } = playScene(village, before, sceneIn(village, before, 'garden')!)

    // 2. Do one thing: talk to all of them, twice
    const first = EVERYBODY.map(who => talkTo(village, save, who))
    const again = EVERYBODY.map((who, index) => gateTalk(first[index]!.save, who))

    // 3. Check: their own line, no two the same, and only the once
    expect(first.map(({ says }) => says)).toEqual(EVERYBODY.map(who => [{ who, words: atTheGate[who] }]))
    expect(new Set(Object.values(atTheGate)).size).toBe(EVERYBODY.length)
    expect(again.filter(one => one !== null)).toEqual([])
  })

  it('begins at the gate and not at your front door, so that you see who has come', () => {
    // 1. Set up: that morning, with whoever has to be in earshot of you before it starts
    const save = theMorningAfter()
    const star = whereIs(village, save, starOf(sceneIn(village, save, 'garden')!)!)!
    const { x, y } = rooms.garden.entrances['from-kitchen']!.at

    // 2. Do one thing: see how far they are from the door, and from the path beside Pat
    const [fromTheDoor, fromThePath] = [y, y + 3].map(row => Math.max(Math.abs(star.at.x - x), Math.abs(star.at.y - row)))

    // 3. Check: more than the four tiles anybody can hear across, and then not
    expect(fromTheDoor).toBeGreaterThan(4)
    expect(fromThePath).toBeLessThanOrEqual(4)
  })

  it('has the line at the bottom send you to a few of them once Pat has said it, and then leaves you to it', () => {
    // 1. Set up: the page shut again, with a letter on the mat that would keep
    const before = { ...theMorningAfter(), letters: [...allOfIt().letters, { id: 'away:25', day: 170 }] }
    let { save } = playScene(village, before, sceneIn(village, before, 'garden')!)

    // 2. Do one thing: do as it says for as long as it says hello
    const sentTo: string[] = []
    for (let line = guide(village, save, null, 'garden'); line.words.startsWith('Say hello'); line = guide(village, save, null, 'garden')) {
      const { who } = line.to as { who: Who }
      sentTo.push(who)
      save = talkTo(village, save, who).save
    }

    // 3. Check: Mags first, who has waited long enough, six in all, and then the letter
    expect(sentTo).toEqual(HELLO_FIRST)
    expect(sentTo[0]).toBe('Mags')
    expect(guide(village, save, null, 'garden').words).toContain('letter')
  })

  it('says so at the bottom to somebody finding their own way, until they have said hello to those few', () => {
    // 1. Set up: the page shut again, with a letter on the mat, and the footprints off
    const before = { ...theMorningAfter(), letters: [...allOfIt().letters, { id: 'away:25', day: 170 }] }
    const { save } = playScene(village, before, sceneIn(village, before, 'garden')!)
    const line = (then: Save) => wayOn(village, then, { following: null, isLed: false, here: 'garden' }).words

    // 2. Do one thing: say hello to the six of them
    const after = HELLO_FIRST.reduce((then, who) => talkTo(village, then, who).save, save)

    // 3. Check: hello comes first, and then the letter
    expect(line(save)).toBe(SAY_HELLO)
    expect(line(after)).toContain('letter')
  })

  it('is worth getting up for, and the line at the bottom says where they are', () => {
    // 1. Set up: that morning
    const morning = theMorningAfter()

    // 2. Do one thing: read the line, and ask the bed for a lie-in
    const { words } = guide(village, morning, null)
    const lieIn = sleepsInUntil(village, morning)

    // 3. Check: at your gate, and no lie-in
    expect(words).toContain('Everybody’s at your garden gate')
    expect(lieIn).toBeNull()
  })

  it('waits for you: they come again if you never went out, and never on a big day', () => {
    // 1. Set up: a morning when you never went out, and a full book on every big day of the third year
    const missed = theMorningAfter()
    const onBigDays = bigDays.map(big => allOfIt({ day: firstDayOf(big) + 2 * DAYS_IN_A_YEAR }))

    // 2. Do one thing: sleep on the first, and wake up on each of the others
    const next = sleep(village, { ...missed, minute: LATE })
    const mornings = onBigDays.map(save => countUp(village, save))

    // 3. Check: there they are again, and never when they have somewhere else to be
    expect(isEverybodyAtTheGate(next)).toBe(true)
    expect(mornings.filter(isEverybodyAtTheGate)).toEqual([])
  })
})

describe('when something is added to the game', () => {
  /** Somebody who had filled in an older version, with two things fewer in it, and has not done those yet. */
  const cameBack = (): Save => ({ ...allOfIt({}, 2), book: { counted: inTheBook(village) - 2, day: 100 }, seen: [...keepBookShells(village, allOfIt()).seen, EVERYTHING, 'gate-Pat'] })

  it('says there is more now, and tells that apart from something coming loose', () => {
    // 1. Set up: a book that was full until something was added, one that never was, one with something cracked in it, and a full one
    const saves = [cameBack(), allOfIt({}, 2), { ...cameBack(), book: { counted: inTheBook(village), day: 100 } }, allOfIt()]

    // 2. Do one thing: ask how full each is
    const how = saves.map(save => howFull(village, save))

    // 3. Check: each is told what is so
    expect(how).toEqual(['more-now', 'filling', 'come-loose', 'full'])
  })

  it('counts a side quest that has been added, and leaves everything that was earned', () => {
    // 1. Set up: a full book, and the same village with one more side quest in it
    const [first] = village.quests.list
    const bigger = { ...village, quests: { ...village.quests, list: [...village.quests.list, { ...first!, id: 'a-new-one' }] } }
    const before = playScene(village, theMorningAfter(), sceneIn(village, theMorningAfter(), 'garden')!).save

    // 2. Do one thing: sleep on it in the bigger one
    const after = countUp(bigger, { ...before, day: before.day + 1 })

    // 3. Check: one short, told that there is more, with all four plastics and nobody at the gate. Done, they all come again
    expect([book(bigger, after).done, book(bigger, after).of]).toEqual([inTheBook(village), inTheBook(village) + 1])
    expect(howFull(bigger, after)).toBe('more-now')
    expect(bookShells(bigger, after).every(({ isYours }) => isYours)).toBe(true)
    expect(isEverybodyAtTheGate(after)).toBe(false)
    const done = countUp(bigger, { ...after, day: after.day + 1, quests: { ...after.quests, 'a-new-one': after.quests[first!.id]! } })
    expect(isEverybodyAtTheGate(done)).toBe(true)
  })

  it('leaves you alone until you have done that too, and then they all come round again', () => {
    // 1. Set up: a morning with two things to do, and one with those done
    const [toDo, done] = [cameBack(), { ...cameBack(), fitted: allOfIt().fitted }]

    // 2. Do one thing: wake up on each
    const [before, after] = [toDo, done].map(save => countUp(village, save)) as [Save, Save]

    // 3. Check: nothing at all, and then everybody, with Pat’s piece to say again and one more thing each
    expect(before).toBe(toDo)
    expect(isEverybodyAtTheGate(after)).toBe(true)
    expect(sceneIn(village, after, 'garden')?.id).toBe(EVERYTHING)
    expect(after.seen).not.toContain('gate-Pat')
    expect(after.book.counted).toBe(inTheBook(village))
  })
})

describe('nothing in the book is ever lost for good', () => {
  it('lets one in the wrong plastic, and one that came out rough, be done again', () => {
    // 1. Set up: a full book, but for one of each
    const [wrong, rough] = village.parts.filter(({ pieces = 1, plastic, skills = [] }) => pieces === 1 && plastic !== 'PLA' && skills.length > 0).map(({ id, plastic }) => ({ id, plastic }))
    const full = allOfIt()
    const save: Save = { ...full, fitted: { ...full.fitted, [wrong!.id]: { day: 40, plastic: 'PLA', pieces: 1 }, [rough!.id]: { day: 40, plastic: rough!.plastic, pieces: 1 } } }

    // 2. Do one thing: ask to do each of them again
    const again = [wrong!, rough!].map(({ id }) => doAgain(village, save, id).asked)

    // 3. Check: three short, because the wrong one is neither put right nor neat, and both can go back in the notebook
    expect(book(village, save).done).toBe(book(village, full).done - 3)
    expect(again).toEqual([[wrong!.id], [rough!.id]])
  })

  it('has a way back to every single thing that somebody could get wrong', () => {
    // 1. Set up: everything fitted in the wrong plastic, long enough ago to have given way
    const full = allOfIt()
    const parts = everyPart(village).filter(({ set }) => set !== 'away' && set !== 'other-light')
    const wrong = Object.fromEntries(parts.map(({ id, plastic, pieces = 1 }) => [id, { day: 40, plastic: plastic === 'PLA' ? 'PETG' as const : 'PLA' as const, pieces }]))
    const save: Save = { ...full, fitted: { ...full.fitted, ...wrong }, cracks: parts.map(({ id }) => ({ part: id, day: 60, since: 40 })) }

    // 2. Do one thing: read it back, and see what nobody could ever get at again
    const read = decodeSave(village, save)
    const after = read.ok ? read.value : save
    const isCounted = (id: string) => village.quests.list.some(quest => (quest.takenAwayBy ?? []).includes(after.quests[quest.id]?.answer ?? '') && quest.steps.some(step => step.kind === 'make' && step.part === id))
    const lost = parts.map(({ id }) => id).filter(id => !isPutRight(village, after, id) && !isCounted(id) && !doAgain(village, after, id).asked.includes(id))

    // 3. Check: nothing. What has gone off with somebody counts whatever it was made of, and all the rest can be done again
    expect(lineOf(after, 'repairs').done).toBe(0)
    expect(lost).toEqual([])
  })

  it('never keeps quiet about a line with something in it, however it got there', () => {
    // 1. Set up: somebody with a duck, and the pier still shut
    const save = saveWith({ day: 9, open: ['home', 'street'] })
    const [duck] = DUCKS

    // 2. Do one thing: see whether the ducks are a blank line, before the duck and after it
    const isBlank = [save, { ...save, finds: { [duck!.id]: 1 } }].map(one => lineOf(one, 'ducks').isBlank)

    // 3. Check: only before
    expect(isBlank).toEqual([true, false])
  })

  it('gives no drawing for a side quest until the very end of it', () => {
    // 1. Set up: a village with one step to go of a side quest that ends in a drawing
    const { id, steps, gives } = village.quests.list.find(({ gives }) => 'design' in gives)!
    const save = saveWith({ day: 60, quests: { [id]: { step: steps.length - 1, day: 50 } } })

    // 2. Do one thing: see what it is owed, then and at the end
    const owed = [save, { ...save, quests: { [id]: { step: steps.length, day: 50 } } }].map(one => drawingsOwed(village, one))

    // 3. Check: nothing, and then the drawing
    expect(owed).toEqual([[], ['design' in gives ? gives.design : '']])
  })

  it('gives a drawing to somebody who finished what it comes from before there was one', () => {
    // 1. Set up: an old village with every quest, every village and the housewarming behind it, one thing off the kerb in bits, and no drawings
    const save = allOfIt({ designs: [], apart: { ...allOfIt().apart, done: ['toaster'] } })

    // 2. Do one thing: open it, and then open it again
    const once = decodeSave(village, save)
    const twice = once.ok ? decodeSave(village, once.value) : once

    // 3. Check: two from the quests, three from down the line, one off the kerb and three from the housewarming, once each
    expect(once.ok && once.value.designs.toSorted()).toEqual(['counting-frog', 'door-key-ring', 'fold-up-boat', 'giant-paper-clip', 'lighthouse-night-light', 'postcard-holder', 'rocking-horse', 'second-place-cup', 'toast-rack'])
    expect(twice).toEqual(once)
  })

  it('still has you down for a big day while you are half way through this year’s', () => {
    // 1. Set up: a full book, and the regatta begun again the year after
    const save = allOfIt()
    const halfWay: Save = { ...save, bigDays: { ...save.bigDays, regatta: { year: 2, went: 'sailed', isGoing: true } } }

    // 2. Do one thing: read the line
    const line = lineOf(halfWay, 'big-days')

    // 3. Check: still all of them
    expect(line.done).toBe(line.of)
  })

  it('opens a save from before there was a book, and counts everything that was in it', () => {
    // 1. Set up: a village played for two years on an older version, as it was stored
    const { book: _, ...older } = allOfIt({ minute: LATE }, 5)

    // 2. Do one thing: read it back, and sleep on it
    const read = decodeSave(village, JSON.parse(JSON.stringify(older)))
    const morning = read.ok ? sleep(village, read.value) : null

    // 3. Check: five short of all of it, nobody says that it was ever full, and three plastics to wear in the morning
    expect(read.ok && book(village, read.value).done).toBe(inTheBook(village) - 5)
    expect(howFull(village, morning!)).toBe('filling')
    expect(morning!.seen.filter(id => id.startsWith('shell-'))).toEqual(['shell-wood', 'shell-silk', 'shell-glow'])
  })
})
