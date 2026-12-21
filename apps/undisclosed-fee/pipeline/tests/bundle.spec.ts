import type { ContentBundle } from '@ld/undisclosed-fee-core'
import type { FullContext } from '../src/context'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { memoryDb } from '@ld/ingest/testing'
import { validateContent } from '@ld/undisclosed-fee-core'
import { rugby } from '@ld/undisclosed-fee-core/editions/rugby'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { bundlePack } from '../src/bundle'
import { createContext, migrateAll } from '../src/context'
import { editQuestion, pinShare } from '../src/review/edit'
import { exportContent } from '../src/steps/export'
import { answersWhere, questionsWhere } from '../src/steps/questions'
import { run } from '../src/steps/run'
import { schedule } from '../src/steps/schedule'

// A sport made from a content bundle: its questions come in as a person's, and come out of the export as they went in.

const people = Array.from({ length: 12 }, (_, i) => ({ id: `p${i}`, name: `Player ${String.fromCharCode(65 + i)}`, aliases: [], kind: i === 11 ? 'coach' : 'player', fame: 90 - i * 5 }))
const topics = rugby.topics.map(t => t.id)
const SEED: ContentBundle = {
  people,
  questions: Array.from({ length: 5 }, (_, n) => ({
    id: `q${n}`,
    prompt: `Name player number ${n}`,
    topic: topics[n % topics.length]!,
    answerType: n === 4 ? 'any' : 'player',
    difficulty: (['easy', 'medium', 'hard'] as const)[n % 3],
    answers: people.slice(0, 11).map((p, i) => ({ person: p.id, share: i === 0 ? 0.3 : 0.04 })),
    sources: ['https://example.com/list'],
  })),
  matchdays: [{ slot: 1, questions: ['q0', 'q1', 'q2', 'q3', 'q4'] }],
}

describe('a sport made from a content bundle', () => {
  let ctx: FullContext
  const out = mkdtempSync(join(tmpdir(), 'fee-bundle-'))
  const pack = bundlePack({ edition: rugby, seed: SEED, dirs: { data: out, out, lists: join(out, 'lists') }, api: '@ld/api-test' })

  beforeAll(async () => {
    const db = memoryDb()
    await migrateAll(db)
    ctx = await createContext({ pack, db, env: {}, log: () => {}, ai: false })
    await run(ctx, { scope: { name: 'all' }, lists: [] })
  })
  afterAll(() => ctx.db.close())

  it('loads its questions approved, a person\'s, with the bundle\'s shares pinned', async () => {
    const questions = await questionsWhere(ctx.db)
    expect(questions.map(q => [q.id, q.status, q.decidedBy, q.answerKind])).toEqual(SEED.questions.map(q => [q.id, 'approved', 'review', q.answerType]))
    const answers = (await answersWhere(ctx.db)).get('q0')!
    expect(answers).toHaveLength(11)
    expect(answers.every(a => a.manual && a.verified)).toBe(true)
    expect(answers.reduce((sum, a) => sum + a.share!, 0)).toBeCloseTo(0.7)
  })

  it('keeps a change made in Studio when it runs again', async () => {
    await editQuestion(ctx, 'q1', { prompt: 'Name player number one, again' })
    const [first] = (await answersWhere(ctx.db, 'q.id = $1', ['q1'])).get('q1')!
    await pinShare(ctx, 'q1', first!.entityId, 0.25)
    await run(ctx, { scope: { name: 'all' }, lists: [] })
    const [q1] = await questionsWhere(ctx.db, 'q.id = $1', ['q1'])
    expect(q1!.prompt).toBe('Name player number one, again')
    expect((await answersWhere(ctx.db, 'q.id = $1', ['q1'])).get('q1')!.find(a => a.entityId === first!.entityId)!.share).toBe(0.25)
  })

  it('schedules and exports what the game takes, with the people and shares it was given', async () => {
    await schedule(ctx, { days: 1, today: '2030-01-01' })
    await exportContent(ctx, { out, seed: SEED })
    const bundle: ContentBundle = {
      people: JSON.parse(readFileSync(join(out, 'people.json'), 'utf8')).people,
      questions: JSON.parse(readFileSync(join(out, 'questions.json'), 'utf8')).questions,
      matchdays: JSON.parse(readFileSync(join(out, 'matchdays.json'), 'utf8')).matchdays,
    }
    expect(validateContent(bundle, rugby)).toEqual([])
    expect(bundle.people).toEqual(SEED.people)
    expect(bundle.matchdays).toHaveLength(1)
    const q0 = bundle.questions.find(q => q.id === 'q0')!
    expect(q0).toMatchObject({ answerType: 'player', difficulty: 'easy', sources: ['https://example.com/list'] })
    expect(q0.answers.map(a => [a.person, a.share]).sort()).toEqual(SEED.questions[0]!.answers.map(a => [a.person, a.share]).sort())
  })
})
