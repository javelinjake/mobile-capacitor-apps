// How numbers and words look on the screens.

export const percent = (share: number | null | undefined, digits = 1) => share === null || share === undefined ? '-' : `${(share * 100).toFixed(digits)}%`

export const fee = (millions: number) => `£${millions}m`

/** A template or flag id as words: "played-for-both" reads "played for both". */
export const words = (id: string) => id.replace(/[-_]/g, ' ')

const STATUS_TONE: Record<string, string> = {
  draft: 'badge-ghost',
  flagged: 'badge-warning',
  approved: 'badge-success',
  scheduled: 'badge-info',
  used: 'badge-neutral',
  rejected: 'badge-error',
  retired: 'badge-ghost',
}

export const statusTone = (status: string) => STATUS_TONE[status] ?? 'badge-ghost'

/** A server time ("2026-12-04 11:40:13.12+00") as a short local one. */
export function when(at: string | null | undefined): string {
  if (!at)
    return '-'
  // Postgres writes the offset as "+00"; a browser wants "+00:00".
  const date = new Date(at.replace(' ', 'T').replace(/([+-]\d\d)$/, '$1:00'))
  return Number.isNaN(date.getTime()) ? at : date.toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

/** A YYYY-MM-DD game day as "Fri 4 Dec 2026". The day is a date, not a moment, so it is read in UTC. */
export function dayLabel(day: string): string {
  const date = new Date(`${day}T00:00:00Z`)
  return Number.isNaN(date.getTime()) ? day : date.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
}
