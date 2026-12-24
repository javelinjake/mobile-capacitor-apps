import type { Payload, PayloadRequest } from 'payload'
import { createInviteCode, defineCron, findByInviteCode, INVITE_CODE_ALPHABET, normaliseInviteCode, serverNow } from '@ld/backend'
import { createLocalReq } from 'payload'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { boot, guest } from './harness'

let payload: Payload

beforeAll(async () => {
  payload = await boot()
})

/** A request as Payload hands one to an endpoint, with these headers. */
async function request(headers: Record<string, string> = {}): Promise<PayloadRequest> {
  const req = await createLocalReq({}, payload)
  return Object.assign(req, { headers: new Headers(headers) })
}

describe('defineCron', () => {
  const runs: number[] = []
  const job = defineCron({
    path: '/cron/test-job',
    handler: async ({ now }) => {
      runs.push(now)
      return { done: 1 }
    },
  })

  it('is a GET under the path it is given', () => {
    expect(job).toMatchObject({ path: '/cron/test-job', method: 'get' })
  })

  it('refuses callers without CRON_SECRET', async () => {
    expect((await job.handler(await request())).status).toBe(401)
    expect((await job.handler(await request({ authorization: 'Bearer nope' }))).status).toBe(401)
    expect(runs).toEqual([])
  })

  it('answers 503 when the api has no secret', async () => {
    const unset = defineCron({ path: '/cron/unset', secret: '', handler: async () => ({}) })
    expect((await unset.handler(await request({ authorization: 'Bearer ' }))).status).toBe(503)
  })

  it('runs with the secret and answers what the job returns', async () => {
    const response = await job.handler(await request({ authorization: 'Bearer test-cron-secret' }))
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ ok: true, done: 1 })
    expect(runs).toHaveLength(1)
  })
})

describe('serverNow', () => {
  it('ignores X-Debug-Now unless time travel is allowed', async () => {
    // The trial tests turn it on for the whole run.
    vi.stubEnv('ALLOW_TIME_TRAVEL', '')
    const before = Date.now()
    const now = serverNow(await request({ 'x-debug-now': '0' }))
    expect(now).toBeGreaterThanOrEqual(before)
    vi.unstubAllEnvs()
  })
})

describe('invite codes', () => {
  it('are made from the unambiguous alphabet, with a readable prefix', async () => {
    const req = await request()
    const plain = await createInviteCode(req, { collection: 'notes', field: 'title' })
    expect(plain).toMatch(new RegExp(`^[${INVITE_CODE_ALPHABET}]{6}$`))
    const prefixed = await createInviteCode(req, { collection: 'notes', field: 'title', prefix: 'Sunday League!', length: 8 })
    expect(prefixed).toMatch(new RegExp(`^sunday-league-[${INVITE_CODE_ALPHABET}]{8}$`))
  })

  it('are unique, and skip codes already taken', async () => {
    const req = await request()
    const owner = (await guest()).user!.id
    const codes = new Set<string>()
    for (let i = 0; i < 40; i++) {
      const code = await createInviteCode(req, { collection: 'notes', field: 'title', length: 4 })
      expect(codes.has(code)).toBe(false)
      codes.add(code)
      await payload.create({ collection: 'notes', data: { title: code, owner }, overrideAccess: true })
    }
  })

  it('are found whatever the case of the random part, and only by a well-formed code', async () => {
    const req = await request()
    const owner = (await guest()).user!.id
    const code = await createInviteCode(req, { collection: 'notes', field: 'title', prefix: 'my-league' })
    const note = await payload.create({ collection: 'notes', data: { title: code, owner }, overrideAccess: true })

    const random = code.split('-').pop()!
    for (const typed of [code, `  ${code}  `, `my-league-${random.toLowerCase()}`, `MY-LEAGUE-${random}`])
      expect((await findByInviteCode(req, { collection: 'notes', field: 'title', code: typed }))?.id, typed).toBe(note.id)

    expect(await findByInviteCode(req, { collection: 'notes', field: 'title', code: 'my-league-ZZZZZZ' })).toBeNull()
    expect(await findByInviteCode(req, { collection: 'notes', field: 'title', code: '%' })).toBeNull()
    expect(await findByInviteCode(req, { collection: 'notes', field: 'title', code: 42 })).toBeNull()
    expect(await findByInviteCode(req, { collection: 'notes', field: 'title', code, where: { owner: { not_equals: owner } } })).toBeNull()
    expect(normaliseInviteCode('abc')).toBeNull()
    expect(normaliseInviteCode('k7mq2p')).toBe('K7MQ2P')
  })
})
