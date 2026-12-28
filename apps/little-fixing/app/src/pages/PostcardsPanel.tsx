import type { PageProps } from '@/components/page-props'
import { letterWords, postcardWall } from '@ld/little-fixing-core'
import { useState } from 'react'
import { Panel } from '@/components/Panel'
import { Paper } from '@/features/letters/Paper'
import { nameOf } from '@/features/letters/words'
import { sound } from '@/lib/sound'
import { postcardUrl } from '@/world/art/postcards'

const intoSight = (card: HTMLElement | null) => card?.scrollIntoView?.({ block: 'center' })

/** The cork over your bed: the last postcard from everywhere that has sent one. It never says who has not. */
export function PostcardsPanel({ shown: { save }, style, play }: PageProps<'postcards'>) {
  const [picked, pick] = useState<string | null>(null)
  /** The one you have just read, so that you carry on from there and not from the top of all twenty-four. */
  const [last, setLast] = useState<string | null>(null)
  const cards = postcardWall(save).flatMap((card) => {
    const id = card && `postcard:${card.letter.number}:${card.arrived}:${card.go}`
    const words = id ? letterWords(id) : undefined
    return id && words && typeof words.from !== 'string' ? [{ id, words, from: words.from }] : []
  })
  const open = cards.find(({ id }) => id === picked)

  function turnOver(id: string | null) {
    sound.play('page')
    pick(id)
    if (id)
      setLast(id)
  }

  if (open) {
    return (
      <Panel key={open.id} title={open.words.about} style={style} onClose={() => turnOver(null)} footer={<button type="button" className="btn btn-primary flex-1" onClick={() => turnOver(null)}>Back to the wall</button>}>
        <Paper letter={open.words} />
      </Panel>
    )
  }
  return (
    <Panel title="Postcards" beside={`${cards.length} up`} style={style} onClose={play.closePage} footer={<button type="button" className="btn btn-primary flex-1" onClick={play.closePage}>Step back</button>}>
      <ul className="lf-postcards" aria-label="Postcards">
        {cards.map(({ id, words, from }) => (
          <li key={id}>
            <button type="button" className="lf-pinned" data-autofocus={id === last || undefined} ref={id === last ? intoSight : undefined} onClick={() => turnOver(id)}>
              <img src={postcardUrl(from.picture)} alt="" width={96} height={64} />
              <span>{from.place}</span>
              <span className="sr-only">{`, from ${nameOf(words)}`}</span>
            </button>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
