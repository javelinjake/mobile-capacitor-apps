import type { AnswerResponse, NextResponse, Question } from '@ld/undisclosed-fee-core'
import type { Payload } from 'payload'
import type { Session } from './harness'
import { randomUUID } from 'node:crypto'
import { seedContent } from '@ld/undisclosed-fee-content'
import { gameDay, slotForDay } from '@ld/undisclosed-fee-core'

export const MINUTE = 60_000
export const HOUR = 60 * MINUTE
export const DAY = 24 * HOUR

/** A winter day (UK time = UTC) far from any clock change. */
export const BASE = Date.parse('2026-12-02T10:00:00Z')

export const questions = new Map<string, Question>(seedContent.questions.map(q => [q.id, q]))

/** Calls an action as `session` at server time `at`. */
export function act(session: Session, path: string, body: unknown = {}, at?: number) {
  return session.post(`/api${path}`, body, {
    headers: { 'idempotency-key': randomUUID(), ...(at === undefined ? {} : { 'x-debug-now': String(at) }) },
  })
}

/** The seed rotation's question ids for the game day of `at`, as the api picks them. */
export function questionIdsFor(at: number): string[] {
  const slots = [...seedContent.matchdays].sort((a, b) => a.slot - b.slot)
  return slots[slotForDay(gameDay(at), slots.length) - 1]!.questions
}

/** The questions the seed rotation serves on the day of `at`. */
export function dayQuestions(at: number): Question[] {
  return questionIdsFor(at).map(id => questions.get(id)!)
}

/** A person who is a valid answer to the question, picked by rarity: 0 the most common, -1 the rarest. */
export function validPerson(question: Question, which = 0): string {
  const sorted = [...question.answers].sort((a, b) => b.share - a.share)
  return (which < 0 ? sorted.at(which) : sorted[which])!.person
}

/** Someone on file who is not a valid answer. */
export function wrongPerson(question: Question): string {
  const valid = new Set(question.answers.map(a => a.person))
  return seedContent.people.find(p => !valid.has(p.id))!.id
}

/** Plays the whole five from `at`, each answer `secondsEach` after its question, with the people `pick` returns. */
export async function playDay(session: Session, at: number, pick: (question: Question, index: number) => string | null, secondsEach = 5): Promise<{ answers: AnswerResponse[], end: number }> {
  const answers: AnswerResponse[] = []
  const list = dayQuestions(at)
  let clock = at
  for (let index = 0; index < 5; index++) {
    const next = await act(session, '/quiz/next', {}, clock)
    if (next.status !== 200)
      throw new Error(`next failed: ${next.status} ${JSON.stringify(next.json)}`)
    const served = next.json as NextResponse
    clock += secondsEach * 1000
    const answer = await act(session, '/quiz/answer', { day: served.day, index: served.question.index, personId: pick(list[index]!, index) }, clock)
    if (answer.status !== 200)
      throw new Error(`answer failed: ${answer.status} ${JSON.stringify(answer.json)}`)
    answers.push(answer.json as AnswerResponse)
    clock += 1000
  }
  return { answers, end: clock }
}

export function dayOf(at: number): string {
  return new Date(at).toISOString().slice(0, 10)
}

export async function setName(session: Session, name: string) {
  const response = await act(session, '/profile/update', { name })
  if (response.status !== 200)
    throw new Error(`name failed: ${response.status} ${JSON.stringify(response.json)}`)
}

export type { Payload }
