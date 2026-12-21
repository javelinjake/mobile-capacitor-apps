import type { Studio } from '../src/review/api'
import type { Exported, Preflight } from '../src/review/exporting'
import type { Calendar, DayQuestion } from '../src/review/matchdays'
import type { QuestionRow } from '../src/steps/questions'
import { existsSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import config from '../src/packs/football/config'
import { route } from '../src/review/api'
import { Jobs } from '../src/review/jobs'
import { dayProblems } from '../src/review/matchdays'
import { undo } from '../src/review/undo'
import { run } from '../src/steps/run'
import { pickDay } from '../src/steps/schedule'
import { LIST, SCOPE, SEED, worldContext } from './world'

const question = (id: string, extra: Partial<QuestionRow> = {}): QuestionRow => ({ id, templateId: 't', slotValues: {}, slotEntities: [`club-${id}`], prompt: `Q${id}`, topic: ['england', 'managers', 'cult-heroes'][Number(id) % 3]!, answerKind: 'player', difficulty: 'easy', status: 'approved', decidedBy: null, listBased: false, flags: [], sources: [], notes: null, ...extra })
const pool = Array.from({ length: 30 }, (_, i) => question(String(i)))
const rules = config.schedule
const names = new Map([['club-1', 'Northtown']])

describe('the rules for a day', () => {
  it('finds nothing wrong with a day the scheduler picked', () => {
    const day = pickDay('2030-01-02', pool, [], rules)!
    expect(dayProblems('2030-01-02', day, [], rules, names, ['player'])).toEqual([])
  })

  it('says in words what a hand-made day breaks', () => {
    const day = [question('1'), question('4', { slotEntities: ['club-1'] }), question('7', { status: 'flagged' }), question('10', { answerKind: 'club' })]
    const near = [{ day: '2030-01-01', questions: [question('99', { slotEntities: ['club-1'] })] }]
    expect(dayProblems('2030-01-02', day, near, rules, names, ['player'])).toEqual([
      'A matchday has 5 questions; this one has 4.',
      'It covers 1 topic; a matchday needs 3.',
      'Northtown is in 2 of its questions.',
      `Northtown is also on 2030-01-01, under ${rules.cooldownDays} days away.`,
      '"Q7" is flagged, not approved.',
      '"Q10" has club answers, which the game does not take yet.',
    ])
  })
})

const TOPICS = ['england', 'managers', 'cult-heroes']

/** Copies of an approved question under other topics and clubs, so the small made-up world can fill a matchday. */
async function morePool(studio: Studio, n: number): Promise<void> {
  const db = studio.ctx.db
  const [source] = await db.query<{ id: string }>(`select id from pipeline.questions where status = 'approved' and answer_kind = 'player' order by id limit 1`)
  const columns = async (table: string) => (await db.query<{ name: string }>(`select column_name as name from information_schema.columns where table_schema = 'pipeline' and table_name = $1`, [table])).map(c => c.name)
  const questionCols = (await columns('questions')).filter(c => !['id', 'topic', 'slot_entities', 'prompt', 'slot_values'].includes(c))
  const answerCols = (await columns('question_answers')).filter(c => !['question_id', 'id'].includes(c))
  for (let i = 0; i < n; i++) {
    const id = `copy-${i}`
    await db.query(`insert into pipeline.questions (id, topic, slot_entities, prompt, slot_values, ${questionCols.join(', ')}) select $2, $3, array[$4], $5, jsonb_build_object('copy', $2::text), ${questionCols.join(', ')} from pipeline.questions where id = $1`, [source!.id, id, TOPICS[i % 3], `club-copy-${i}`, `Copy ${i}`])
    await db.query(`insert into pipeline.question_answers (question_id, ${answerCols.join(', ')}) select $2, ${answerCols.join(', ')} from pipeline.question_answers where question_id = $1`, [source!.id, id])
  }
}

describe('matchdays and export in Studio', () => {
  let studio: Studio
  let out: string
  const call = async <T>(method: string, path: string, body?: unknown) => {
    const [pathname, search] = path.split('?')
    const answer = await route(studio, { method, path: pathname!, query: new URLSearchParams(search), body })
    if (answer.status !== 200)
      throw new Error(`${answer.status} ${(answer.body as { error: string }).error}`)
    return answer.body as T
  }
  beforeAll(async () => {
    const ctx = await worldContext()
    await run(ctx, { scope: SCOPE, lists: [LIST] })
    out = mkdtempSync(join(tmpdir(), 'export-'))
    studio = { ctx, jobs: new Jobs(), today: () => '2029-12-31', seed: SEED, exportDir: out }
    await morePool(studio, 12)
  })
  afterAll(() => studio.ctx.db.close())

  it('fills days that break no rule, and undo takes them off again', async () => {
    const empty = await call<Calendar>('GET', '/matchdays')
    expect(empty.days).toEqual([])
    const { calendar } = await call<{ calendar: Calendar }>('POST', '/matchdays/fill', { days: 1 })
    expect(calendar.days).toHaveLength(1)
    expect(calendar.days[0]).toMatchObject({ day: '2030-01-01', locked: false, problems: [] })
    expect(calendar.available).toBe(empty.available - 5)
    await undo(studio.ctx)
    expect((await call<Calendar>('GET', '/matchdays'))).toMatchObject({ days: [], available: empty.available })
  })

  it('sets a day by hand, refusing what cannot go on it', async () => {
    const { calendar } = await call<{ calendar: Calendar }>('POST', '/matchdays/fill', { days: 1 })
    const ids = calendar.days[0]!.questions.map(q => q.id)
    const reordered = await call<Calendar>('PUT', '/matchdays/2030-01-01', { questions: [...ids].reverse() })
    expect(reordered.days[0]!.questions.map(q => q.id)).toEqual([...ids].reverse())
    await expect(call('PUT', '/matchdays/2030-01-01', { questions: ids.slice(0, 4) })).rejects.toThrow(/5 different questions/)
    const [free] = await studio.ctx.db.query<{ id: string }>(`select id from pipeline.questions where status = 'approved' order by id limit 1`)
    await studio.ctx.db.query(`update pipeline.questions set status = 'rejected' where id = $1`, [free!.id])
    await expect(call('PUT', '/matchdays/2030-01-01', { questions: [...ids.slice(0, 4), free!.id] })).rejects.toThrow(/approve it first/)
    await expect(call('PUT', '/matchdays/2029-12-31', { questions: ids })).rejects.toThrow(/played or being played/)
    await expect(call('PUT', '/matchdays/2030-01-02', { questions: ids })).rejects.toThrow(/on 2030-01-01 already/)
  })

  it('offers swaps that fit, and clears days with undo', async () => {
    const day = (await call<Calendar>('GET', '/matchdays')).days[0]!
    const swaps = await call<DayQuestion[]>('GET', `/matchdays/2030-01-01/swaps?replace=${encodeURIComponent(day.questions[0]!.id)}`)
    for (const swap of swaps)
      expect(day.questions.map(q => q.id)).not.toContain(swap.id)
    const cleared = await call<Calendar>('DELETE', '/matchdays/2030-01-01', {})
    expect(cleared.days).toEqual([])
    await undo(studio.ctx)
    expect((await call<Calendar>('GET', '/matchdays')).days[0]!.questions.map(q => q.id)).toEqual(day.questions.map(q => q.id))
  })

  it('checks before export, then writes the files and says how to import them', async () => {
    const checks = await call<Preflight>('GET', '/export/preflight')
    expect(checks.checks.find(c => c.id === 'valid')).toMatchObject({ status: 'ok' })
    expect(checks.checks.find(c => c.id === 'matchdays')).toMatchObject({ status: 'warn' })
    expect(checks.command).toMatch(/^pnpm --filter @ld\/api-undisclosed-fee cms:import /)
    const done = await call<Exported>('POST', '/export')
    expect(done.counts).toMatchObject({ matchdays: 1 })
    expect(done.files.every(f => existsSync(f))).toBe(true)
  })
})
