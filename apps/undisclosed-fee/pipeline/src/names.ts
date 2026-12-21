import { matchKey } from '@ld/ingest'

/** Whether a thing's Wikipedia article is the one its bare name leads to: the namesake a reader means by the name alone. */
export function isPrimaryArticle(meta: Record<string, unknown>, name: string): boolean {
  return typeof meta.article === 'string' && matchKey(meta.article) === matchKey(name)
}
