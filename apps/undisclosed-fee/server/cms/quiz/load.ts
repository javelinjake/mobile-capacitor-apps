import type { GameConfig, PublicPerson, Question } from '@ld/undisclosed-fee-core'
import type { Payload } from 'payload'
import { findAll } from '@ld/backend'
import { parseConfig, slotForDay } from '@ld/undisclosed-fee-core'
import { APIError } from 'payload'
import { edition } from '../edition'

// The config and content every quiz action needs, read once and kept briefly. Content edits in the admin show within
// the cache time; a game already started keeps the questions it started with (`day-results.questionIds`).

export interface LoadedQuiz {
  config: GameConfig
  people: Map<string, PublicPerson>
  /** The suggestion pool as the app gets it, and a version that changes when it does. */
  peopleList: PublicPerson[]
  peopleVersion: string
  questions: Map<string, Question>
  byDay: Map<string, string[]>
  bySlot: Map<number, string[]>
}

const CACHE_MS = 30_000
let cached: { at: number, quiz: LoadedQuiz } | undefined

export function clearQuizCache() {
  cached = undefined
}

interface PersonDoc { personId: string, name: string, aliases?: unknown, kind: string, fame: number, updatedAt: string }
interface QuestionDoc { questionId: string, prompt: string, topic: Question['topic'], answerType: Question['answerType'], difficulty?: Question['difficulty'] | null, answers: unknown }
interface MatchdayDoc { day?: string | null, slot?: number | null, questions: unknown }

const strings = (value: unknown): string[] => Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : []

export async function loadQuiz(payload: Payload, now = Date.now()): Promise<LoadedQuiz> {
  if (cached && now - cached.at < CACHE_MS)
    return cached.quiz
  const all = { depth: 0, overrideAccess: true } as const
  const [global, people, questions, matchdays] = await Promise.all([
    payload.findGlobal({ slug: 'game-config', depth: 0, overrideAccess: true }),
    findAll(payload, { collection: 'people', ...all }),
    findAll(payload, { collection: 'questions', ...all }),
    findAll(payload, { collection: 'matchdays', ...all }),
  ])
  const config = global.config ? parseConfig(global.config, edition()) : edition().config
  const peopleList: PublicPerson[] = (people as unknown as PersonDoc[]).map(doc => ({ id: doc.personId, name: doc.name, aliases: strings(doc.aliases), kind: doc.kind, fame: doc.fame }))
  const latest = (people as unknown as PersonDoc[]).reduce((max, doc) => doc.updatedAt > max ? doc.updatedAt : max, '')
  const quiz: LoadedQuiz = {
    config,
    people: new Map(peopleList.map(person => [person.id, person])),
    peopleList,
    peopleVersion: `${peopleList.length}:${latest}`,
    questions: new Map((questions as unknown as QuestionDoc[]).map(doc => [doc.questionId, {
      id: doc.questionId,
      prompt: doc.prompt,
      topic: doc.topic,
      answerType: doc.answerType,
      difficulty: doc.difficulty ?? undefined,
      answers: Array.isArray(doc.answers) ? doc.answers as Question['answers'] : [],
    }])),
    byDay: new Map(),
    bySlot: new Map(),
  }
  for (const doc of matchdays as unknown as MatchdayDoc[]) {
    if (doc.day)
      quiz.byDay.set(doc.day, strings(doc.questions))
    else if (typeof doc.slot === 'number')
      quiz.bySlot.set(doc.slot, strings(doc.questions))
  }
  cached = { at: now, quiz }
  return quiz
}

/** The day's five: a matchday dated that day, else the rotation slot for the day. */
export function questionsForDay(quiz: LoadedQuiz, day: string): string[] {
  const dated = quiz.byDay.get(day)
  if (dated)
    return dated
  const slots = [...quiz.bySlot.keys()].sort((a, b) => a - b)
  if (slots.length === 0)
    throw new APIError('There is no matchday for today yet.', 503)
  return quiz.bySlot.get(slots[slotForDay(day, slots.length) - 1]!)!
}

export function questionOf(quiz: LoadedQuiz, id: string): Question {
  const question = quiz.questions.get(id)
  if (!question)
    throw new APIError(`Question ${id} is missing from the content.`, 500)
  return question
}
