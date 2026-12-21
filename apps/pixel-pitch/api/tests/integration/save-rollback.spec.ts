import type { GameResponse } from '@ld/pixel-pitch-core'
import type { Payload } from 'payload'
import type { Session } from './harness'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { act, found, HOUR } from './game-helpers'
import { boot, guest } from './harness'

// A save is one transaction in steps (cms/game/persist): the squad, the matches, their reports and careers, the ledger,
// the crew snapshot and last the club row. Each step here is made to fail just after its own writes, and nothing the
// request wrote may survive: the club, its cards, matches, reports, ledger and snapshots are as they were. The same
// request sent again, with nothing failing, saves it all.

type Step = 'squad' | 'fixtures' | 'reports' | 'ledger' | 'snapshot' | 'club'
const fault = vi.hoisted(() => ({ at: null as string | null }))

/** `run`, then a failure if this is the step to fail at: its writes are made first, so the rollback has work to do. */
function after<A extends unknown[], R>(step: Step, run: (...args: A) => Promise<R>) {
  return async (...args: A) => {
    const result = await run(...args)
    if (fault.at === step)
      throw new Error(`Injected failure after the ${step} step`)
    return result
  }
}

vi.mock('../../cms/game/persist/squad', async (real: () => Promise<typeof import('../../cms/game/persist/squad')>) => {
  const module = await real()
  return { ...module, writeSquad: after('squad', module.writeSquad) }
})
vi.mock('../../cms/game/persist/fixtures', async (real: () => Promise<typeof import('../../cms/game/persist/fixtures')>) => {
  const module = await real()
  return { ...module, writeFixtures: after('fixtures', module.writeFixtures) }
})
vi.mock('../../cms/game/persist/reports', async (real: () => Promise<typeof import('../../cms/game/persist/reports')>) => {
  const module = await real()
  return { ...module, settleReports: after('reports', module.settleReports) }
})
vi.mock('../../cms/game/persist/ledger', async (real: () => Promise<typeof import('../../cms/game/persist/ledger')>) => {
  const module = await real()
  return { ...module, writeLedger: after('ledger', module.writeLedger) }
})
vi.mock('../../cms/game/snapshots', async (real: () => Promise<typeof import('../../cms/game/snapshots')>) => {
  const module = await real()
  return { ...module, recordSnapshot: after('snapshot', module.recordSnapshot) }
})
vi.mock('../../cms/game/persist/club-row', async (real: () => Promise<typeof import('../../cms/game/persist/club-row')>) => {
  const module = await real()
  return { ...module, writeClubRow: after('club', module.writeClubRow) }
})

const T0 = Date.UTC(2026, 10, 11, 12)
const STEPS: Step[] = ['squad', 'fixtures', 'reports', 'ledger', 'snapshot', 'club']

let payload: Payload

/** Everything one manager has stored: the club row and every row they own that a save writes. */
async function stored(session: Session) {
  const owner = { owner: { equals: session.user!.id } }
  const rows = async (collection: 'cards' | 'fixtures' | 'match-reports' | 'ledger' | 'lineup-snapshots') =>
    (await payload.find({ collection, where: owner, pagination: false, depth: 0, sort: 'id', overrideAccess: true })).docs.map(doc => ({ ...doc, updatedAt: undefined }))
  const club = (await payload.find({ collection: 'clubs', where: owner, limit: 1, depth: 0, overrideAccess: true })).docs[0]
  return {
    club: { version: club?.version, coins: club?.coins, points: club?.points, state: club?.state, snapshotKey: club?.snapshotKey },
    cards: await rows('cards'),
    fixtures: await rows('fixtures'),
    reports: await rows('match-reports'),
    ledger: await rows('ledger'),
    snapshots: await rows('lineup-snapshots'),
  }
}

beforeAll(async () => {
  payload = await boot()
})

describe('a save that fails part way', () => {
  it.each(STEPS)('after the %s step leaves nothing behind, and the request sent again saves it all', async (step) => {
    const manager = await guest()
    await found(manager, T0)
    const opened = (await act(manager, 'packs/open', { source: 'shelf' }, { at: T0 })).json as GameResponse
    const pack = opened.club.state.pendingPack!
    // Hours later: signing the pack also plays the league matches due, pays for them and saves their reports.
    const at = T0 + 6 * HOUR
    const body = { packNo: pack.no, playerIds: pack.playerIds, decisions: ['sign', 'sign', 'sign'] }
    const before = await stored(manager)

    fault.at = step
    const failed = await act(manager, 'packs/decide', body, { at, key: `decide-${step}` })
    fault.at = null
    expect(failed.status).toBeGreaterThanOrEqual(500)
    expect(await stored(manager)).toEqual(before)

    const saved = await act(manager, 'packs/decide', body, { at, key: `decide-${step}` })
    expect(saved.status).toBe(200)
    const after = await stored(manager)
    expect(after.club.version).toBe((before.club.version ?? 0) + 1)
    expect(after.cards.length).toBeGreaterThan(before.cards.length - 1)
    expect(after.fixtures.length).toBeGreaterThan(before.fixtures.length)
    expect(after.reports.length).toBeGreaterThan(before.reports.length)
    expect(after.ledger.length).toBeGreaterThan(before.ledger.length)
  })
})
