/**
 * Undoes a failed optimistic edit without undoing anything that happened since. `previous` is the value the edit
 * started from, `optimistic` what it put in the cache, and `current` what the cache holds now: maybe the optimistic
 * value still, maybe a newer answer from the server (a reward, a poll), maybe another optimistic edit made on top.
 *
 * Only the parts the failed edit still owns go back to `previous`: a value it wrote that is still the very same
 * value. The server's answers are parsed afresh, so nothing in them is ever the same object as the edit wrote, and
 * they are kept whole; an edit made on top keeps its own changes and loses only this one's. Returns `current` itself
 * when there is nothing to undo, so nothing re-renders.
 *
 * It walks plain objects only; an array, or anything else, is one value. Ask the server for the truth afterwards
 * anyway: an edit that failed may have failed because the server's state moved on.
 */
export function rollbackOwned<T>(previous: T, optimistic: T, current: T): T {
  let result = current
  for (const path of changedPaths(previous, optimistic, [])) {
    const parentPath = path.slice(0, -1)
    const key = path.at(-1)!
    const wrote = get(optimistic, path)
    const now = get(result, path)
    const owned = typeof wrote === 'object' && wrote !== null
      ? now === wrote
      : now === wrote && get(result, parentPath) === get(optimistic, parentPath)
    if (!owned)
      continue
    const parent = get(previous, parentPath)
    const had = isPlainObject(parent) && Object.hasOwn(parent, key)
    result = setIn(result, path, had ? (parent as Record<string, unknown>)[key] : undefined, !had)
  }
  return result
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    return false
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

/** The deepest places where `b` differs from `a`, walking into plain objects that both sides have. */
function changedPaths(a: unknown, b: unknown, at: string[]): string[][] {
  if (a === b)
    return []
  if (!isPlainObject(a) || !isPlainObject(b))
    return at.length === 0 ? [] : [at]
  const paths: string[][] = []
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)]))
    paths.push(...changedPaths(a[key], b[key], [...at, key]))
  return paths
}

function get(value: unknown, path: readonly string[]): unknown {
  let here = value
  for (const key of path) {
    if (!isPlainObject(here))
      return undefined
    here = here[key]
  }
  return here
}

function setIn<T>(root: T, path: readonly string[], value: unknown, remove: boolean): T {
  if (path.length === 0)
    return value as T
  if (!isPlainObject(root))
    return root
  const [key, ...rest] = path
  const copy: Record<string, unknown> = { ...root }
  if (rest.length === 0) {
    if (remove)
      delete copy[key]
    else
      copy[key] = value
  }
  else {
    copy[key] = setIn(root[key], rest, value, remove)
  }
  return copy as T
}
