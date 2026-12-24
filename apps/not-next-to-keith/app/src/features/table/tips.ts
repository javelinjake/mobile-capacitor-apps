import type { Wedding } from '@ld/not-next-to-keith-core'
import type { TableState } from './table-state'
import { cluesAbout, inWords, isFull, isSolved, nameOf } from '@ld/not-next-to-keith-core'

function capital(words: string): string {
  return words[0]!.toUpperCase() + words.slice(1)
}

/** The one line of help at the bottom of the clues. It is about whatever the player is doing now. */
export function tipFor(wedding: Wedding, state: TableState, showsClashes: boolean): string {
  const { playing, held } = state
  if (showsClashes && isSolved(wedding, playing.seating))
    return 'Nobody move.'
  if (held) {
    const count = cluesAbout(wedding, held).length
    if (count === 0)
      return `${nameOf(held)}’s picked up, and not fussy.`
    return `${nameOf(held)}’s picked up. ${capital(inWords(count))} ${count === 1 ? 'clue is' : 'clues are'} outlined.`
  }
  if (isFull(wedding, playing.seating))
    return showsClashes ? 'Everyone’s sitting. Not everyone’s happy.' : 'Everyone’s sitting. Happy with that?'
  if (playing.before.length === 0)
    return 'Drag them to a chair, or tap and tap'
  if (Object.keys(playing.pencil).length === 0)
    return 'Tap an empty chair to pencil somebody in'
  return 'Tap a clue to see it in plain words'
}
