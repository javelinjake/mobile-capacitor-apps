import type { LightAnswer, Sign } from '@ld/little-fixing-core'
import type { KeyboardEvent } from 'react'
import type { PageProps } from '@/components/page-props'
import { askedDev, letterLearnt, lightAnswered, messageWaiting, messageWords, village } from '@ld/little-fixing-core'
import { useState } from 'react'
import { MatPage } from '@/components/MatPage'
import { Night } from '@/features/light/Night'
import { Wheel } from '@/features/light/Wheel'
import { astrayWords, foundWords, fromDevWords, HOW_TO, howFar, LIGHT_TITLE, LONGEST_READING, nextLetter } from '@/features/light/words'
import { Signs, Written } from '@/features/light/Written'
import { haptics } from '@/lib/feedback'
import { sound } from '@/lib/sound'
import { useCalm } from '@/lib/use-calm'

const TURNS: Record<string, Sign> = { 'ArrowLeft': '.', '.': '.', 'ArrowRight': '-', '-': '-' }
const BACK = ['ArrowDown', 'Backspace']

/**
 * Talking to the other light. What it flashes is all written down, so nothing here is quick: you follow each letter you do
 * not know round the wheel, short to the left and long to the right, and then you say something back. A letter you have
 * found is yours from then on, on this page or any after it, and so is a page you walk away from half way.
 */
export function LightPanel({ shown: { save }, style, play }: PageProps<'light'>) {
  const isCalm = useCalm()
  // What it was saying when you walked up. Once you have answered, it says something else.
  const [message] = useState(() => messageWaiting(save)!)
  const [followed, follow] = useState<Sign[]>([])
  const [told, tell] = useState<string>(HOW_TO)
  const [answered, setAnswered] = useState<LightAnswer | null>(null)
  const words = messageWords[message.id]
  const known = save.flashes.letters
  const letter = nextLetter(message.words, known)
  const isAstray = letter !== null && howFar(letter, followed) === 'astray'

  function turn(sign: Sign) {
    if (letter === null || isAstray)
      return
    const now = [...followed, sign]
    const far = howFar(letter, now)
    haptics.tick('light')
    if (far === 'there') {
      sound.play('wheel-stops')
      play.act(before => letterLearnt(before, letter), true)
      tell(foundWords(letter))
      follow([])
      return
    }
    sound.play('wheel')
    follow(now)
    if (far === 'astray')
      tell(astrayWords(now))
  }
  function goBack() {
    if (letter === null || followed.length === 0)
      return
    sound.play('wheel')
    follow(followed.slice(0, -1))
    tell(HOW_TO)
  }
  function askDev() {
    play.act(before => askedDev(before, message.words), true)
    follow([])
    tell(fromDevWords)
  }
  function say(answer: LightAnswer) {
    sound.play('shutter')
    haptics.tick()
    // Kept at once, so closing the page while it answers loses nothing. What comes back is on this page, not said over it.
    play.act(before => ({ ...lightAnswered(village, before, message.id, answer.words), says: [] }), true)
    setAnswered(answer)
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    const sign = TURNS[event.key]
    if (letter === null || (!sign && !BACK.includes(event.key)))
      return
    event.preventDefault()
    if (event.repeat)
      return
    if (sign)
      turn(sign)
    else
      goBack()
  }

  const isRead = letter === null
  return (
    <MatPage
      title={LIGHT_TITLE}
      part={answered ? 'answered' : isRead ? 'read' : 'reading'}
      picture={<Night words={answered?.reply ?? message.words} isCalm={isCalm}>{isRead ? null : <Wheel followed={followed} />}</Night>}
      saying={answered ? answered.after : isRead ? words.read : told}
      longest={answered ? answered.after : isRead ? words.read : LONGEST_READING}
      style={style}
      isCalm={isCalm}
      onClose={play.closePage}
      onKeyDown={onKeyDown}
      foot={isRead
        ? <button type="button" className={`btn flex-1 ${answered ? 'btn-primary' : 'btn-outline'}`} onClick={play.closePage}>{answered ? 'Good night' : 'Think about it'}</button>
        : (
            <div className="lf-turns">
              <button type="button" className="btn btn-primary" aria-disabled={isAstray || undefined} onClick={() => turn('.')}>
                Short
                <Signs signs={['.']} />
              </button>
              <button type="button" className="btn btn-primary" aria-disabled={isAstray || undefined} onClick={() => turn('-')}>
                Long
                <Signs signs={['-']} />
              </button>
              <button type="button" className={`btn ${isAstray ? 'btn-accent' : 'btn-outline'}`} aria-disabled={followed.length === 0 || undefined} onClick={goBack}>Back</button>
              <button type="button" className="btn btn-outline" onClick={askDev}>Ask Dev</button>
              <button type="button" className="btn btn-outline" onClick={play.closePage}>Later</button>
            </div>
          )}
    >
      {answered
        ? (
            <dl className="lf-exchange">
              <dt>You</dt>
              <dd>{answered.words}</dd>
              <dt>The light</dt>
              <dd>{answered.reply}</dd>
            </dl>
          )
        : <Written words={message.words} known={known} on={letter} />}
      {isRead && !answered
        ? (
            <ul className="lf-answers flex flex-col gap-2" aria-label="Say something back">
              {words.answers.map(answer => <li key={answer.words}><button type="button" className="lf-choice w-full text-lg" onClick={() => say(answer)}>{answer.words}</button></li>)}
            </ul>
          )
        : null}
    </MatPage>
  )
}
