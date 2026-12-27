/**
 * Whether the F was in the game's name when the game was last open. The first screen draws the name before it can read the
 * village, and an F that came or went a moment later would look like a mistake.
 */
const KEY = 'lf-has-f'

export function hadF(): boolean {
  try {
    return localStorage.getItem(KEY) === 'yes'
  }
  catch {
    return false
  }
}

let kept: boolean | null = null
/** Call it as often as you like: it only writes when it has changed. */
export function rememberF(hasF: boolean) {
  if (hasF === kept)
    return
  kept = hasF
  try {
    localStorage.setItem(KEY, hasF ? 'yes' : 'no')
  }
  catch {
    // No storage, and the name is only wrong for a moment.
  }
}
