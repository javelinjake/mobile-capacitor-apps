import type { Studio } from '../src/review/api'
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { openDb } from '../src/context'
import { LockedError } from '../src/db/lock'
import { footballPack } from '../src/packs/football'
import { route } from '../src/review/api'
import { Jobs } from '../src/review/jobs'
import { run } from '../src/steps/run'
import { LIST, SCOPE, worldContext } from './world'

const BOTH = 'played-for-both-northtown-southport-rovers'

describe('the Studio API', () => {
  let studio: Studio
  const call = async (method: string, path: string, body?: unknown) => {
    const [pathname, search] = path.split('?')
    return route(studio, { method, path: pathname!, query: new URLSearchParams(search), body })
  }
  beforeAll(async () => {
    const jobs = new Jobs()
    const ctx = await worldContext()
    await run(ctx, { scope: SCOPE, lists: [LIST] })
    studio = { ctx: { ...ctx, log: line => jobs.log(line) }, jobs, today: () => '2026-01-01' }
  })
  afterAll(() => studio.ctx.db.close())

  it('reads the summary, the queue and a question', async () => {
    const home = await call('GET', '/summary')
    expect(home.status).toBe(200)
    expect(Object.values((home.body as { questions: Record<string, number> }).questions).reduce((a, b) => a + b, 0)).toBeGreaterThan(0)
    const list = await call('GET', '/questions?status=approved,flagged,draft&limit=5')
    expect((list.body as { rows: unknown[] }).rows.length).toBeGreaterThan(0)
    const one = await call('GET', `/questions/${BOTH}`)
    expect((one.body as { question: { id: string } }).question.id).toBe(BOTH)
  })

  it('edits through the API and refuses bad input with a reason', async () => {
    const [someone] = (await call('GET', '/entities?q=Aington&kind=person')).body as Array<{ id: string }>
    const created = await call('POST', '/questions', { prompt: 'Name a player who wore the number 9', topic: 'cult-heroes', answerKind: 'player' })
    const { id } = created.body as { id: string }
    expect((await call('POST', `/questions/${id}/answers`, { entityId: someone!.id, relevance: 5 })).status).toBe(200)
    const pinned = await call('PATCH', `/questions/${id}/answers/${someone!.id}`, { share: 0.3 })
    expect((pinned.body as { answers: Array<{ share: number }> }).answers[0]!.share).toBe(0.3)
    expect((await call('POST', `/questions/${id}/decision`, { decision: 'approved' })).status).toBe(200)

    expect(await call('POST', '/questions', { prompt: 'short', topic: 'cult-heroes', answerKind: 'player' })).toMatchObject({ status: 400, body: { error: /10 to 140/ } })
    expect(await call('POST', `/questions/${id}/decision`, { decision: 'maybe' })).toMatchObject({ status: 400 })
    expect(await call('GET', '/questions/nope')).toMatchObject({ status: 404 })
    expect(await call('PUT', '/questions')).toMatchObject({ status: 405 })
    expect(await call('PATCH', `/questions/${id}/answers/${someone!.id}`, {})).toMatchObject({ status: 400 })

    const undone = await call('POST', '/undo')
    expect((undone.body as { undone: { action: string } }).undone.action).toBe('approved')
  })

  it('runs one job at a time and holds changes while it runs', async () => {
    const started = await call('POST', '/jobs/questions')
    expect(started.status).toBe(200)
    expect(await call('POST', '/jobs/questions')).toMatchObject({ status: 409 })
    expect(await call('PATCH', `/questions/${BOTH}`, { topic: 'england' })).toMatchObject({ status: 409 })
    expect((await call('GET', '/summary')).status).toBe(200)
    let job = (await call('GET', '/jobs/current')).body as { status: string, lines: string[] }
    for (let i = 0; i < 200 && job.status === 'running'; i++) {
      await new Promise(resolve => setTimeout(resolve, 25))
      job = (await call('GET', '/jobs/current')).body as typeof job
    }
    expect(job.status).toBe('done')
    expect(job.lines.length).toBeGreaterThan(0)
  })
})

describe('the database lock', () => {
  it('refuses a second opener and takes over a lock left by a process that has gone', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'fee-lock-'))
    const env = { PIPELINE_DATA_DIR: dir }
    const first = openDb(footballPack, env, 'Studio')
    expect(() => openDb(footballPack, env)).toThrow(LockedError)
    expect(() => openDb(footballPack, env)).toThrow(/open in Studio/)
    await first.db.close()
    expect(existsSync(join(dir, 'db.lock'))).toBe(false)

    writeFileSync(join(dir, 'db.lock'), JSON.stringify({ pid: 2 ** 22 + 7, label: 'gone' }))
    const second = openDb(footballPack, env)
    await second.db.query('select 1')
    await second.db.close()
  })
})
