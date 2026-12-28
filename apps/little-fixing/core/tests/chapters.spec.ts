import type { Chapter, Save } from '../src'
import { describe, expect, it } from 'vitest'
import { aboutWhat, canBegin, chapters, chapterStories, decodeSave, isChapterOver, letterRead, lettersCome, progressOf, scenes, sleep, storySoFar, unread, village, villages } from '../src'
import { checkChapters } from '../src/check'
import { everyRow } from '../src/rules/chapters'
import { arriving } from '../src/rules/villages'
import { afterTheLight, playTheOtherLight } from './other-light-player'
import { everywhere, fitted, saveWith } from './save-with'

const nightAfter = (save: Save) => sleep(village, { ...save, minute: 20 * 60 })
const own = everyRow.at(-1)!

describe('the chapters', () => {
  it('begins and ends every one of the story so far, in order, and none of them needs one that comes later', () => {
    // 1. Set up: what each of them begins and ends with, from the gate to the light
    const story = chapters.filter(({ until }) => until !== undefined)

    // 2. Do one thing: put in the part each one ends with, one after another
    const partsIn = story.map((_, index) => saveWith({ day: 60, open: everywhere, hasTicket: true, seen: ['the-light'], fitted: fitted(...story.slice(0, index).map(({ until }) => until!)) }))

    // 3. Check: each has begun by its turn, is not over, and everything before it is
    partsIn.forEach((save, index) => {
      expect(story.map(chapter => progressOf(village, save, chapter))).toEqual(story.map((_, place) => place < index ? 'over' : place === index ? 'now' : 'to-come'))
    })
  })

  it('has every village down the line on the story page, in the order they open, and none that has no map', () => {
    // 1. Set up: somebody who has been to all of them, at the end of everything at home
    const save = afterTheLight(50, 20, { seen: villages.map(({ id }) => arriving(id)) })

    // 2. Do one thing: read the story page
    const page = storySoFar(village, save)

    // 3. Check: a row in the list for each of them, all of them on the page, and nothing on it without something to say
    expect(everyRow.filter(({ isVillage }) => isVillage).map(({ id }) => id)).toEqual(villages.map(({ id }) => id))
    expect(page.map(({ id }) => id)).toEqual(chapters.map(({ id }) => id))
    expect(page.filter(({ words }) => !words)).toEqual([])
  })

  it('tells you what you have been in, what you are in and what is next, and no more', () => {
    // 1. Set up: the first morning, the harbour, and the end of The Other Light
    const first = saveWith()
    const harbour = saveWith({ hasTicket: true, fitted: fitted('gate-handle', 'tram-lever') })
    const last = playTheOtherLight(afterTheLight(54, 1)).save

    // 2. Do one thing: read the story page in each
    const pages = [first, harbour, last].map(save => storySoFar(village, save).map(({ name, progress }) => `${name}: ${progress}`))

    // 3. Check: one more than you have begun, without its name, until there is nothing more
    expect(pages[0]).toEqual(['The Gate: now', 'Next: to-come'])
    expect(pages[1]).toEqual(['The Gate: over', 'The High Street: over', 'The Harbour: now', 'Next: to-come'])
    expect(pages[2]!.at(-1)).toBe('The Other Light: over')
  })
})

