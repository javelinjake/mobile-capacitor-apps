import type { BookShell, Shell as Printed, Save } from '@ld/little-fixing-core'
import type { Shell } from '@/lib/prefs'
import { book, bookShells, bookShellWords, isBookOut, SHELL_TAKES, shells, village } from '@ld/little-fixing-core'

export const SHELL_NAMES: Record<Shell, string> = { sand: 'Sand', sea: 'Sea', coral: 'Coral', leaf: 'Leaf', night: 'Night', wood: bookShellWords.wood.name, silk: bookShellWords.silk.name, glow: bookShellWords.glow.name, brass: bookShellWords.brass.name }

export interface ShellRow {
  id: Shell
  isYours: boolean
  /** How it is earned. */
  how: string
  /** "Yours from the start", "Yours. In use" or "3 of 5". */
  far: string
}

/** One earned by printing things in its own plastic. */
const printed = ({ id, plastic, fitted, isYours }: Printed) => ({ id, isYours, how: id === 'sand' ? `Printed in ${plastic}` : `Fit five things in ${plastic}`, so: `${fitted} of ${SHELL_TAKES}` })
/** One earned by filling in the book. */
const outOfTheBook = (done: number) => ({ id, at, isYours }: BookShell) => ({ id, isYours, how: bookShellWords[id].share, so: `${done} of ${at}` })

/**
 * Everything the handheld can be printed in. The one you are wearing is yours, even when it was another village that earned
 * it. Nothing is said about the ones out of the book before there is a book.
 */
export function shellRows(save: Save, worn: Shell): ShellRow[] {
  const { done } = book(village, save)
  const all = [...shells(save).map(printed), ...bookShells(village, save).filter(({ id, isYours }) => isBookOut(save) || isYours || id === worn).map(outOfTheBook(done))]
  return all.map(({ id, how, so, ...shell }) => {
    const isYours = shell.isYours || id === worn
    return { id, isYours, how, far: !isYours ? so : id === worn ? 'Yours. In use' : id === 'sand' ? 'Yours from the start' : 'Yours' }
  })
}
