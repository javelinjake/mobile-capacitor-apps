import type { PayloadRequest } from 'payload'
import { Buffer } from 'node:buffer'
import { generateKeyPairSync, sign } from 'node:crypto'
import { describe, expect, it, vi } from 'vitest'
import { adUnitNumber, createAdMobSsvEndpoint, verifyAdMobCallback } from '../../src/endpoints/admob-ssv'

// The endpoint's own decisions, with the database stood in for: the integration tests cover it against Postgres.
vi.mock('../../src/transactions', () => ({ withTransaction: (_req: unknown, fn: () => Promise<unknown>) => fn() }))

const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
const other = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
const keys = { 1234: publicKey.export({ type: 'spki', format: 'pem' }) as string }

/** A callback as AdMob sends it: the parameters, then the signature and key id last, signed over what comes before. */
function callback(params: Record<string, string>, key = privateKey, keyId = '1234') {
  const message = new URLSearchParams(params).toString()
  const signature = sign('sha256', Buffer.from(message), { key, dsaEncoding: 'der' }).toString('base64url')
  return `${message}&signature=${signature}&key_id=${keyId}`
}

const fields = { ad_network: '5450213213286189855', ad_unit: '1234567890', custom_data: 'pack.1.abc', reward_amount: '1', reward_item: 'Reward', timestamp: '1700000000000', transaction_id: 'tx-1', user_id: '42' }

describe('adMob reward callbacks', () => {
  it('accepts a callback signed with a known key, and reads what it says', () => {
    expect(verifyAdMobCallback(callback(fields), keys)).toEqual({ transactionId: 'tx-1', userId: '42', customData: 'pack.1.abc', adUnit: '1234567890', rewardItem: 'Reward', rewardAmount: 1 })
  })

  it('refuses a changed callback, another key, an unknown key id, and one with no signature', () => {
    const genuine = callback(fields)
    expect(verifyAdMobCallback(genuine.replace('user_id=42', 'user_id=43'), keys)).toBeNull()
    expect(verifyAdMobCallback(callback(fields, other.privateKey), keys)).toBeNull()
    expect(verifyAdMobCallback(callback(fields, privateKey, '999'), keys)).toBeNull()
    expect(verifyAdMobCallback(new URLSearchParams(fields).toString(), keys)).toBeNull()
    expect(verifyAdMobCallback(`${new URLSearchParams(fields).toString()}&signature=not-a-signature&key_id=1234`, keys)).toBeNull()
  })

  it('needs a transaction id, which is what makes each ad pay once', () => {
    const { transaction_id: _, ...rest } = fields
    expect(verifyAdMobCallback(callback(rest), keys)).toBeNull()
  })

  it('reads only what was signed: a parameter added after the signature does not count', () => {
    const forged = `${callback(fields)}&user_id=43&custom_data=streak.1.xyz`
    expect(verifyAdMobCallback(forged, keys)).toMatchObject({ userId: '42', customData: 'pack.1.abc' })
  })

  it('compares ad units by the number Google sends, whichever way the id was written', () => {
    expect(adUnitNumber('ca-app-pub-123~456/1234567890')).toBe('1234567890')
    expect(adUnitNumber(' 1234567890 ')).toBe('1234567890')
  })

  describe('looking up the user', () => {
    function send(findByID: (args: { disableErrors?: boolean }) => Promise<unknown>) {
      const created: Array<Record<string, unknown>> = []
      const onReward = vi.fn(async () => 'applied')
      const payload = {
        db: { defaultIDType: 'number' },
        count: async () => ({ totalDocs: 0 }),
        findByID,
        create: async ({ data }: { data: Record<string, unknown> }) => created.push(data),
      }
      const endpoint = createAdMobSsvEndpoint({ keys, onReward })
      const req = { url: `http://local/api/ads/admob-ssv?${callback(fields)}`, payload } as unknown as PayloadRequest
      return { response: endpoint.handler(req), created, onReward }
    }

    it('records a callback for a user who does not exist as no-user, and answers 200', async () => {
      // Payload answers null for a missing document only when asked to with `disableErrors`.
      const { response, created, onReward } = send(async ({ disableErrors }) => {
        if (!disableErrors)
          throw new Error('Not Found')
        return null
      })
      const answer = await response
      expect(answer.status).toBe(200)
      expect(await answer.json()).toEqual({ ok: true, result: 'no-user' })
      expect(created).toEqual([expect.objectContaining({ transactionId: 'tx-1', result: 'no-user' })])
      expect(onReward).not.toHaveBeenCalled()
    })

    it('fails on any other database error, records nothing, so AdMob sends it again', async () => {
      const { response, created, onReward } = send(async () => {
        throw new Error('connection terminated')
      })
      await expect(response).rejects.toThrow('connection terminated')
      expect(created).toEqual([])
      expect(onReward).not.toHaveBeenCalled()
    })

    it('treats an id too big for the users table as no user, without asking the database', async () => {
      const findByID = vi.fn(async () => null)
      const big = callback({ ...fields, user_id: '99999999999' })
      const endpoint = createAdMobSsvEndpoint({ keys })
      const req = { url: `http://local/api/ads/admob-ssv?${big}`, payload: { db: { defaultIDType: 'number' }, count: async () => ({ totalDocs: 0 }), findByID, create: async () => ({}) } } as unknown as PayloadRequest
      expect(await (await endpoint.handler(req)).json()).toEqual({ ok: true, result: 'no-user' })
      expect(findByID).not.toHaveBeenCalled()
    })
  })
})
