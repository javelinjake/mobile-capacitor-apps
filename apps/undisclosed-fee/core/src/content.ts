import type { GameConfig, Topic } from './config'
import type { Edition, EditionRole } from './edition'
import { ANY_ROLE, roleIds, topicIds } from './edition'

// The content import format: people (the suggestion pool), questions with their valid answers, and matchdays. The
// seed files in `@ld/undisclosed-fee-content` use it, and so will the sourcing tool.

/** One of the edition's roles (`Edition.roles`): a player, a manager, a coach. */
export type PersonKind = string

export interface Person {
  id: string
  name: string
  aliases: string[]
  kind: PersonKind
  /** 1 to 100: how well known. Suggestions show the best known first. */
  fame: number
}

/** What the app gets about a person: everything except which questions they answer. */
export type PublicPerson = Person

export interface QuestionAnswer {
  person: string
  /** Share of players expected to give this answer, 0 to 1. Sets the fee. */
  share: number
}

export interface Question {
  id: string
  prompt: string
  topic: Topic
  /** The role the answer must have, or `any`. */
  answerType: string
  difficulty?: 'easy' | 'medium' | 'hard'
  answers: QuestionAnswer[]
  sources?: string[]
  notes?: string
}

/** A day's five: either a place in the rotation that repeats, or a date of its own. */
export interface MatchdaySlot {
  slot?: number
  /** YYYY-MM-DD (UK): played on this day only. */
  day?: string
  questions: string[]
}

export interface ContentBundle {
  people: Person[]
  questions: Question[]
  matchdays: MatchdaySlot[]
}

/**
 * How a person is said in a sentence: a one-word alias ("Tugay", "Shearer"), else the surname ("Shearer",
 * "van der Merwe", "Piquet" for "Nelson Piquet Jr."). A role
 * marked `sayWhole` is said by its first alias, else its whole name ("Red Bull", "Monza").
 */
export function personShort(person: Pick<Person, 'name' | 'aliases'> & { kind?: string }, roles: ReadonlyArray<Pick<EditionRole, 'id' | 'sayWhole'>> = []): string {
  if (roles.some(role => role.id === person.kind && role.sayWhole))
    return person.aliases[0] ?? person.name
  const single = person.aliases.find(alias => !alias.includes(' '))
  return single ?? surname(person.name)
}

/**
 * How each of these people is said beside the others, for one question's answers on a league screen: their short name,
 * unless two different people would be said the same way ("Smith" and "Smith"), when those are said in full.
 */
export function sayNames<P extends Pick<Person, 'name' | 'aliases'> & { kind?: string }>(people: ReadonlyMap<string, P>, ids: ReadonlyArray<string | null | undefined>, roles: ReadonlyArray<Pick<EditionRole, 'id' | 'sayWhole'>> = []): Map<string, string> {
  const unique = [...new Set(ids.filter((id): id is string => !!id && people.has(id)))]
  const shorts = new Map(unique.map(id => [id, personShort(people.get(id)!, roles)]))
  const said = new Map<string, number>()
  for (const short of shorts.values())
    said.set(short.toLowerCase(), (said.get(short.toLowerCase()) ?? 0) + 1)
  return new Map(unique.map((id) => {
    const short = shorts.get(id)!
    return [id, said.get(short.toLowerCase())! > 1 ? people.get(id)!.name : short]
  }))
}

const PARTICLES = new Set(['de', 'da', 'di', 'del', 'della', 'des', 'du', 'dos', 'das', 'la', 'le', 'van', 'von', 'der', 'den', 'ter', 'zu'])
const SUFFIXES = /^(?:Jr\.?|Sr\.?|II|III|IV)$/

/** The last word of a name with its lowercase particles ("de Klerk", "van der Merwe"), skipping "Jr." and the like. */
function surname(name: string): string {
  const words = name.trim().split(/\s+/)
  if (words.length > 1 && SUFFIXES.test(words.at(-1)!))
    words.pop()
  let start = words.length - 1
  while (start > 1 && PARTICLES.has(words[start - 1]!))
    start--
  return words.slice(start).join(' ') || name
}

/** A real date written YYYY-MM-DD. */
function isDay(day: string): boolean {
  const at = Date.parse(`${day}T00:00:00Z`)
  return /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(at) && new Date(at).toISOString().startsWith(day)
}

/** Every problem with a bundle. Empty when it is fit to import into this edition. */
export function validateContent(bundle: ContentBundle, edition: Edition, config: GameConfig = edition.config): string[] {
  const problems: string[] = []
  const roles = roleIds(edition)
  const topics = topicIds(edition)
  const people = new Map<string, Person>()
  for (const person of bundle.people) {
    if (people.has(person.id))
      problems.push(`person ${person.id} is listed twice`)
    people.set(person.id, person)
    if (!person.name.trim())
      problems.push(`person ${person.id} has no name`)
    if (!(person.fame >= 1 && person.fame <= 100))
      problems.push(`person ${person.id} has fame ${person.fame}, not 1 to 100`)
    if (!roles.includes(person.kind))
      problems.push(`person ${person.id} has kind ${String(person.kind)}`)
  }
  const questions = new Map<string, Question>()
  for (const question of bundle.questions) {
    if (questions.has(question.id))
      problems.push(`question ${question.id} is listed twice`)
    questions.set(question.id, question)
    if (!topics.includes(question.topic))
      problems.push(`question ${question.id} has unknown topic ${question.topic}`)
    if (question.answerType !== ANY_ROLE && !roles.includes(question.answerType))
      problems.push(`question ${question.id} asks for unknown kind ${String(question.answerType)}`)
    if (question.answers.length === 0)
      problems.push(`question ${question.id} has no answers`)
    const seen = new Set<string>()
    let total = 0
    for (const answer of question.answers) {
      if (!people.has(answer.person))
        problems.push(`question ${question.id} names unknown person ${answer.person}`)
      if (seen.has(answer.person))
        problems.push(`question ${question.id} lists ${answer.person} twice`)
      seen.add(answer.person)
      if (!(answer.share > 0 && answer.share < 1))
        problems.push(`question ${question.id}: share for ${answer.person} must be between 0 and 1`)
      total += answer.share
    }
    if (total > 1)
      problems.push(`question ${question.id}: shares add up to more than 1`)
  }
  const used = new Set<string>()
  const days = new Set<string>()
  for (const day of bundle.matchdays) {
    const name = day.day ?? day.slot
    if ((day.day === undefined) === (day.slot === undefined))
      problems.push(`matchday ${name} needs a day or a rotation slot, and not both`)
    if (day.day !== undefined && !isDay(day.day))
      problems.push(`matchday ${name} is not a date`)
    const key = day.day ?? `slot ${day.slot}`
    if (days.has(key))
      problems.push(`matchday ${name} is listed twice`)
    days.add(key)
    if (day.questions.length !== config.questionsPerDay)
      problems.push(`matchday ${name} has ${day.questions.length} questions, not ${config.questionsPerDay}`)
    for (const id of day.questions) {
      if (!questions.has(id))
        problems.push(`matchday ${name} names unknown question ${id}`)
      if (used.has(id))
        problems.push(`question ${id} is used on more than one matchday`)
      used.add(id)
    }
  }
  return problems
}

/** The valid answers of a question as person id to share. */
export function validShares(question: Pick<Question, 'answers'>): Map<string, number> {
  return new Map(question.answers.map(answer => [answer.person, answer.share]))
}
