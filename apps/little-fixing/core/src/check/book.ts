import type { Said } from './words'
import { atTheGate, blankLines, BOOK, bookSays, bookNext, bookShellWords, bookWords, noTopWords, SAY_HELLO, STILL_CHANGES } from '../story/book'

/** Everything on the page that adds it all up, and what everybody says at your gate. The scene there is read with the rest. */
export function inTheBooksWords(): Said[] {
  const said = [
    BOOK,
    blankLines(1),
    blankLines(12),
    ...STILL_CHANGES,
    SAY_HELLO,
    ...Object.values(bookNext).map(words => typeof words === 'string' ? words : words('Wednesday', 'September')),
    ...[...Object.values(bookWords), ...Object.values(bookShellWords), ...Object.values(noTopWords)].flatMap(words => Object.values(words)),
    ...Object.values(bookSays).flatMap(({ title, says }) => [title, ...says]),
    ...Object.values(atTheGate),
  ]
  return said.map(words => ({ from: 'the book', words }))
}
