import type { FixtureChange, FixtureResult } from '@ld/pixel-pitch-core'
import type { PayloadRequest } from 'payload'
import type { Fixture } from '../../../payload-types'
import { changeFixture } from '@ld/pixel-pitch-core'

function fixtureData(ownerId: number | string, fixture: FixtureResult, configVersion: number): Omit<Fixture, 'id' | 'createdAt' | 'updatedAt'> {
  return {
    owner: Number(ownerId),
    no: fixture.no,
    formation: fixture.formation,
    squads: { ...fixture.squads },
    kind: fixture.no === -1 ? 'debut' : fixture.no < 0 ? 'friendly' : 'league',
    tier: fixture.tier,
    kickoffAt: fixture.kickoffAt,
    rival: fixture.rival,
    goalsFor: fixture.goalsFor,
    goalsAgainst: fixture.goalsAgainst,
    result: fixture.result,
    points: fixture.points,
    coins: fixture.coins,
    events: fixture.events,
    warmupBonus: fixture.warmupBonus,
    promotedTo: fixture.promotedTo,
    configVersion,
  }
}

/** The fixtures step of a save: every match this request played, one row each. */
export async function writeFixtures(req: PayloadRequest, ownerId: number | string, fixtures: readonly FixtureResult[], configVersion: number) {
  for (const fixture of fixtures)
    await req.payload.create({ collection: 'fixtures', data: fixtureData(ownerId, fixture, configVersion), depth: 0, overrideAccess: true, req })
}

/** The revisions step of a save: stored matches a scored moment changed. Returns them as they are now. */
export async function reviseFixtures(req: PayloadRequest, ownerId: number | string, changes: readonly FixtureChange[]): Promise<FixtureResult[]> {
  const changed: FixtureResult[] = []
  for (const change of changes) {
    const found = await req.payload.find({ collection: 'fixtures', where: { and: [{ owner: { equals: ownerId } }, { no: { equals: change.no } }] }, limit: 1, depth: 0, overrideAccess: true, req })
    const doc = found.docs[0]
    if (!doc)
      continue
    const next = changeFixture(doc as unknown as FixtureResult, change)
    await req.payload.update({
      collection: 'fixtures',
      id: doc.id,
      data: { goalsFor: next.goalsFor, goalsAgainst: next.goalsAgainst, result: next.result, points: next.points, coins: next.coins, promotedTo: next.promotedTo, events: next.events },
      depth: 0,
      overrideAccess: true,
      req,
    })
    changed.push(next)
  }
  return changed
}
