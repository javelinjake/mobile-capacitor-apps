import type { Career } from '@/lib/api'

const years = (c: Career) => (c.start || c.end ? ` ${c.start ?? '?'}–${c.end ?? ''}` : '')

/** A career as one line: "Everton 1991–1993, Liverpool 1987–1991, managed Newcastle 2003–2004". */
export function careerLine(career: Career[], max = 8): string {
  const parts = career.map(c => `${c.relation === 'managed' || c.relation === 'managed_country' ? 'managed ' : c.relation === 'played_for_country' ? 'for ' : ''}${c.object}${years(c)}`)
  return parts.length > max ? `${parts.slice(0, max).join(', ')} and ${parts.length - max} more` : parts.join(', ')
}
