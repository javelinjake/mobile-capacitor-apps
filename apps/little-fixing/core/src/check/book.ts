import type { Said } from './words'
import { atTheGate, blankLines, BOOK, bookSays, bookShellWords, bookWords, PUZZLES, PUZZLES_WHY, STILL_CHANGES } from '../story/book'

/** Everything on the page that adds it all up, and what everybody says at your gate. The scene there is read with the rest. */
export function inTheBooksWords(): Said[] {
  const said = [
    BOOK,
    PUZZLES,
    PUZZLES_WHY,
    blankLines(1),
    blankLines(12),
    ...STILL_CHANGES,
    ...[...Object.values(bookWords), ...Object.values(bookShellWords)].flatMap(words => Object.values(words)),
    ...Object.values(bookSays).flatMap(({ title, says }) => [title, ...says]),
    ...Object.values(atTheGate),
  ]
  return said.map(words => ({ from: 'the book', words }))
}
