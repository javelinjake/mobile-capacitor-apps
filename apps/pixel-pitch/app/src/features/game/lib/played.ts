import type { Cabinet } from '@ld/pixel-pitch-core'

const KEY = 'pp-played'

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
 * Whether this device has started a play of this arcade game before. Once it has, the game's intro is short (best,
 * medals, Start) and the rules move behind an info button. Only a display choice: nothing here is game state.
 */
export function hasPlayed(cabinet: Cabinet) {
  return read().includes(cabinet)
}

export function markPlayed(cabinet: Cabinet) {
  const list = read()
  if (list.includes(cabinet))
    return
  try {
    localStorage.setItem(KEY, JSON.stringify([...list, cabinet]))
  }
  catch {
    // Not saved: the long intro shows again next time, which is harmless.
  }
}
