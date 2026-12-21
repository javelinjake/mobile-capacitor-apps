import { foldName } from '@ld/utils/search/fold'

/** A stable, readable id from a name: "N'Golo Kanté" reads "ngolo-kante". */
export function slug(name: string): string {
  return foldName(name.replace(/['’.]/g, '')).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'unnamed'
}

/** A name as two sources should agree on it. */
export const matchKey = (name: string): string => foldName(name)

/** The first of `slug`, `slug-suffix`, `slug-2`, ... that `taken` does not hold. */
export function freeId(name: string, taken: { has: (id: string) => boolean }, suffix?: string): string {
  const base = slug(name)
  if (!taken.has(base))
    return base
  if (suffix && !taken.has(`${base}-${suffix}`))
    return `${base}-${suffix}`
  let n = 2
  while (taken.has(`${base}-${n}`))
    n += 1
  return `${base}-${n}`
}
