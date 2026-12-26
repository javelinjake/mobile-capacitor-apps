import type { Find, Save } from '@ld/little-fixing-core'
import type { CSSProperties } from 'react'
import { useEffect, useRef } from 'react'
import { iconUrl, silhouetteUrl } from '@/world/art/icons'
import { ROWS, spaceName } from './find-words'

/** A wooden tray with a space for each of the 24, each one a button. What is still to come has left its shape in the sand. */
export function Tray({ save, chosen, onChoose }: { save: Save, chosen: Find | null, onChoose: (find: Find) => void }) {
  const tray = useRef<HTMLDivElement>(null)
  useEffect(() => {
    tray.current?.querySelector('[aria-current]')?.scrollIntoView?.({ block: 'nearest' })
  }, [])
  return (
    <div ref={tray} className="lf-tray">
      {ROWS.map(({ from, title, finds }) => (
        <section key={from} aria-label={title}>
          <h2 className="lf-tray-title">{title}</h2>
          <ul className="lf-tray-row">
            {finds.map(find => (
              <li key={find.id}>
                <button type="button" className="lf-find" aria-label={spaceName(save, find)} aria-current={find === chosen || undefined} onClick={() => onChoose(find)}>
                  {save.finds[find.id]
                    ? <img src={iconUrl(find.id)} alt="" draggable={false} />
                    : <span className="lf-find-gap" style={{ '--shape': `url("${silhouetteUrl(find.id, 'black')}")` } as CSSProperties} />}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
