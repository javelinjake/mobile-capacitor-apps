const SECOND = 1000
const MINUTE = 60 * SECOND
const HOUR = 60 * MINUTE
/** Past this a countdown is in days and hours: "2d 14h" says more than "62h 13m". */
const DAYS_FROM = 48 * HOUR

/** A countdown in words that keep one width as it ticks: "2d 14h", "3h 04m", then "9:05" in the last hour. */
export function countdownWords(ms: number) {
  const total = Math.max(0, Math.ceil(ms / SECOND))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  if (ms >= DAYS_FROM)
    return `${Math.floor(hours / 24)}d ${hours % 24}h`
  return hours > 0 ? `${hours}h ${String(minutes).padStart(2, '0')}m` : `${minutes}:${String(total % 60).padStart(2, '0')}`
}
