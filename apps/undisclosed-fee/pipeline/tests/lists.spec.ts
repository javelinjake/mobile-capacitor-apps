import type { Studio } from '../src/review/api'
import type { ListSummary, ListView } from '../src/review/lists'
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { route } from '../src/review/api'
import { Jobs } from '../src/review/jobs'
import { APPLY } from '../src/review/routes/studio'
import { undo } from '../src/review/undo'
import { run } from '../src/steps/run'
import { count, LIST, SCOPE, worldContext } from './world'

describe('lists in Studio', () => {
  let studio: Studio
  let dir: URL
  const call = async <T>(method: string, path: string, body?: unknown) => {
    const answer = await route(studio, { method, path, query: new URLSearchParams(), body })
    if (answer.status !== 200)
      throw new Error(`${answer.status} ${(answer.body as { error: string }).error}`)
    return answer.body as T
  }
  const file = (id: string) => JSON.parse(readFileSync(new URL(`${id}.json`, dir), 'utf8')) as Record<string, unknown>

  beforeAll(async () => {
    dir = pathToFileURL(`${mkdtempSync(join(tmpdir(), 'lists-'))}/`)
    writeFileSync(new URL(`${LIST.id}.json`, dir), JSON.stringify(LIST))
    const jobs = new Jobs()
    const ctx = await worldContext()
    await run(ctx, { scope: SCOPE, lists: [LIST] })
    studio = { ctx, jobs, today: () => '2026-03-04', listsDir: dir }
  })
  afterAll(() => studio.ctx.db.close())

  it('shows each list with its question and whether every name matches', async () => {
    const [list] = await call<ListSummary[]>('GET', '/lists')
    expect(list).toMatchObject({ id: LIST.id, members: 16, unmatched: 0, loaded: true, problems: [], question: { id: `famous-squad-${LIST.id}` } })
    const view = await call<ListView>('GET', `/lists/${LIST.id}`)
    expect(view.prompt).toBe('Name a player in the cup-winning squad')
    expect(view.members[0]!.match).toMatchObject({ id: 'player-aington', name: 'Player Aington' })
  })

  it('saves a member that matches nobody, then pins it to the person meant', async () => {
    const view = await call<ListView>('GET', `/lists/${LIST.id}`)
    const edited = await call<ListView>('PUT', `/lists/${LIST.id}`, { ...view, members: [...view.members, { name: 'Bingtn', detail: { relevance: 2 } }] })
    expect(edited.unmatched).toBe(1)
    expect(edited.members.at(-1)).toMatchObject({ name: 'Bingtn', match: null, candidates: [] })
    const [bington] = await studio.ctx.db.query<{ id: string }>(`select id from pipeline.entities where name = 'Player Bington'`)
    const pinTo = (id: string) => ({ ...edited, members: edited.members.map(m => (m.name === 'Bingtn' ? { ...m, entityId: id } : m)) })
    await expect(call('PUT', `/lists/${LIST.id}`, pinTo(bington!.id))).rejects.toThrow(/Player Bington is on the list already/)
    const fixed = await call<ListView>('PUT', `/lists/${LIST.id}`, pinTo('someone-else'))
    expect(fixed.members.at(-1)).toMatchObject({ name: 'Someone Else', match: { id: 'someone-else' }, detail: { relevance: 2 } })
    expect(fixed.unmatched).toBe(0)
    expect(fixed.history.map(h => h.summary)).toEqual([`Cup heroes: added Someone Else; removed Bingtn`, 'Cup heroes: added Bingtn'])
  })

  it('refuses a list the rebuild would reject, and writes nothing', async () => {
    const before = readFileSync(new URL(`${LIST.id}.json`, dir), 'utf8')
    await expect(call('PUT', `/lists/${LIST.id}`, { ...LIST, members: [{ name: 'Someone', detail: { relevance: 9 } }] })).rejects.toThrow(/relevance is 1 to 5/)
    await expect(call('PUT', `/lists/${LIST.id}`, { ...LIST, templateId: 'award-winners' })).rejects.toThrow(/keeps its template/)
    expect(readFileSync(new URL(`${LIST.id}.json`, dir), 'utf8')).toBe(before)
  })

  it('marks a list checked today, and undo takes the file back', async () => {
    const detailed = { ...LIST, members: LIST.members.map((m, i) => (i === 0 ? { ...m, detail: { article: 'Player Aington', note: 'the famous one', relevance: 5 } } : m)) }
    await call('PUT', `/lists/${LIST.id}`, detailed)
    const text = readFileSync(new URL(`${LIST.id}.json`, dir), 'utf8')
    const checked = await call<ListView>('POST', `/lists/${LIST.id}/check`, {})
    expect(checked.checkedOn).toBe('2026-03-04')
    expect(Object.keys(file(LIST.id))).toEqual(['id', 'title', 'templateId', 'subject', 'topic', 'memberKind', 'sourceUrl', 'checkedOn', 'members'])
    await undo(studio.ctx)
    // Byte for byte, though the copy undo works from was kept in the database, which does not keep key order.
    expect(readFileSync(new URL(`${LIST.id}.json`, dir), 'utf8')).toBe(text)
    expect(Object.keys((file(LIST.id).members as Array<{ detail: object }>)[0]!.detail)).toEqual(['relevance', 'note', 'article'])
    await call('PUT', `/lists/${LIST.id}`, LIST)
  })

  it('creates a list, refuses the same id twice, and undo removes it', async () => {
    const fresh = { ...LIST, id: 'two-clubs', title: 'Two clubs', templateId: 'competition-winners', subject: 'Made-up Cup', memberKind: 'club', members: [{ name: 'Northtown' }] }
    const made = await call<ListView>('POST', '/lists', fresh)
    expect(made).toMatchObject({ id: 'two-clubs', unmatched: 0, loaded: false, prompt: 'Name a club that has won the Made-up Cup' })
    await expect(call('POST', '/lists', fresh)).rejects.toThrow(/already/)
    await undo(studio.ctx)
    expect(existsSync(new URL('two-clubs.json', dir))).toBe(false)
  })

  it('a rebuild loads the edited file', async () => {
    await call('PUT', `/lists/${LIST.id}`, { ...LIST, members: LIST.members.slice(0, 10) })
    await APPLY.run(studio)
    expect(await count(studio.ctx, `pipeline.list_members where list_id = '${LIST.id}'`)).toBe(10)
  })

  it('counts lists for the home screen from the files', async () => {
    const home = await call<{ lists: { total: number, unchecked: number } }>('GET', '/summary')
    expect(home.lists).toEqual({ total: 1, unchecked: 1 })
  })
})
