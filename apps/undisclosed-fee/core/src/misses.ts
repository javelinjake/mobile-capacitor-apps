import type { GameConfig } from './config'
import type { Person, Question } from './content'
import type { EditionRole } from './edition'
import type { PanicReason } from './play'
import { createRng } from '@ld/utils/random/rng'
import { ANY_ROLE, aRole } from './edition'

// What kind of £50m miss a panic buy was, and the joke that goes with it. The kind comes from the content (who was
// picked, what the question asked for, the day's other questions); the words come from `config.misses`, so new
// jokes are a config change. The line is picked from a key that is the same for everyone (day, player, question), so
// every mate in a league sees the same joke.

export const MISS_KINDS = ['late', 'intern', 'wrong-job', 'wrong-question', 'big-name', 'flop', 'joint-bid'] as const
/**
 * `late`: out of time. `intern`: skipped, and let the intern sign anyone. `wrong-job`: the wrong role for the question (a manager
 * where it asked for a player).
 * `wrong-question`: a valid answer to another of the day's questions. `big-name`: a famous name, wrong.
 * `flop`: any other wrong answer. `joint-bid`: league mates made the same wrong pick (reveal only).
 */
export type MissKind = (typeof MISS_KINDS)[number]

export interface MissCopy {
  /** A word or two for a grid cell. */
  tag: string
  /**
   * One is picked per miss. `{question}`: the other question ("question 3"). `{mates}`: the mates' names.
   * `{picked}` and `{wanted}`: "a manager", "a player".
   */
  lines: string[]
}

export interface MissView {
  kind: MissKind
  tag: string
  line: string
}

export interface MissInput {
  panic: PanicReason | null
  /** Who was picked. */
  person?: Pick<Person, 'id' | 'kind' | 'fame'> | null
  question?: Pick<Question, 'answerType'> | null
  /**
   * The day's other questions that may be named to this viewer: ones the player has already answered, or all of
   * them once the day is over for the viewer. Never a question still to come, or the line would give an answer away.
   */
  namedQuestions?: ReadonlyArray<{ index: number, question: Pick<Question, 'answers'> }>
  config: GameConfig
  /** The edition's roles, to say `{picked}` and `{wanted}` ("a team boss"). Without them the role id is said. */
  roles?: ReadonlyArray<Pick<EditionRole, 'id' | 'singular'>>
}

/** `picked` and `wanted` are role ids; `missView` says them with the edition's words. */
export interface MissVars { question?: number, mates?: string, picked?: string, wanted?: string }

/** The kind of miss, or null for a signing that is not one. `vars.question` is 0-based. */
export function missKind(input: MissInput): { kind: Exclude<MissKind, 'joint-bid'>, vars: MissVars } | null {
  const { panic, person, question, namedQuestions = [], config } = input
  if (panic === null)
    return null
  if (panic === 'skip')
    return { kind: 'intern', vars: {} }
  if (panic === 'timeout' || !person)
    return { kind: 'late', vars: {} }
  if (question && question.answerType !== ANY_ROLE && person.kind !== question.answerType)
    return { kind: 'wrong-job', vars: { picked: person.kind, wanted: question.answerType } }
  const other = namedQuestions.find(entry => entry.question.answers.some(answer => answer.person === person.id))
  if (other)
    return { kind: 'wrong-question', vars: { question: other.index } }
  if (person.fame >= config.misses.bigNameFame)
    return { kind: 'big-name', vars: {} }
  return { kind: 'flop', vars: {} }
}

/** The tag and one of the lines for a miss. `key` picks the line: the same key always gets the same line. */
export function missView(kind: MissKind, key: string, config: GameConfig, vars: MissVars = {}, roles: ReadonlyArray<Pick<EditionRole, 'id' | 'singular'>> = []): MissView {
  const someone = (role?: string) => (role ? aRole(roles, role) : 'someone else')
  const copy = config.misses.copy[kind]
  const line = createRng(`miss:${kind}:${key}`).pick(copy.lines)
  return {
    kind,
    tag: copy.tag,
    line: line
      .replaceAll('{question}', vars.question === undefined ? 'another question' : `question ${vars.question + 1}`)
      .replaceAll('{mates}', vars.mates ?? 'a mate')
      .replaceAll('{picked}', someone(vars.picked))
      .replaceAll('{wanted}', someone(vars.wanted)),
  }
}

/** `missKind` then `missView`, for a signing. Null when it was not a miss. */
export function describeMiss(input: MissInput & { key: string }): MissView | null {
  const found = missKind(input)
  return found ? missView(found.kind, input.key, input.config, found.vars, input.roles) : null
}

/** The same key from every server and the mock: one joke per player per question per day. */
export function missKey(day: string, userId: string, index: number): string {
  return `${day}:${userId}:${index}`
}

/** Checks `config.misses`, for `parseConfig`. */
export function missConfigProblems(config: GameConfig): string[] {
  const problems: string[] = []
  const misses = config.misses
  if (!misses || typeof misses !== 'object')
    return ['misses must be set']
  if (!(misses.bigNameFame >= 1 && misses.bigNameFame <= 100))
    problems.push('misses.bigNameFame must be 1 to 100')
  for (const kind of MISS_KINDS) {
    const copy = misses.copy?.[kind]
    if (!copy?.tag?.trim() || !Array.isArray(copy.lines) || copy.lines.length === 0 || copy.lines.some(line => typeof line !== 'string' || !line.trim()))
      problems.push(`misses.copy.${kind} needs a tag and at least one line`)
    else if (copy.tag.length > 10)
      problems.push(`misses.copy.${kind}.tag must fit a grid cell (10 letters at most)`)
  }
  return problems
}

/**
 * In a league's reveal: members who made the same wrong pick on one question. Each one maps to the other members'
 * names, for a `joint-bid` miss. Out-of-time misses never count: nobody picked anyone.
 */
export function jointBids(picks: ReadonlyArray<{ userId: string, name: string, personId: string | null, panic: PanicReason | null }>): Map<string, string[]> {
  const byPerson = new Map<string, Array<{ userId: string, name: string }>>()
  for (const pick of picks) {
    if (pick.panic !== 'wrong' || !pick.personId)
      continue
    byPerson.set(pick.personId, [...(byPerson.get(pick.personId) ?? []), pick])
  }
  const result = new Map<string, string[]>()
  for (const group of byPerson.values()) {
    if (group.length < 2)
      continue
    for (const member of group)
      result.set(member.userId, group.filter(other => other.userId !== member.userId).map(other => other.name))
  }
  return result
}
