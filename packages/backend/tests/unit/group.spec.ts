import type { Access, PayloadRequest } from 'payload'
import { describe, expect, it, vi } from 'vitest'
import { assertGroupMemberships, groupCollection, memberGroupIds } from '../../src/collections/group'
import { ownedCollection } from '../../src/collections/owned'

const scope = { memberships: 'crew-members', membershipField: 'crew', groupField: 'id', active: { leftAt: { exists: false } } }

/** A request whose Local API answers the given memberships for any find. */
function request(user: Record<string, unknown> | null, memberships: Array<Record<string, unknown>>) {
  const find = vi.fn(async () => ({ docs: memberships }))
  return { req: { user, payload: { find } } as unknown as PayloadRequest, find }
}
const run = (access: Access | undefined, req: PayloadRequest) => (access as Access)({ req } as never)

describe('groupCollection', () => {
  const crews = groupCollection({ slug: 'crews', fields: [], group: scope })

  it('lets a member read only the groups they belong to', async () => {
    const { req, find } = request({ id: 7, role: 'member' }, [{ crew: 3 }, { crew: { id: 9 } }])
    expect(await run(crews.access!.read, req)).toEqual({ id: { in: [3, 9] } })
    // Their own memberships, and only the ones that count.
    expect(find).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'crew-members',
      overrideAccess: true,
      where: { and: [{ owner: { equals: 7 } }, { leftAt: { exists: false } }] },
    }))
  })

  it('reads nothing for a user in no group, or no user', async () => {
    expect(await run(crews.access!.read, request({ id: 7, role: 'member' }, []).req)).toBe(false)
    expect(await run(crews.access!.read, request(null, [{ crew: 3 }]).req)).toBe(false)
  })

  it('lets admins read everything, and leaves every write to the server', async () => {
    const admin = request({ id: 1, role: 'admin' }, []).req
    const member = request({ id: 7, role: 'member' }, [{ crew: 3 }]).req
    expect(await run(crews.access!.read, admin)).toBe(true)
    for (const verb of ['create', 'update', 'delete'] as const) {
      expect(await run(crews.access![verb], member)).toBe(false)
      expect(await run(crews.access![verb], admin)).toBe(true)
    }
    expect(crews.custom?.group).toEqual(scope)
  })

  it('scopes a child collection by its group field', async () => {
    const games = groupCollection({ slug: 'super-games', fields: [], group: { ...scope, groupField: 'crew' } })
    expect(await run(games.access!.read, request({ id: 7, role: 'member' }, [{ crew: 3 }]).req)).toEqual({ crew: { in: [3] } })
  })

  it('refuses to start when members could write their own memberships', () => {
    const members = (writes: 'owner' | 'server') => ownedCollection({ slug: 'crew-members', fields: [], writes })
    expect(() => assertGroupMemberships([crews, members('server')])).not.toThrow()
    expect(() => assertGroupMemberships([crews, members('owner')])).toThrow(/writes: 'server'/)
    expect(() => assertGroupMemberships([crews])).toThrow(/no such collection/)
    expect(() => assertGroupMemberships([crews, { slug: 'crew-members', custom: {} }])).toThrow(/writes: 'server'/)
  })

  it('counts every membership when no active filter is given', async () => {
    const { req, find } = request({ id: 7, role: 'member' }, [{ crew: 3 }])
    expect(await memberGroupIds(req, { memberships: 'crew-members', membershipField: 'crew', groupField: 'id' })).toEqual([3])
    expect(find).toHaveBeenCalledWith(expect.objectContaining({ where: { owner: { equals: 7 } } }))
  })
})