describe('the letter about a new one', () => {
  it('comes once, the next morning, to a village that was finished long before there was such a chapter', () => {
    // 1. Set up: a village somebody finished two years ago, from before there were letters or chapters
    const { letters: _letters, flashes: _flashes, ...old } = afterTheLight(50, 200)
    const read = decodeSave(village, JSON.parse(JSON.stringify(old)))
    if (!read.ok)
      throw new Error(read.detail)

    // 2. Do one thing: open it, and let ten nights go by, reading whatever comes
    let save = read.value
    const came: string[][] = []
    for (let night = 0; night < 10; night++) {
      save = nightAfter(save)
      came.push(unread(save).map(({ id }) => id).filter(id => aboutWhat(id).kind === 'chapter'))
      save = unread(save).reduce((after, { id }) => letterRead(after, id).save, save)
    }

    // 3. Check: one letter about a chapter on the first morning, and never another
    expect(read.value.letters).toEqual([])
    expect(came).toEqual([['chapter:other-light'], ...Array.from({ length: 9 }, () => [])])
  })

  it('leaves out any letter this version of the game knows nothing about', () => {
    // 1. Set up: a village with a letter from a chapter that is not in this version
    const save = afterTheLight(50, 20, { letters: [{ id: 'chapter:the-moon', day: 60 }, { id: 'pigeon:hello', day: 60 }, { id: 'chapter:other-light', day: 57, isRead: true }] })

    // 2. Do one thing: open it
    const read = decodeSave(village, JSON.parse(JSON.stringify(save)))

    // 3. Check: only the one there are words for is left
    expect(read.ok && read.value.letters).toEqual([{ id: 'chapter:other-light', day: 57, isRead: true }])
  })

  it('never leaves more than two waiting, and brings the rest as you read them', () => {
    // 1. Set up: another kind of letter altogether, with five to send at once
    const five = [{ kind: 'pigeon', due: () => ['1', '2', '3', '4', '5'], isKnown: () => true }]
    let save = saveWith()

    // 2. Do one thing: let the post come every morning, reading one letter a day
    const waiting: string[][] = []
    for (let day = 0; day < 6; day++) {
      save = lettersCome(village, save, five)
      waiting.push(unread(save).map(({ id }) => id))
      save = unread(save)[0] ? letterRead(save, unread(save)[0]!.id).save : save
    }

    // 3. Check: two at the most, each of them once, and all five in the end
    expect(waiting).toEqual([['pigeon:1', 'pigeon:2'], ['pigeon:2', 'pigeon:3'], ['pigeon:3', 'pigeon:4'], ['pigeon:4', 'pigeon:5'], ['pigeon:5'], []])
  })
})

describe('what the check says about a chapter', () => {
  const problems = (row: Partial<Chapter>, story = chapterStories['other-light']!) => checkChapters([{ ...own, ...row }], { [row.id ?? own.id]: story }).filter(problem => !problem.startsWith('chapters.json'))

  it('has nothing to say about the ones there are', () => {
    // 1. Set up: nothing but the game as it is
    // 2. Do one thing: check every chapter
    const found = checkChapters()

    // 3. Check: nothing is missing
    expect(found).toEqual([])
  })

  it.each<[string, Partial<Chapter>, RegExp]>([
    ['has no letter, and came with an update', { since: '1.4.0', hasLetter: undefined }, /needs a “hasLetter”/],
    ['has a version nobody could read', { since: 'spring' }, /like 1\.4\.0/],
    ['has no rules', { id: 'the-moon' }, /ownRules/],
    ['goes by a part that is not one', { from: 'moon-rock' }, /moon-rock, which is not a part/],
  ])('says so when one %s', (_, row, expected) => {
    // 1. Set up: The Other Light, with that wrong with it
    // 2. Do one thing: check it
    const found = problems(row)

    // 3. Check: it is in the list, in words
    expect(found.join('\n')).toMatch(expected)
  })

  it('names every job without words, everybody without enough to say, and every scene nobody would know about', () => {
    // 1. Set up: The Other Light, with some of it not written yet
    const story = chapterStories['other-light']!
    const { 'code-wheel': _words, ...parts } = story.parts
    const unwritten = { ...story, letter: undefined, parts, neat: {}, scenes: story.scenes.map(({ leads: _leads, ...scene }) => scene) }

    // 2. Do one thing: check it
    const found = problems({}, unwritten).join('\n')

    // 3. Check: one line for each thing that is missing
    expect(problems({ id: 'the-moon' }).join('\n')).toContain('nothing says when its jobs come round')
    expect(found).toContain('nobody has written the words for code-wheel')
    expect(found).toContain('Merrin has nothing to say about a job done neatly')
    expect(found).toContain('nobody would know that “another-light” was waiting')
  })

  it('has a scene for everything it opens, and all of them are in the game', () => {
    // 1. Set up: the scenes of every chapter
    const theirs = Object.values(chapterStories).flatMap(story => story.scenes)

    // 2. Do one thing: look for them among all the scenes there are
    const missing = theirs.filter(scene => !scenes.includes(scene))

    // 3. Check: none is left out, and the chapter itself begins and ends
    expect(missing).toEqual([])
    expect(canBegin(village, afterTheLight(50, 7), own)).toBe(true)
    expect(isChapterOver(village, afterTheLight(50, 7), own)).toBe(false)
  })
})
