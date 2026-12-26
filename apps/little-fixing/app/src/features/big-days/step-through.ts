/**
 * Where an arrow goes on a page with things to choose from in rows. Left and right go from one to the next and on to the next
 * row, up and down go to the nearest in the row above or below, and the first arrow of all goes to the first of them. Null
 * when it is no arrow, or there is nothing that way.
 */
export function stepThrough(rows: readonly (readonly string[])[], from: string | null, key: string): string | null {
  const all = rows.flat()
  if (!key.startsWith('Arrow'))
    return null
  if (from === null || !all.includes(from))
    return all[0] ?? null
  if (key === 'ArrowLeft' || key === 'ArrowRight')
    return all[all.indexOf(from) + (key === 'ArrowLeft' ? -1 : 1)] ?? null
  const row = rows.findIndex(ways => ways.includes(from))
  const to = rows[row + (key === 'ArrowUp' ? -1 : 1)]
  return to?.[Math.min(rows[row]!.indexOf(from), to.length - 1)] ?? null
}
