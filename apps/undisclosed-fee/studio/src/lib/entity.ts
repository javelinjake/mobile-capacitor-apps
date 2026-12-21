import type { EntityHit } from '@/lib/api'

/** A person's dates and clubs, to tell namesakes apart. */
export function describeEntity(hit: EntityHit): string {
  const parts = [
    hit.born ? `b. ${hit.born.slice(0, 4)}` : null,
    hit.fame === null ? 'no fame' : `fame ${Math.round(hit.fame)}`,
    hit.clubs.length > 0 ? hit.clubs.slice(0, 4).join(', ') + (hit.clubs.length > 4 ? '...' : '') : null,
  ]
  return parts.filter(Boolean).join(' · ')
}
