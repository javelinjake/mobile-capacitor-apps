const KEY = 'pp-seen-kits'

function read(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string') : []
  }
  catch {
    return []
  }
}

/**
 * The won or bought kits this device has already shown off, so a kit fresh from the League Pass says NEW in the club
 * look until it is tapped. Only a display choice: nothing here is game state.
 */
export function seenKits(): ReadonlySet<string> {
  return new Set(read())
}

export function markKitSeen(id: string) {
  const list = read()
  if (list.includes(id))
    return
  try {
    localStorage.setItem(KEY, JSON.stringify([...list, id]))
  }
  catch {
    // Private browsing: it says NEW again next time, which is harmless.
  }
}
