import type { Payload } from 'payload'
import { readLatestCapturedEmail } from '@ld/backend'
import { beforeAll, describe, expect, it } from 'vitest'
import { ADMIN_EMAIL, ADMIN_PASSWORD, boot, call, guest, Session } from './harness'
import { ask, playNight, scoreBody, tableFor, tonight } from './tonight-helpers'

let payload: Payload

beforeAll(async () => {
  payload = await boot()
})

const userWith = async (email: string) => (await payload.find({ collection: 'users', where: { email: { equals: email } }, overrideAccess: true })).docs[0]

describe('administrators', () => {
  it('has one account made by the bootstrap, and it can sign in and see every table', async () => {
    await tableFor(await guest())
    const session = new Session()
    const response = await session.post('/api/auth/sign-in/email', { email: ADMIN_EMAIL, password: ADMIN_PASSWORD })
    expect(response.status, JSON.stringify(response.json)).toBe(200)
    expect((await payload.count({ collection: 'users', where: { role: { equals: 'admin' } }, overrideAccess: true })).totalDocs).toBe(1)
    expect((await session.get('/api/tables')).json.docs).toHaveLength(1)
  })
})

describe('an email account, which the app never offers', () => {
  const email = 'somebody@example.com'
  const password = 'a-long-enough-password'

  it('cannot choose its own role', async () => {
    await new Session().post('/api/auth/sign-up/email', { email: 'sneaky@example.com', password, name: 'Sneaky', role: 'admin' })
    expect((await userWith('sneaky@example.com'))?.role ?? 'member').toBe('member')
  })

  it('starts empty when a guest makes one, and the guest’s seat is given up', async () => {
    const host = await guest()
    const session = await guest()
    await tableFor(host, [session, 'Marcus'])
    await ask(session, 'score', scoreBody(playNight(tonight(), 1)))

    await session.post('/api/auth/sign-up/email', { email, password, name: 'Somebody' })
    const mail = await readLatestCapturedEmail(process.env.EMAIL_CAPTURE_DIR!, email)
    const link = new URL(mail!.text.match(/https?:\/\/\S+/)![0])
    await call('GET', `${link.pathname}${link.search}`)
    const signIn = await session.post('/api/auth/sign-in/email', { email, password })
    expect(signIn.status, JSON.stringify(signIn.json)).toBe(200)

    expect((await ask(session, 'tables')).json.tables).toEqual([])
    const [table] = (await ask(host, 'tables')).json.tables
    expect([table.rows, table.stillToPlay]).toEqual([[], [{ name: 'Priya', isMe: true }]])
  })
})
