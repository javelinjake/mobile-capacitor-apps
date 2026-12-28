import type { RoomId } from '../places/types'
import type { Chapter } from '../rules/chapters'
import type { ChapterStory } from '../story/chapters'
import type { Said } from './words'
import { ROOM_OF } from '../places/people'
import { rooms } from '../places/rooms'
import { chapterTurns } from '../rules/chapter-jobs'
import { chapters, everyRow, FIRST_VERSION, ownRules } from '../rules/chapters'
import { everyPart } from '../rules/items'
import { village } from '../rules/village'
import { isVillage, villages } from '../rules/villages'
import { isSpot } from '../simulate/walks'
import { chapterStories, chapterWords, gapWords, letterWords, messageWords, MORE_TO_COME, SPRAY } from '../story'
import { idle } from '../story/people'

/** What a chapter still needs, in plain words: everything the rules, the maps and the story have to know about it. */

/** Fine from the day you meet them. */
const IDLE_LINES = 3
/** Where the story so far keeps its words, for the ones that have no story of their own. */
const isPartOfTheStorySoFar = ({ from, until }: Chapter) => from !== undefined || until !== undefined

const numbers = (version: string) => version.split('.').map(Number)
const isVersion = (version: string) => /^\d+\.\d+\.\d+$/.test(version)
function isOlder(one: string, other: string): boolean {
  const [these, those] = [numbers(one), numbers(other)]
  const place = these.findIndex((number, index) => number !== those[index])
  return place >= 0 && these[place]! < those[place]!
}

export function checkChapters(rows: readonly Chapter[] = everyRow, stories: Record<string, ChapterStory> = chapterStories): string[] {
  const ids = rows.map(({ id }) => id)
  return [
    ...rows.filter(({ id }, index) => ids.indexOf(id) !== index).map(({ id }) => `chapters.json has “${id}” in it twice`),
    ...villages.filter(({ id }) => !ids.includes(id)).map(({ id }) => `chapters.json has no row for “${id}”, which is in villages.json`),
    ...Object.keys(stories).filter(id => !ids.includes(id)).map(id => `“${id}” has words in story/chapters, and no row in chapters.json`),
    ...rows.flatMap((row, index) => [
      ...theRow(row),
      ...index > 0 && isOlder(row.since, rows[index - 1]!.since) && !row.isVillage ? ['it came out before the one above it, so it goes higher up'] : [],
      ...row.isVillage && !isVillage(row.id) ? [] : [...theWords(row, stories[row.id]), ...stories[row.id] ? theStory(row.id, stories[row.id]!) : []],
    ].map(problem => `The chapter “${row.id}”: ${problem}`)),
  ]
}

function theRow(row: Chapter): string[] {
  const { id, since, from, until, isVillage: isOne, hasLetter } = row
  const isPart = (part: string | undefined) => part === undefined || village.parts.some(one => one.id === part)
  const hasRules = Object.hasOwn(ownRules, id)
  return [
    ...isVersion(since) ? [] : [`“since” should be the version it comes out in, like 1.4.0, and it is “${since}”`],
    ...isVersion(since) && since !== FIRST_VERSION && !hasLetter ? ['it came with an update, so it needs a “hasLetter” and a letter: nobody would know it was there'] : [],
    ...[from, until].filter(part => !isPart(part)).map(part => `it goes by ${part}, which is not a part`),
    ...isOne || isPartOfTheStorySoFar(row) || hasRules ? [] : ['nothing says when it can begin and when it is over: a line in “ownRules” in rules/chapters.ts'],
  ]
}

function theWords(row: Chapter, story: ChapterStory | undefined): string[] {
  const { id, hasLetter, isVillage: isOne } = row
  const words = chapterWords(id)
  const letter = letterWords(`chapter:${id}`) ?? story?.letter
  return [
    ...words ? (['name', 'before', 'during', 'after'] as const).filter(line => words[line].trim() === '').map(line => `the story page has nothing to say for “${line}”`) : ['nobody has written what the story page says about it'],
    ...hasLetter && !letter ? ['it has a letter, and nobody has written it'] : [],
    ...!hasLetter && letter ? ['there are words for a letter, and no “hasLetter”, so it never comes'] : [],
    ...isOne || isPartOfTheStorySoFar(row) || story ? [] : [`there is no story for it: a folder in story/chapters, and a line in its index`],
  ]
}

