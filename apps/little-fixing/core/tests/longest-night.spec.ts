import type { Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { bigDayDone, bigDayToDo, bigDayWords, longestNightGame as game, haveBeenTo, haveToldYou, scenes, setUps, stillToHear, talkBigDay, village, whereIs, whoIsIn } from '../src'
import { toTheBigDay } from '../src/play/big-days'
import { hearFrom } from '../src/rules/big-day'
import { saysToYou, theirs } from '../src/story/big-days/longest-night'
import { downTheLine, everywhere, fitted, questsOver, saveWith } from './save-with'

const { deedsFor, howItEnds, NEIGHBOURS, ROWS, rowsFor, thisYears, thingsGoing } = game

const ID = 'longest-night'
const YEAR = 84
const DAY = 55
const OPENS = 16 * 60
const allMended = fitted(...village.parts.map(({ id }) => id))
/** Everybody out by the clock tower in Much Rattling, when all of it is mended. */
const RATTLING = 'much-rattling-mended'
const CREAK = 'nether-creak-mended'
const WOBBLING = 'great-wobbling-mended'
/** Nobody has anything else to say, and nobody has gone anywhere else. */
const night: Partial<Save> = { day: DAY, minute: OPENS + 5, open: everywhere, hasTicket: true, seen: scenes.map(({ id }) => id).filter(id => ![RATTLING, CREAK, WOBBLING].includes(id)), quests: questsOver }
/** Somebody who has done all of it, neatly, and somebody who has done one thing. */
const didItAll = saveWith({ ...night, fitted: Object.fromEntries(Object.entries(allMended).map(([id, part]) => [id, { ...part, isNeat: true as const }])) })
const didOneThing = saveWith({ day: DAY, minute: OPENS + 5, fitted: fitted('shelf-brackets') })

/** Hears them, and comes back in a year. */
function hearThem(save: Save, who: typeof NEIGHBOURS[number]): { words: string, nextYear: Save } {
  const words = saysToYou(village, save, who)!
  const heard = hearFrom(save, ID, who, bigDayWords[ID]!.toYou!.about(village, save, who))
  return { words, nextYear: { ...heard, day: save.day + YEAR } }
}
/** What they say this year, and for the next forty. */
function forYears(save: Save, who: typeof NEIGHBOURS[number]): string[] {
  let now = save
  return Array.from({ length: 40 }, () => {
    const { words, nextYear } = hearThem(now, who)
    now = nextYear
    return words
  })
}
/** Starts it, and hears everybody there is to hear. */
function goRound(save: Save): Save {
  let now = talkBigDay(village, save, 'Bex')!.save
  now = { ...now, bigDays: { ...now.bigDays, [ID]: { year: 1, went: 'early', isGoing: true, told: { year: 1, who: ['Bex'] } } } }
  for (const who of stillToHear(village, now))
    now = talkBigDay(village, now, who)!.save
  return now
}

describe('the lamps on the big tree', () => {
  it('are one each for the twenty people who live here, in five rows or in four', () => {
    // 1. Set up: everybody who comes and lives here
    const people = [...new Set(setUps[ID]!.comes.filter(({ once }) => !once).map(({ who }) => who))]

    // 2. Do one thing: read the labels, on a tall picture and on a short one
    const [tall, short] = [rowsFor(false), rowsFor(true)]

    // 3. Check: twenty names, nobody twice, and the same ones in the same order when there are fewer rows
    expect([...tall.flat()].sort()).toEqual(people.sort())
    expect(people).toHaveLength(20)
    expect(short.flat()).toEqual(ROWS.flat())
    expect([tall.length, short.length]).toEqual([5, 4])
  })
})

describe('what everybody says to you on the Longest Night', () => {
  it('is something for everybody, whether you did all of it or hardly anything', () => {
    // 1. Set up: somebody who did it all, and somebody who put up one shelf

    // 2. Do one thing: ask all twenty of them what they have to say, to each
    const [much, little] = [didItAll, didOneThing].map(save => NEIGHBOURS.map(who => saysToYou(village, save, who)))

    // 3. Check: nobody is lost for words, no two of them say the same, and it is not the same thing to both
    expect(much!.every(words => words)).toBe(true)
    expect(little!.every(words => words)).toBe(true)
    expect(new Set(much).size).toBe(20)
    expect(new Set(little).size).toBe(20)
    expect(much!.filter((words, index) => words !== little![index]).length).toBeGreaterThan(15)
  })

  it('is something else next year, until they have said everything they know', () => {
    // 1. Set up: everything Len could say to somebody who has done it all
    const { chose, mended } = theirs.Len!
    const knows = deedsFor(village, didItAll, 'Len').filter(deed => deed.did === 'neat' || (deed.did === 'mended' ? mended[deed.part] : deed.did === 'chose' && chose[deed.quest]?.[deed.answer])).length

    // 2. Do one thing: come back every year
    const said = forYears(didItAll, 'Len')

    // 3. Check: he has never said the same thing twice before he has run out
    expect(knows).toBeGreaterThan(3)
    expect(new Set(said.slice(0, knows)).size).toBe(knows)
  })

  it('is something else next year whatever you have mended in between', () => {
    // 1. Set up: twenty villages with half of everything mended, and all twenty people heard
    const half = fitted(...village.parts.map(({ id }) => id).filter((_, index) => index % 2 === 0))
    const villages = Array.from({ length: 20 }, (_, seed) => ({ ...didItAll, seed: seed + 1, fitted: half }))

    // 2. Do one thing: mend the rest, and hear them all again a year later
    const twice = villages.flatMap(save => NEIGHBOURS.map((who) => {
      const { words, nextYear } = hearThem(save, who)
      return { words, again: saysToYou(village, { ...nextYear, fitted: didItAll.fitted }, who) }
    }))

    // 3. Check: nobody says what they said last time
    expect(twice.filter(({ words, again }) => words === again)).toEqual([])
  })

  it('is the same thing if you ask again that night, even once you have mended something else', () => {
    // 1. Set up: everybody heard, by somebody with half of everything mended
    const half = { ...didItAll, fitted: fitted(...village.parts.map(({ id }) => id).filter((_, index) => index % 2 === 0)) }
    const first = NEIGHBOURS.map(who => saysToYou(village, half, who))
    const heard = NEIGHBOURS.reduce<Save>((save, who) => hearFrom(save, ID, who, bigDayWords[ID]!.toYou!.about(village, save, who)), half)

    // 2. Do one thing: mend the rest before looking at the tree again
    const again = NEIGHBOURS.map(who => saysToYou(village, { ...heard, fitted: didItAll.fitted }, who))

    // 3. Check: every lamp still says what was said
    expect(again).toEqual(first)
  })

  it('is only ever about something you did', () => {
    // 1. Set up: the same village mended neatly and not so neatly, with and without a present, and every quest answered the first way
    const [neat, rough] = [didItAll, { ...didItAll, fitted: allMended }]
    const given: Save = { ...rough, presents: Object.fromEntries(NEIGHBOURS.map(who => [who, 1])) }
    const others = NEIGHBOURS.map(who => ({ who, lines: Object.entries(theirs[who]!.chose).flatMap(([quest, answers]) => Object.entries(answers).filter(([answer]) => answer !== questsOver[quest]!.answer).map(([, words]) => words)) }))

    // 2. Do one thing: hear forty years of what they say to each
    const heard = (save: Save) => NEIGHBOURS.map(who => forYears(save, who))
    const [toNeat, toRough, toGiven] = [heard(neat), heard(rough), heard(given)]

    // 3. Check: presents and neatness only come up when there were some, and nobody thanks you for what you did not choose
    NEIGHBOURS.forEach((who, index) => {
      const { present } = theirs[who]!
      expect(toGiven[index]).toContain(present)
      expect(toRough[index]).not.toContain(present)
      expect(new Set(toNeat[index]).size).toBeGreaterThan(new Set(toRough[index]).size - 1)
      expect(toRough[index]!.filter(words => others[index]!.lines.includes(words))).toEqual([])
    })
    expect(deedsFor(village, rough, 'Len').some(({ did }) => did === 'neat')).toBe(false)
    expect(deedsFor(village, neat, 'Len').some(({ did }) => did === 'neat')).toBe(true)
  })

  it('has a line for every way every side quest can end, from somebody', () => {
    // 1. Set up: every answer to every quest
    const answers = village.quests.list.flatMap(({ id, answers: ways }) => ways!.map(answer => `${id} ${answer}`))

    // 2. Do one thing: collect the ones that somebody has something to say about
    const known = Object.values(theirs).flatMap(words => Object.entries(words!.chose).flatMap(([quest, ways]) => Object.keys(ways).map(answer => `${quest} ${answer}`)))

    // 3. Check: all of them, and nobody is talking about one there isn’t
    expect(answers.filter(answer => !known.includes(answer))).toEqual([])
    expect(known.filter(answer => !answers.includes(answer))).toEqual([])
  })

  it('goes in an order of the village’s own, with what is true of anybody at the end', () => {
    // 1. Set up: three things you did, and one that anybody could be told, in twenty villages
    const remark = (about: string) => ({ about, words: about })
    const orders = Array.from({ length: 20 }, (_, seed) => [0, 1, 2, 3, 4].reduce<string[]>((said, year) => {
      const bigDays = { [ID]: { year, said: { Pat: said.slice(-4) } } }
      return [...said, thisYears({ seed: seed + 1, day: DAY + year * YEAR, bigDays }, 'Pat', ['one', 'two', 'three'].map(remark), [remark('anybody')]).about]
    }, []))

    // 2. Do one thing: look at what comes first and what comes fourth
    const [firsts, fourths] = [new Set(orders.map(([first]) => first)), new Set(orders.map(years => years[3]))]

    // 3. Check: it is not always the same one first, the one for anybody is always last, and then it starts again
    expect(firsts.size).toBe(3)
    expect([...fourths]).toEqual(['anybody'])
    expect(orders.every(years => years[4] === years[0])).toBe(true)
  })
})

describe('going round on the Longest Night', () => {
  it('is hearing everybody once each, wherever they are, and then back to the tree', () => {
    // 1. Set up: the first lamp lit, and everywhere open
    const begun = { ...didItAll, bigDays: { [ID]: { year: 1, went: 'early', isGoing: true as const, told: { year: 1, who: ['Bex' as const] } } } }
    const first = toTheBigDay(village, begun)!

    // 2. Do one thing: talk to everybody the line at the bottom sends you to, until it sends you somewhere else
    let [save, talks] = [begun as Save, 0]
    for (let next = first; next.to && 'who' in next.to && talks < 40; next = toTheBigDay(village, save)!) {
      save = talkBigDay(village, save, next.to.who)!.save
      talks++
    }

    // 3. Check: nineteen people, all of them written down, nobody left, and the last place it sends you is the tree
    expect(first.to).toHaveProperty('who')
    expect(talks).toBe(19)
    expect([...haveToldYou(save, ID)].sort()).toEqual([...NEIGHBOURS].sort())
    expect(stillToHear(village, save)).toEqual([])
    expect(toTheBigDay(village, save)!.to).toEqual({ room: 'street', thing: `${ID}-tree` })
    expect(talkBigDay(village, save, 'Len')?.says ?? []).not.toContainEqual({ who: 'Len', words: saysToYou(village, save, 'Len') })
  })

  it('counts as having been, even if you never go near the tree', () => {
    // 1. Set up: the evening, and Len on the pavement
    const { save, says } = talkBigDay(village, didItAll, 'Len')!

    // 2. Do one thing: go to bed without doing anything else about it
    const soFar = save.bigDays[ID]!

    // 3. Check: he said one thing, and if that is all there was, it ends the way it does for anybody who goes home early
    expect(says).toHaveLength(1)
    expect(soFar).toMatchObject({ went: 'early', isGoing: true, told: { who: ['Len'] } })
    expect(haveBeenTo(save, ID)).toBe(false)
  })

  it('only ever sends you to somebody you can walk to', () => {
    // 1. Set up: somebody in December who has only got as far as the street and the allotments
    const near = saveWith({ ...night, open: ['home', 'street', 'allotments'], fitted: fitted('shelf-brackets', 'gate-handle') })

    // 2. Do one thing: see who is out there for them
    const [here, all] = [stillToHear(village, near), stillToHear(village, didItAll)]
    const places = here.map(who => whereIs(village, near, who)!.room)

    // 3. Check: fewer people, all of them somewhere that is open, and there is somebody to hear
    expect(here.length).toBeGreaterThan(3)
    expect(here.length).toBeLessThan(all.length)
    expect(places.filter(room => !['street', 'allotments'].includes(room))).toEqual([])
  })

  it('goes on for a bit past ten o’clock for somebody who has begun, and not for anybody who has not', () => {
    // 1. Set up: five past ten, with and without the first lamp lit
    const late = { ...didItAll, minute: 22 * 60 + 5 }
    const begun = { ...late, bigDays: goRound(didItAll).bigDays }

    // 2. Do one thing: ask if there is still something to do
    const [tooLate, goingOn] = [bigDayToDo(late), bigDayToDo(begun)]

    // 3. Check: only for the one who had begun, and not for ever
    expect(tooLate).toBeNull()
    expect(goingOn?.big.id).toBe(ID)
    expect(bigDayToDo({ ...begun, minute: 22 * 60 + 31 })).toBeNull()
  })
})

describe('how the Longest Night ends', () => {
  it('is on the hill with the light lit, with Ida under the tree without it, or with a window if you have never met', () => {
    // 1. Set up: everything, everything but the light, and nothing up on the hill at all
    const { 'lens-gear': _light, ...noLight } = didItAll.fitted
    const { 'telescope-focus-knob': _knob, ...noIda } = noLight
    const saves = [didItAll, { ...didItAll, fitted: noLight }, { ...didItAll, fitted: noIda }]

    // 2. Do one thing: end it, for each
    const ends = saves.map(save => ({ went: howItEnds(village, save), ...bigDayDone(village, save, ID, { went: howItEnds(village, save) }) }))

    // 3. Check: three endings, only the first goes up the hill, and it is Ida who says "Next year, then."
    expect(ends.map(({ went }) => went)).toEqual(['lit', 'next-year', 'up-there'])
    expect(ends.map(({ to }) => to?.room)).toEqual(['observatory', undefined, undefined])
    expect(ends[1]!.says).toContainEqual({ who: 'Ida', words: 'Next year, then.' })
    expect(ends[2]!.says.some(({ who }) => who === 'Ida')).toBe(false)
  })

  it('has everybody on the hill afterwards, and nobody there when there is no light to look at', () => {
    // 1. Set up: over, with the light and without it
    const over = (went: string): Save => ({ ...didItAll, minute: 21 * 60, bigDays: { [ID]: { year: 1, went } } })

    // 2. Do one thing: see who is up there
    const [lit, dark] = ['lit', 'next-year'].map(went => whoIsIn(village, over(went), 'observatory').map(({ who }) => who))

    // 3. Check: all twenty of them, and otherwise nobody who came for it
    expect([...lit!].sort()).toEqual([...NEIGHBOURS].sort())
    expect(dark!.length).toBeLessThan(3)
  })

  it.each([
    [RATTLING, ['Hilda', 'Cyril', 'Bea']],
    [CREAK, ['Osk', 'Perpetua', 'Jory']],
    [WOBBLING, ['Stan', 'Dot', 'Morwenna']],
  ] as const)('has the three who say %s on the street, once you have finished their village', (scene, visitors) => {
    // 1. Set up: everything at home, and then everything down the line as well
    const both: Save = { ...didItAll, fitted: { ...didItAll.fitted, ...fitted(...downTheLine) }, seen: [...didItAll.seen, scene] }

    // 2. Do one thing: look along the pavement
    const [unfinished, finished] = [didItAll, both].map(save => whoIsIn(village, save, 'street').map(({ who }) => who))

    // 3. Check: not until then, and then all three, each with something to say
    expect(visitors.filter(who => unfinished!.includes(who))).toEqual([])
    expect(visitors.filter(who => finished!.includes(who))).toEqual([...visitors])
    expect(visitors.every(who => talkBigDay(village, both, who)!.says[0]!.words.length > 10)).toBe(true)
  })

  it('counts what works now, and something in eight pieces only once all eight are in', () => {
    // 1. Set up: a shelf, a shelf and one piece of the great gear, and a shelf and the whole of it
    const one = fitted('shelf-brackets')
    const piece = { ...one, 'lens-gear': { ...fitted('lens-gear')['lens-gear']!, pieces: 1 } }

    // 2. Do one thing: count them
    const counts = [one, piece, { ...one, ...fitted('lens-gear') }].map(parts => thingsGoing(village, saveWith({ fitted: parts })))

    // 3. Check: one, one, and two
    expect(counts).toEqual([1, 1, 2])
    expect(Object.keys(setUps[ID]!.ends)).toEqual(Object.keys(bigDayWords[ID]!.ends))
  })
})
