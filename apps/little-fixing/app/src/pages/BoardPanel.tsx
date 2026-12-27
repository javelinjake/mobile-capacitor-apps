import type { Card, Save } from '@ld/little-fixing-core'
import type { PageProps } from '@/components/page-props'
import { boardWords, cardSeenTo, copyKey, noticesOn, village } from '@ld/little-fixing-core'
import { useEffect, useRef, useState } from 'react'
import { Icon } from '@/components/Icon'
import { Panel } from '@/components/Panel'
import { cardWords } from '@/features/notices/words'
import { useKeptRoom } from '@/lib/use-kept-room'

/** The notice board on the high street: people’s cards, and all the other bits of paper. It is only ever read when you feel like it. */
export function BoardPanel({ shown: { save }, style, play }: PageProps<'board'>) {
  const { cards } = save
  const [said, setSaid] = useState({ words: cards.length > 0 ? boardWords.open : boardWords.noCards, times: 0 })
  const words = useRef<HTMLParagraphElement>(null)
  useKeptRoom(words, said)
  // The card has gone, and its button with it. What was under it is the next place to be.
  useEffect(() => {
    if (document.activeElement === document.body)
      words.current?.focus({ preventScroll: true })
  }, [said])

  function handOver({ id }: Card) {
    const { says } = cardSeenTo(village, save, id)
    play.act(before => ({ ...cardSeenTo(village, before, id), says: [] }), true)
    setSaid(({ times }) => ({ words: says.map(line => line.words).join(' '), times: times + 1 }))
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
        {cards.length > 0
          ? (
              <ul aria-label="Cards" className="flex flex-col gap-3">
                {cards.map(card => <li key={card.id}><OneCard save={save} card={card} onHandOver={() => handOver(card)} /></li>)}
              </ul>
            )
          : null}
        <ul aria-label="Other bits of paper" className="lf-scraps">
          {noticesOn(save).map(notice => <li key={notice} className="lf-paper">{notice}</li>)}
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
