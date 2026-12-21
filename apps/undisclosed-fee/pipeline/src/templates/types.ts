import type { Topic } from '@ld/undisclosed-fee-core'
import type { Fact, Facts, Thing } from './facts'

/** What a question asks for: one of the sport's answer kinds (`SportPack.answerKinds`), such as `player` or `club`. */
export type AnswerKind = string

export type SlotValues = Record<string, string | number>

/**
 * What fills one blank in a prompt: things of a kind with at least some fame (which the sport's `slotChoices` may
 * narrow), or a fixed set of values such as years. A kind that is an answer kind (`manager`) means its entities.
 */
export type Slot
  = | { kind: string, minFame: number }
    | { kind: string, values: number[] }

export interface Answer {
  entityId: string
  /** The facts that make this answer right, all of them needed. */
  factIds: number[]
  listId?: string
  /** 1 to 5 from the data, when it carries a signal. */
  relevance?: number
}

export interface Template {
  id: string
  answerKind: AnswerKind
  slots: Record<string, Slot>
  /** Slots whose order means nothing: "A and B" is "B and A". */
  unordered?: string[]
  allow?: (values: SlotValues, facts: Facts) => boolean
  prompt: (values: SlotValues, facts: Facts) => string
  topic: (values: SlotValues, answers: Answer[], facts: Facts) => Topic
  answers: (facts: Facts, values: SlotValues) => Answer[]
  notes: string
  /** Why every question of this template needs a person's eye, if it does. */
  alwaysReview?: string
  listBased?: boolean
  /** Read off one page that names everyone, so anyone left out is plainly missing (and a duplicate waiting holds it). */
  completeList?: boolean
  /** More answers than this sends it to a person as a long list. */
  longList?: number
  /** The id of a hand-kept list that asks the same, if one does: once a person has checked it, the list is asked instead. */
  replacedBy?: (values: SlotValues, facts: Facts) => string | null
}

/** A list template: each list of its kind is one question, its members the answers. */
export interface ListTemplate {
  answerKind: AnswerKind
  prompt: (subject: string) => string
}

/** A list as the database keeps it, after the rebuild loaded its file. */
export interface StoredList {
  id: string
  title: string
  templateId: string
  subject: string
  topic: Topic
  sourceUrl: string
  notes: string | null
  checkedOn: string | null
}

export const thingFor = (values: SlotValues, key: string, facts: Facts): Thing => facts.get(String(values[key]))

/** Strength of a tie as a fan feels it: appearances, else years at about thirty a season. */
export function strength(facts: Fact[]): number | null {
  let total: number | null = null
  for (const fact of facts) {
    const apps = fact.qualifiers.appearances
    const years = fact.start !== null && fact.end !== null ? Math.max(1, fact.end - fact.start) : null
    const value = typeof apps === 'number' ? apps : years === null ? null : years * 30
    if (value !== null)
      total = (total ?? 0) + value
  }
  return total
}

export function relevanceFrom(value: number | null): number {
  if (value === null)
    return 2
  return value >= 200 ? 5 : value >= 100 ? 4 : value >= 40 ? 3 : value >= 10 ? 2 : 1
}

/** A spell counts unless the data says the person never played in it. */
export const played = (fact: Fact) => fact.qualifiers.appearances !== 0

export function bySubject(facts: Fact[]): Map<string, Fact[]> {
  const out = new Map<string, Fact[]>()
  for (const fact of facts)
    out.set(fact.subject, [...out.get(fact.subject) ?? [], fact])
  return out
}

export const factIds = (facts: Fact[]) => facts.map(f => f.id)
