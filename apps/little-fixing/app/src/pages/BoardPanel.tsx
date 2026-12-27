import type { Card, Outcome, Save } from '@ld/little-fixing-core'
import type { PageProps } from '@/components/page-props'
import { boardWords, cardSeenTo, copyKey, oddCardAnswered, oddCardUp, papersOn, village } from '@ld/little-fixing-core'
import { useEffect, useRef, useState } from 'react'
import { Icon } from '@/components/Icon'
import { Panel } from '@/components/Panel'
import { OddOne } from '@/features/notices/OddOne'
import { cardWords } from '@/features/notices/words'
import { useKeptRoom } from '@/lib/use-kept-room'

/** The notice board on the high street: people’s cards, and all the other bits of paper. It is only ever read when you feel like it. */
export function BoardPanel({ shown: { save }, style, play }: PageProps<'board'>) {
  const { cards } = save
  const odd = oddCardUp(village, save)
  const [said, setSaid] = useState({ words: cards.length > 0 || odd ? boardWords.open : boardWords.noCards, times: 0 })
  const words = useRef<HTMLParagraphElement>(null)
  useKeptRoom(words, said)
  // The card has gone, and its button with it. What was under it is the next place to be.
  useEffect(() => {
    if (document.activeElement === document.body)
      words.current?.focus({ preventScroll: true })
  }, [said])

  /** What is said goes at the foot of the page, and not in a box over it. */
  function see(to: (save: Save) => Outcome) {
    const { says } = to(save)
    play.act(before => ({ ...to(before), says: [] }), true)
    setSaid(({ times }) => ({ words: says.map(({ who, words: line }) => who ? `“${line}”` : line).join(' '), times: times + 1 }))
  }

  return (
    <Panel
      title="Notice board"
      style={style}
      onClose={play.closePage}
      footer={(
        <>
          <p ref={words} tabIndex={-1} role="status" className="lf-said"><span key={said.times}>{said.words}</span></p>
          <button type="button" className="btn btn-outline self-end px-3" onClick={play.closePage}>That’s all</button>
        </>
      )}
    >
      <div className="lf-cork">
        {odd ? <OddOne save={save} card={odd} onAnswer={answer => see(before => oddCardAnswered(village, before, odd.id, answer))} /> : null}
        {cards.length > 0
          ? (
              <ul aria-label="Cards" className="flex flex-col gap-3">
                {cards.map(card => <li key={card.id}><OneCard save={save} card={card} onHandOver={() => see(before => cardSeenTo(village, before, card.id))} /></li>)}
              </ul>
            )
          : null}
        <ul aria-label="Other bits of paper" className="lf-scraps">
          {papersOn(save).map(notice => <li key={notice} className="lf-paper">{notice}</li>)}
        </ul>
      </div>
    </Panel>
  )
}

function OneCard({ save, card, onHandOver }: { save: Save, card: Card, onHandOver: () => void }) {
  const { asks, says, from, has } = cardWords(save, card)
  return (
    <article className="lf-paper lf-asks">
      <Icon id={copyKey({ item: card.item, finish: card.finish })} />
      <div className="min-w-0">
        <h2 className="text-lg">{asks}</h2>
        <p className="text-sm">{says}</p>
      </div>
      <div className="lf-asks-foot">
        <p>{from}</p>
        {has ? <p className="text-sm">{has}</p> : <button type="button" className="btn btn-primary px-3" aria-label={`Leave ${card.count === 1 ? 'it' : 'them'} with ${card.who}`} onClick={onHandOver}>Hand over</button>}
      </div>
    </article>
  )
}
