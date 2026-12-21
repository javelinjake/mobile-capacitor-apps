import { describe, expect, it } from 'vitest'
import { recallThumbnail, rememberThumbnail, THUMBNAIL_CACHE_LIMIT } from '@/features/garage/use-car-thumbnail'

describe('car pictures kept in memory', () => {
  it('keeps at most the limit, dropping the least recently used first', () => {
    for (let i = 0; i < THUMBNAIL_CACHE_LIMIT; i++)
      rememberThumbnail(`rev_${i}`, `data:${i}`)
    // Looking at the first one makes it recent, so the second is the one to go.
    expect(recallThumbnail('rev_0')).toBe('data:0')
    for (let i = THUMBNAIL_CACHE_LIMIT; i < THUMBNAIL_CACHE_LIMIT + 10; i++)
      rememberThumbnail(`rev_${i}`, `data:${i}`)
    expect(recallThumbnail('rev_0')).toBe('data:0')
    expect(recallThumbnail('rev_1')).toBeUndefined()
    const kept = Array.from({ length: THUMBNAIL_CACHE_LIMIT + 10 }, (_, i) => recallThumbnail(`rev_${i}`)).filter(Boolean)
    expect(kept).toHaveLength(THUMBNAIL_CACHE_LIMIT)
  })
})
