import type { Payload } from 'payload'
import type { Player } from './game-helpers'
import { readLatestCapturedEmail } from '@ld/backend'
import { beforeAll, describe, expect, it } from 'vitest'
import { ask, family, giveTo, hours, lookAt, splitOff, takeHome } from './game-helpers'
import { ADMIN_EMAIL, ADMIN_PASSWORD, boot, call, guest, Session } from './harness'

let payload: Payload

beforeAll(async () => {
  payload = await boot()
})

describe('deleting your starter', () => {
  let moira: Player
  let leaver: Player
  let child: Player
  let link: string

  beforeAll(async () => {
    moira = await takeHome('moira', 'First')
    leaver = await giveTo(moira, 'Gerald', hours(6))
    child = await giveTo(leaver, 'Little G', hours(12))
    link = await splitOff(leaver, hours(18))
    await ask(leaver.session, 'jar', { record: { ...leaver.mine.record, town: 'hull' } })
    await ask(leaver.session, 'report', { starter: child.mine.id })
  })

  it('can be asked what is held first, and none of it is about anybody else', async () => {
    const { status, json } = await leaver.session.get('/api/account/export')
    expect(status).toBe(200)
    expect(json.data.keepers).toMatchObject([{ name: 'Gerald', town: 'hull' }])
    expect(json.data['name-reports']).toHaveLength(1)
  })

  it('takes away everything about you, and leaves a jar in the tree with his children still joined to it', async () => {
    const id = leaver.session.user!.id
    const answer = await leaver.session.delete('/api/account')
    expect(answer.status, JSON.stringify(answer.json)).toBe(200)

    const { relatives, living } = await family(moira)
    const gone = relatives.find(relative => relative.id === leaver.mine.id)!
    expect(gone).toMatchObject({ name: null, town: null, living: false, parent: moira.mine.id })
    expect(relatives.find(({ name }) => name === 'Little G')!.parent).toBe(leaver.mine.id)
    expect(living).toBe(2)
    for (const [collection, field] of [['users', 'id'], ['keepers', 'owner'], ['name-reports', 'owner'], ['idempotency-keys', 'owner'], ['sessions', 'user']] as const) {
      const left = await payload.count({ collection, where: { [field]: { equals: id } }, overrideAccess: true })
      expect(left.totalDocs, collection).toBe(0)
    }
    expect(JSON.stringify(relatives)).not.toMatch(/Gerald|hull/)
  })

  it('leaves the pieces you gave, from someone', async () => {
    expect((await lookAt(link)).json).toMatchObject({ isOpened: false, from: { name: null }, generation: 3 })
    expect((await takeHome(link, 'Orphan Annie')).mine.parent).toBe(leaver.mine.id)
  })

  it('works for the one who gave you him, and for you if they go', async () => {
    expect((await moira.session.delete('/api/account')).status).toBe(200)
    expect((await family(child)).relatives.filter(({ name, founder }) => name === null && !founder)).toHaveLength(2)
  })

  it('leaves the old session useless', async () => {
    expect([401, 403]).toContain((await ask(leaver.session, 'mine')).status)
    expect((await call('DELETE', '/api/account')).status).toBe(401)
  })
})

describe('the administrator', () => {
  it('can sign in, and list the names that are waiting to be looked at', async () => {
    const session = new Session()
    expect((await session.post('/api/auth/sign-in/email', { email: ADMIN_EMAIL, password: ADMIN_PASSWORD })).status).toBe(200)
    const { status, json } = await session.get('/api/keepers?where[nameStatus][equals]=waiting')
    expect([status, json.docs]).toEqual([200, []])
    expect((await session.get('/api/starters')).json.docs.length).toBeGreaterThan(0)
  })
})

describe('an email account, which the app never offers', () => {
  const email = 'somebody@example.com'
  const password = 'a-long-enough-password'

  it('starts with an empty jar when a guest makes one, and the guest’s starter is let go', async () => {
    const guestPlayer = await takeHome('ines', 'Vesuvius')
    const { session } = guestPlayer
    await session.post('/api/auth/sign-up/email', { email, password, name: 'Somebody', role: 'admin' })
    const mail = await readLatestCapturedEmail(process.env.EMAIL_CAPTURE_DIR!, email)
    const link = new URL(mail!.text.match(/https?:\/\/\S+/)![0])
    await call('GET', `${link.pathname}${link.search}`)
    expect((await session.post('/api/auth/sign-in/email', { email, password })).status).toBe(200)
    expect((await ask(session, 'mine')).json).toEqual({ mine: null })
    const { docs: [user] } = await payload.find({ collection: 'users', where: { email: { equals: email } }, overrideAccess: true })
    expect(user!.role).toBe('member')
  })

  it('does not stop a guest from playing', async () => {
    expect((await ask(await guest(), 'mine')).status).toBe(200)
  })
})
