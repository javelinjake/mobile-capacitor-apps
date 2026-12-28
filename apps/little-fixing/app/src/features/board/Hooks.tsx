import type { Part, Save } from '@ld/little-fixing-core'
import type { CSSProperties } from 'react'
import { isNeatJob, village } from '@ld/little-fixing-core'
import { useEffect, useRef } from 'react'
import { useCalm } from '@/lib/use-calm'
import { iconUrl, silhouetteUrl } from '@/world/art/icons'
import { countedIn, rowsUp } from './peg-rows'
import { pegName, pegState } from './peg-words'

/** The board itself: sixty hooks in the order of the story, each one a button. Under them is a row for side quests, and one for every village you have been to. */
export function Hooks({ save, chosen, onChoose }: { save: Save, chosen: string | null, onChoose: (part: Part) => void }) {
  const board = useRef<HTMLDivElement>(null)
  const isCalm = useCalm() || undefined
  // On a short phone the board scrolls, and the newest thing may be a long way down it.
  useEffect(() => {
    board.current?.querySelector('[aria-current]')?.scrollIntoView?.({ block: 'nearest' })
  }, [])
  const rows = rowsUp(save)
  const hook = (part: Part) => <Hook key={part.id} save={save} part={part} isChosen={part.id === chosen} onChoose={onChoose} />
  return (
    <div ref={board} className="lf-board" data-more={rows.length > 0 || undefined}>
      <ul className="lf-pegs" aria-label="Hooks" data-calm={isCalm}>{village.parts.map(hook)}</ul>
      {rows.map(row => (
        <section key={row.id}>
          <h2 className="lf-pegs-name">
            <span>{row.name}</span>
            <span className="shrink-0">{countedIn(save, row)}</span>
          </h2>
          <ul className="lf-pegs" aria-label={`Hooks for ${row.name}`} data-calm={isCalm}>{row.parts.map(hook)}</ul>
        </section>
      ))}
    </div>
  )
}

function Hook({ save, part, isChosen, onChoose }: { save: Save, part: Part, isChosen: boolean, onChoose: (part: Part) => void }) {
  return (
    <li>
      <button type="button" className="lf-peg" aria-label={pegName(save, part)} aria-current={isChosen || undefined} onClick={() => onChoose(part)}>
        <span className="lf-peg-hook" data-brass={isNeatJob(village, save, part.id) || undefined} />
        {pegState(save, part.id) === 'made'
          ? (
              <>
                <span className="lf-peg-shadow" />
                <img src={iconUrl(part.id)} alt="" draggable={false} />
              </>
            )
          : <span className="lf-peg-gap" style={{ '--shape': `url("${silhouetteUrl(part.id, 'black')}")` } as CSSProperties} />}
      </button>
    </li>
  )
}
