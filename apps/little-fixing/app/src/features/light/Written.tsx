import type { Sign } from '@ld/little-fixing-core'
import { signsAloud, signsOf } from '@ld/little-fixing-core'

/** Every letter of a message by the word it is in, and how far along the whole of it it comes. */
function wordsIn(message: string): { at: number, letter: string }[][] {
  const letters = [...message].map((letter, at) => ({ at, letter }))
  return message.split(' ').map((word, index, all) => {
    const from = all.slice(0, index).join(' ').length + (index > 0 ? 1 : 0)
    return letters.slice(from, from + word.length)
  })
}

/** Everything it flashed, written down: each letter in its flashes, and which it is, once you know. */
export function Written({ words, known, on }: { words: string, known: string, on: string | null }) {
  // Only the first of a letter you do not know is the one you are on.
  const now = on === null ? -1 : words.indexOf(on)
  return (
    <ol className="lf-written" aria-label="What it’s saying">
      {wordsIn(words).map(word => (
        <li key={word[0]!.at}>
          <ol>
            {word.map(({ at, letter }) => <Letter key={at} letter={letter} isKnown={known.includes(letter)} isOn={at === now} />)}
          </ol>
        </li>
      ))}
    </ol>
  )
}

function Letter({ letter, isKnown, isOn }: { letter: string, isKnown: boolean, isOn: boolean }) {
  const signs = signsOf(letter)
  return (
    <li className="lf-letter" aria-current={isOn ? 'step' : undefined}>
      <span className="sr-only">{isKnown ? letter : `${signsAloud(signs)}.`}</span>
      <span aria-hidden="true">{isKnown ? letter : '?'}</span>
      <Signs signs={signs} />
    </li>
  )
}

/** A dot for a short one, and a bar for a long one. */
export function Signs({ signs }: { signs: readonly Sign[] }) {
  const placed = signs.map((sign, at) => ({ sign, at }))
  return (
    <span className="lf-signs" aria-hidden="true">
      {placed.map(({ sign, at }) => <i key={at} data-long={sign === '-' || undefined} />)}
    </span>
  )
}
