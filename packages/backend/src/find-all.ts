import type { CollectionSlug, FindOptions, Payload, SelectType, Sort, TransformCollectionWithSelect } from 'payload'

/** Documents per query when walking a collection. Large enough to need few queries, small enough to keep each quick. */
export const FIND_ALL_PAGE_SIZE = 1000

export type FindAllOptions<TSlug extends CollectionSlug, TSelect extends SelectType> = Omit<FindOptions<TSlug, TSelect>, 'limit' | 'page' | 'pagination'>

/**
 * The order the walk reads in: the caller's sort, then Payload's own fallback (`-createdAt` when the collection keeps
 * timestamps), then `-id`, so the order is total and no page can repeat or skip a row because two rows tie. Payload
 * puts the same fallback after any sort, so the documents come back in the order one unpaged `find` gave them.
 */
export function walkOrder(sort: Sort | undefined, timestamps: boolean): string[] {
  const order = sort === undefined ? [] : Array.isArray(sort) ? [...sort] : [sort]
  const has = (field: string) => order.some(item => item.replace(/^-/, '') === field)
  if (timestamps && !has('createdAt'))
    order.push('-createdAt')
  if (!has('id'))
    order.push('-id')
  return order
}

/**
 * Every document `find` would match, read a page at a time: for code that walks all of them (a cron over every
 * device, a pairing over every crew). A single `find` with a huge `limit` silently stops at that limit and loads
 * everything into one query. Pass the same options as to `find`, without `limit`, `page` or `pagination`; `sort` is
 * kept, so the documents come in the same order. Pass `req` to read inside its transaction.
 *
 * Each page is its own query, so rows other requests write while the walk runs can shift the pages: a new row may or
 * may not be included, a row is never included twice, and a row deleted ahead of the walk's position can let one
 * other row slip past. Walks here are jobs that run again (a cron) or are retried, so they catch it next time.
 */
export async function findAll<TSlug extends CollectionSlug, TSelect extends SelectType>(
  payload: Payload,
  options: FindAllOptions<TSlug, TSelect>,
  pageSize = FIND_ALL_PAGE_SIZE,
): Promise<Array<TransformCollectionWithSelect<TSlug, TSelect>>> {
  if (!Number.isInteger(pageSize) || pageSize < 1)
    throw new Error(`findAll needs a page size of at least 1, not ${pageSize}.`)
  const timestamps = payload.collections?.[options.collection]?.config.timestamps !== false
  const sort = walkOrder(options.sort, timestamps)
  // The callers' types come from the signature: inside, Payload's types for every collection at once are too big
  // for the compiler, so the call itself is untyped.
  const find = payload.find.bind(payload) as unknown as (args: Record<string, unknown>) => Promise<{ docs: Array<TransformCollectionWithSelect<TSlug, TSelect>> }>
  const docs: Array<TransformCollectionWithSelect<TSlug, TSelect>> = []
  const seen = new Set<string>()
  for (let page = 1; ; page++) {
    const found = await find({ ...options, sort, limit: pageSize, page, pagination: false })
    for (const doc of found.docs) {
      const id = String((doc as { id?: unknown }).id)
      if (!seen.has(id)) {
        seen.add(id)
        docs.push(doc)
      }
    }
    if (found.docs.length < pageSize)
      return docs
  }
}
