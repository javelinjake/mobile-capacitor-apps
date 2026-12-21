import type { Payload } from 'payload'
import { clashFullTime, crewMoment, crewWeek, DEFAULT_CONFIG } from '@ld/pixel-pitch-core'
import { sql } from '@payloadcms/db-postgres'
import { beforeAll, describe, expect, it } from 'vitest'
import { clashJob } from '../../cms/crew/clash'
import { clearGameCache } from '../../cms/game/load'
import { boot } from './harness'

// The daily job at launch scale: 10,000 crews paired well inside a function's time limit, run again with nothing to
// do, and settling that stops at its time budget and picks up where it left off.

const config = DEFAULT_CONFIG
const CREWS = 10_000
const WEEK = crewWeek(Date.UTC(2027, 0, 4, 12), config)
let payload: Payload
let eligible = 0

beforeAll(async () => {
  payload = await boot()
  clearGameCache()
  // A small seeded generator, so the same crews are made every run.
  let seed = 20_270_104
  const next = () => {
    seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648
    return seed / 2_147_483_648
  }
  const int = (low: number, high: number) => low + Math.floor(next() * (high - low + 1))
  const db = (payload.db as unknown as { drizzle: { execute: (query: ReturnType<typeof sql>) => Promise<unknown> } }).drizzle
  const rows = Array.from({ length: CREWS }, (_, index) => {
    const members = next() < 0.05 ? int(1, 2) : int(3, 20)
    if (members >= config.crews.minMembers)
      eligible++
    const strength = Math.round((next() < 0.8 ? 50 + next() * 25 : 40 + next() * 90) * 10) / 10
    return sql`(${`Load ${index}`}, ${`load${index}`}, 0, '#000000', '#ffffff', ${`LOAD${index}`}, ${members}, ${strength})`
  })
  for (let start = 0; start < rows.length; start += 1000)
    await db.execute(sql`INSERT INTO "crews" ("name", "name_key", "crest", "kit_primary", "kit_secondary", "invite_code", "members", "strength") VALUES ${sql.join(rows.slice(start, start + 1000), sql`, `)}`)
}, 120_000)

describe('the daily job with 10,000 crews', () => {
  it('pairs them all well inside a minute', async () => {
    const started = Date.now()
    const result = await clashJob(payload, crewMoment(WEEK, 0, 3, config) + 30 * 60_000)
    const took = Date.now() - started
    expect(result.clashesPaired).toBe(eligible)
    expect(took).toBeLessThan(20_000)
    const count = await payload.count({ collection: 'clashes', where: { week: { equals: WEEK } }, overrideAccess: true })
    expect(count.totalDocs).toBe(eligible)
    const again = await clashJob(payload, crewMoment(WEEK, 0, 4, config))
    expect(again.clashesPaired).toBe(0)
  }, 60_000)

  it('settles within its time budget, and the next run carries on', async () => {
    const after = clashFullTime(WEEK, config) + 60 * 60_000
    const none = await clashJob(payload, after, 0)
    expect(none.clashesSettled).toBe(0)
    expect(none.clashesLeft).toBeGreaterThan(0)
    const some = await clashJob(payload, after, 1500)
    expect(some.clashesSettled).toBeGreaterThan(0)
    expect(some.clashesLeft).toBe(none.clashesLeft - some.clashesSettled)
  }, 60_000)
})
