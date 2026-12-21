import type { GameConfig, Topic } from './config'
import { TOPICS } from './config'

// The content import format: people (the suggestion pool), questions with their valid answers, and matchdays. The
// seed files in `@ld/undisclosed-fee-content` use it, and so will the sourcing tool.

export type PersonKind = 'player' | 'manager'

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
  answerType: 'player' | 'manager' | 'any'
  difficulty?: 'easy' | 'medium' | 'hard'
  answers: QuestionAnswer[]
  sources?: string[]
  notes?: string
}

export interface MatchdaySlot {
  slot: number
  questions: string[]
}

export interface ContentBundle {
  people: Person[]
  questions: Question[]
  matchdays: MatchdaySlot[]
}

/** How a person is said in a sentence: a one-word alias ("Tugay", "Shearer"), else the last word of the name. */
export function personShort(person: Pick<Person, 'name' | 'aliases'>): string {
  const single = person.aliases.find(alias => !alias.includes(' '))
  return single ?? person.name.split(' ').at(-1) ?? person.name
}

/** Every problem with a bundle. Empty when it is fit to import. */
export function validateContent(bundle: ContentBundle, config: GameConfig): string[] {
  const problems: string[] = []
  const people = new Map<string, Person>()
  for (const person of bundle.people) {
    if (people.has(person.id))
      problems.push(`person ${person.id} is listed twice`)
    people.set(person.id, person)
    if (!person.name.trim())
      problems.push(`person ${person.id} has no name`)
    if (!(person.fame >= 1 && person.fame <= 100))
      problems.push(`person ${person.id} has fame ${person.fame}, not 1 to 100`)
    if (person.kind !== 'player' && person.kind !== 'manager')
      problems.push(`person ${person.id} has kind ${String(person.kind)}`)
  }
  const questions = new Map<string, Question>()
  for (const question of bundle.questions) {
    if (questions.has(question.id))
      problems.push(`question ${question.id} is listed twice`)
    questions.set(question.id, question)
    if (!(TOPICS as readonly string[]).includes(question.topic))
      problems.push(`question ${question.id} has unknown topic ${question.topic}`)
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
  for (const day of bundle.matchdays) {
    if (day.questions.length !== config.questionsPerDay)
      problems.push(`matchday ${day.slot} has ${day.questions.length} questions, not ${config.questionsPerDay}`)
    for (const id of day.questions) {
      if (!questions.has(id))
        problems.push(`matchday ${day.slot} names unknown question ${id}`)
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