/** The jobs are every part of the set by its own name. */
function theStory(id: string, { parts, people, neat, scenes, finale }: ChapterStory): string[] {
  const jobs = everyPart(village).filter(({ set }) => set === id)
  const beside = (part: string) => rooms[ROOM_OF[part]!].spots[`by-${part}`]
  const mapped = jobs.filter(part => ROOM_OF[part.id])
  const newcomers = Object.keys(people) as (keyof typeof idle)[]
  const castOf = scenes.flatMap(({ id: scene, rooms: where = [], cast = [] }) => cast.map((who, place) => ({ who, room: where[0], spot: place === 0 ? `scene-${scene}` : `scene-${scene}-${place + 1}` })))
  return [
    ...Object.hasOwn(chapterTurns, id) ? [] : ['nothing says when its jobs come round, so people would ask for them on the first morning: a line in “chapterTurns” in rules/chapter-jobs.ts'],
    ...jobs.length > 0 ? [] : [`it has no jobs: rules/parts/${id}.json, with “set” as “${id}”`],
    ...jobs.filter(part => !parts[part.id]).map(part => `nobody has written the words for ${part.id}`),
    ...Object.keys(parts).filter(part => !jobs.some(job => job.id === part)).map(part => `${part} has words, and is not in rules/parts/${id}.json`),
    ...jobs.filter(part => !ROOM_OF[part.id]).map(part => `${part.id} is not on any map`),
    ...mapped.filter(part => !beside(part.id)).map(part => `nobody has anywhere to stand to watch ${part.id} go in: a spot called “by-${part.id}” in ${ROOM_OF[part.id]}`),
    ...jobs.filter(({ area, id: part }) => !isSpot(area, `part-${part}`)).map(part => `simulate/distances.json does not say where part-${part.id} is`),
    ...newcomers.filter(who => idle[who].filter(({ when }) => !when).length < IDLE_LINES).map(who => `${who} needs at least ${IDLE_LINES} things to say that are true on any day`),
    ...newcomers.filter(who => !neat[who]?.length).map(who => `${who} has nothing to say about a job done neatly`),
    ...scenes.length > 0 ? [] : ['nothing happens in it: there are no scenes'],
    ...scenes.filter(({ leads, asks, with: whom }) => !leads && !asks && !whom).map(({ id: scene }) => `nobody would know that “${scene}” was waiting: it needs a “leads”`),
    ...castOf.filter(({ room, spot }) => room && !rooms[room as RoomId].spots[spot]).map(({ who, room, spot }) => `${who} has nowhere to stand in ${room}: a spot called “${spot}”`),
    ...finale && !scenes.some(({ opens }) => opens?.kind === 'finale') ? ['it has a last scene over pictures, and nothing opens it'] : [],
  ]
}

/** Everything there is to read in one, that is not in `partWords`, `idle` or `scenes` with the rest. */
export function inTheChapters(): Said[] {
  const each = (from: string, words: readonly string[]): Said[] => words.map(one => ({ from, words: one }))
  return [
    ...each('the story page', [MORE_TO_COME]),
    ...chapters.flatMap(({ id }) => each(id, Object.values(chapterWords(id) ?? {}))),
    ...Object.entries(chapterStories).flatMap(([id, { letter, finale = [] }]) => [...each(id, letter ? [letter.about, ...letter.says] : []), ...each(id, finale.map(({ words }) => words))]),
    ...each('other-light', [SPRAY]),
    ...Object.entries(gapWords).flatMap(([letter, { asks, wrong, right }]) => each(`the letter ${letter}`, [asks, ...right ? [right] : [], ...Object.values(wrong)])),
    ...Object.entries(messageWords).flatMap(([id, { read, answers }]) => each(id, [read, ...answers.flatMap(({ words, reply, after }) => [words, reply, after])])),
  ]
}
