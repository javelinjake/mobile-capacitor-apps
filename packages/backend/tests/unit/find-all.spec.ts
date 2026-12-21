import type { Payload } from 'payload'
import { describe, expect, it } from 'vitest'
import { findAll, walkOrder } from '../../src/find-all'

interface Row { id: number, createdAt: string, week: number }

const rows: Row[] = Array.from({ length: 7 }, (_, i) => ({ id: i + 1, createdAt: `2026-01-0${(i % 3) + 1}T00:00:00.000Z`, week: i % 2 }))

/** Sorts as Postgres would for these fields: each item in turn, `-` for descending. */
function ordered(list: Row[], sort: string[]) {
  return [...list].sort((a, b) => {
    for (const item of sort) {
      const field = item.replace(/^-/, '') as keyof Row
      const sign = item.startsWith('-') ? -1 : 1
      if (a[field] !== b[field])
        return a[field] < b[field] ? -sign : sign
    }
    return 0
  })
}

function fakePayload(data: () => Row[], timestamps = true) {
  const calls: Array<Record<string, unknown>> = []
  const payload = {
    collections: { things: { config: { timestamps } } },
    find: async (args: { sort: string[], limit: number, page: number }) => {
      calls.push(args)
      const start = (args.page - 1) * args.limit
      return { docs: ordered(data(), args.sort).slice(start, start + args.limit) }
    },
  }
  return { payload: payload as unknown as Payload, calls }
}

describe('findAll', () => {
  it('reads every document a page at a time, in the order one unpaged find gives', async () => {
    const { payload, calls } = fakePayload(() => rows)
    const docs = await findAll(payload, { collection: 'things' as never, sort: 'week' }, 3)
    expect(docs.map(doc => doc.id)).toEqual(ordered(rows, ['week', '-createdAt', '-id']).map(row => row.id))
    expect(calls.map(call => call.page)).toEqual([1, 2, 3])
    expect(calls.every(call => call.limit === 3 && call.pagination === false)).toBe(true)
  })

  it('passes the rest of the options through to every page', async () => {
    const { payload, calls } = fakePayload(() => rows)
    const req = { transactionID: 1 }
    await findAll(payload, { collection: 'things' as never, where: { week: { equals: 1 } }, depth: 0, overrideAccess: true, req: req as never }, 4)
    expect(calls).toHaveLength(2)
    for (const call of calls)
      expect(call).toMatchObject({ collection: 'things', where: { week: { equals: 1 } }, depth: 0, overrideAccess: true, req })
  })

  it('asks once for an empty result, and once more when the last page is exactly full', async () => {
    expect((await findAll(fakePayload(() => []).payload, { collection: 'things' as never }))).toEqual([])
    const { payload, calls } = fakePayload(() => rows.slice(0, 6))
    expect(await findAll(payload, { collection: 'things' as never }, 3)).toHaveLength(6)
    expect(calls).toHaveLength(3)
  })

  it('never returns a row twice when a new one pushes the pages along mid-walk', async () => {
    let data = rows
    const { payload } = fakePayload(() => data)
    let pages = 0
    const find = payload.find.bind(payload)
    payload.find = (async (args: never) => {
      pages += 1
      if (pages === 2)
        data = [{ id: 99, createdAt: '2026-02-01T00:00:00.000Z', week: 0 }, ...rows]
      return find(args)
    }) as never
    const ids = (await findAll(payload, { collection: 'things' as never }, 3)).map(doc => doc.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toEqual(expect.arrayContaining(rows.map(row => row.id)))
  })

  it('refuses a page size that would never finish', async () => {
    await expect(findAll(fakePayload(() => rows).payload, { collection: 'things' as never }, 0)).rejects.toThrow('page size')
  })
})

describe('walkOrder', () => {
  it('adds Payload\'s own fallback and then the id, so every row has one place', () => {
    expect(walkOrder(undefined, true)).toEqual(['-createdAt', '-id'])
    expect(walkOrder('week', true)).toEqual(['week', '-createdAt', '-id'])
    expect(walkOrder(['-at', 'createdAt'], true)).toEqual(['-at', 'createdAt', '-id'])
    expect(walkOrder('id', true)).toEqual(['id', '-createdAt'])
    expect(walkOrder('week', false)).toEqual(['week', '-id'])
  })
})
