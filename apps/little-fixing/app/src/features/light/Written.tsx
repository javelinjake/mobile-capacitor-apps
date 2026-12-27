import type { Gap, Sign } from '@ld/little-fixing-core'
import { signsAloud, signsOf } from '@ld/little-fixing-core'

/** Every letter of a message by the word it is in, and how far along the whole of it it comes. */
function wordsIn(message: string): { at: number, letter: string }[][] {
  const letters = [...message].map((letter, at) => ({ at, letter }))
  return message.split(' ').map((word, index, all) => {
    const from = all.slice(0, index).join(' ').length + (index > 0 ? 1 : 0)
    return letters.slice(from, from + word.length)
  })
}

/** Everything it flashed, written down: each letter in its flashes, and which it is, once you know. A wave got in front of the `gaps`. */
export function Written({ words, known, on, gaps }: { words: string, known: string, on: string | null, gaps?: readonly Gap[] }) {
  // Only the first of a letter you do not know is the one you are on.
  const now = on === null ? -1 : words.indexOf(on)
  return (
    <ol className="lf-written" aria-label="What it’s saying">
      {wordsIn(words).map(word => (
        <li key={word[0]!.at}>
          <ol>
            {word.map(({ at, letter }) => <Letter key={at} letter={letter} isKnown={known.includes(letter)} isOn={at === now} gap={gaps?.find(gap => gap.letter === letter)} />)}
          </ol>
        </li>
      ))}
    </ol>
  )
}

function Letter({ letter, isKnown, isOn, gap }: { letter: string, isKnown: boolean, isOn: boolean, gap?: Gap }) {
  const isBehindAWave = gap !== undefined && !isKnown
  const signs = signsOf(letter).slice(0, isBehindAWave ? gap.caught : undefined)
  return (
    <li className="lf-letter" aria-current={isOn ? 'step' : undefined}>
      <span className="sr-only">{isKnown ? letter : `${signsAloud(signs)}${isBehindAWave ? ', and then spray' : ''}.`}</span>
      <span aria-hidden="true">{isKnown ? letter : '?'}</span>
      <span className="flex items-center gap-0.5">
        <Signs signs={signs} />
        {isBehindAWave ? <span className="lf-light-spray" aria-hidden="true" /> : null}
      </span>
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
