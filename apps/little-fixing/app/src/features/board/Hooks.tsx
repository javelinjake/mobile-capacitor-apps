import type { Part, Save } from '@ld/little-fixing-core'
import type { CSSProperties } from 'react'
import { isNeatJob, village } from '@ld/little-fixing-core'
import { useEffect, useRef } from 'react'
import { useCalm } from '@/lib/use-calm'
import { iconUrl, silhouetteUrl } from '@/world/art/icons'
import { pegName, pegState } from './peg-words'

/** The board itself: sixty hooks in the order of the story, each one a button. */
export function Hooks({ save, chosen, onChoose }: { save: Save, chosen: string | null, onChoose: (part: Part) => void }) {
  const board = useRef<HTMLUListElement>(null)
  const isCalm = useCalm()
  // On a short phone the board scrolls, and the newest thing may be a long way down it.
  useEffect(() => {
    board.current?.querySelector('[aria-current]')?.scrollIntoView?.({ block: 'nearest' })
  }, [])
  return (
    <ul ref={board} className="lf-pegs" aria-label="Hooks" data-calm={isCalm || undefined}>
      {village.parts.map(part => (
        <li key={part.id}>
          <button type="button" className="lf-peg" aria-label={pegName(save, part)} aria-current={part.id === chosen || undefined} onClick={() => onChoose(part)}>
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
      ))}
    </ul>
  )
}
