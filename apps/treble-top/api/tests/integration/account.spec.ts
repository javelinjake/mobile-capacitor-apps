import type { Payload } from 'payload'
import type { Session } from './harness'
import { beforeAll, describe, expect, it } from 'vitest'
import { boot, call, guest } from './harness'
import { ask, playNight, scoreBody, tableFor, tonight } from './tonight-helpers'

let payload: Payload
let leaver: Session
let stayer: Session
let shared: { id: string, code: string }
let alone: { id: string, code: string }

beforeAll(async () => {
  payload = await boot()
  leaver = await guest()
  stayer = await guest()
  shared = await tableFor(leaver, [stayer, 'Dev'])
  await ask(leaver, 'score', scoreBody(playNight(tonight(), 0)))
  await ask(stayer, 'score', scoreBody(playNight(tonight(), 1)))
  alone = (await ask(leaver, 'start-table', { name: 'Priya', table: 'Just me' })).json.tables[1]
})

describe('everything the server holds about a player', () => {
  it('can be had by them, and holds nothing about anybody else', async () => {
    const { status, json } = await leaver.get('/api/account/export')
    expect(status).toBe(200)
    expect(json.data.nights).toHaveLength(1)
    expect(json.data['table-seats']).toHaveLength(2)
    expect(JSON.stringify(json)).not.toContain('Dev')
  })

  it('needs a session to ask for it or to delete it', async () => {
    expect((await call('GET', '/api/account/export')).status).toBe(401)
    expect((await call('DELETE', '/api/account')).status).toBe(401)
  })
})

describe('deleting your name and scores', () => {
  it('takes them off a table somebody else is still at, and leaves the table and the others on it', async () => {
    const id = leaver.user!.id
    const response = await leaver.delete('/api/account')
    expect(response.status, JSON.stringify(response.json)).toBe(200)

    const { tables: [table] } = (await ask(stayer, 'tables')).json
    expect(table).toMatchObject({ id: shared.id, name: 'Quiz team', rows: [{ name: 'Dev', isMe: true, matchesWon: 1 }], stillToPlay: [] })
    for (const [collection, field] of [['users', 'id'], ['nights', 'owner'], ['table-seats', 'owner'], ['idempotency-keys', 'owner'], ['sessions', 'user']] as const) {
      const left = await payload.count({ collection, where: { [field]: { equals: id } }, overrideAccess: true })
      expect(left.totalDocs, collection).toBe(0)
    }
  })

  it('closes a table with nobody left at it', async () => {
    expect((await ask(stayer, 'join', { code: alone.code, name: 'Dev' })).status).toBe(404)
    expect((await ask(stayer, 'join', { code: shared.code, name: 'Dev' })).status).toBe(200)
  })

  it('leaves the old session useless', async () => {
    expect([401, 403]).toContain((await ask(leaver, 'tables')).status)
  })
})
