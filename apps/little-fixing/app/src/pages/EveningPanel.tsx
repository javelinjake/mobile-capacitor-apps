import type { PageProps } from '@/components/page-props'
import { createDice, eveningOver, find, smallThing, smallWords, thinkingOf, village } from '@ld/little-fixing-core'
import { useState } from 'react'
import { Icon } from '@/components/Icon'
import { Panel } from '@/components/Panel'
import { sound } from '@/lib/sound'

const { clueWords, eveningWords } = smallWords

/**
 * An evening with somebody, who is thinking of something you made. They say one thing about it at a time: a wrong guess gets
 * you the next, and so does asking. The last all but tells you, and nobody is counting.
 */
export function EveningPanel({ shown: { save }, page, style, play }: PageProps<'evening'>) {
  const [rounds] = useState(() => thinkingOf.thinkOf(village, save, createDice(save, page.thing)))
  const [at, setAt] = useState(0)
  const [heard, setHeard] = useState(1)
  const [wrong, setWrong] = useState<readonly string[]>([])
  const [isRight, setRight] = useState(false)
  const who = smallThing(page.thing)!.who
  const round = rounds[at]
  const isLast = at >= rounds.length - 1
  const finish = () => play.act(eveningOver)
  const hearMore = () => setHeard(Math.min(heard + 1, round!.clues.length))

  function guess(id: string) {
    if (isRight || wrong.includes(id))
      return
    if (id === round!.answer) {
      sound.play('find')
      return setRight(true)
    }
    sound.play('drawer')
    setWrong([...wrong, id])
    hearMore()
  }
  function goOn() {
    if (isLast)
      return finish()
    setAt(at + 1)
    setHeard(1)
    setWrong([])
    setRight(false)
  }

  const said = isRight ? eveningWords.yes[at % eveningWords.yes.length]! : wrong.length > 0 ? eveningWords.no : eveningWords.question
  return (
    <Panel
      key={at}
      title={who}
      beside={rounds.length > 0 ? `${at + 1} of ${rounds.length}` : undefined}
      style={style}
      onClose={isRight && isLast ? finish : play.closePage}
      footer={isRight || !round
        ? <button type="button" className="btn btn-primary flex-1" onClick={goOn}>{isLast ? eveningWords.last : eveningWords.next}</button>
        : (
            <>
              <button type="button" className="btn btn-outline px-4" onClick={play.closePage}>Not now</button>
              <button type="button" className="btn btn-primary min-w-0 flex-1 px-2" disabled={heard >= round.clues.length} onClick={hearMore}>{eveningWords.more}</button>
            </>
          )}
    >
      {round
        ? (
            <>
              <div role="status" className="lf-evening-said text-lg">
                <p className="text-xl">{said}</p>
                {round.clues.slice(0, heard).map(clue => <p key={clue}>{clueWords[clue](thinkingOf.FACTS[clue](village, round.answer))}</p>)}
              </div>
              <ul className="lf-evening-six" aria-label={eveningWords.question}>
                {round.options.map((id) => {
                  const isIt = isRight && id === round.answer
                  const isOut = wrong.includes(id)
                  return (
                    <li key={id}>
                      <button type="button" className="lf-choice lf-evening-one" aria-pressed={isIt} aria-disabled={isOut || isRight || undefined} data-out={isOut || undefined} onClick={() => guess(id)}>
                        <Icon id={id} times={2} />
                        <span className="min-w-0 flex-1 text-left">
                          {find(village, id).name}
                          {isOut ? <span className="sr-only">, not that one</span> : null}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </>
          )
        : null}
    </Panel>
  )
}
