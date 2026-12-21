import type { PartDefinition } from '@ld/brick-car-core'
import { CATEGORIES, partsIn } from '@ld/brick-car-core'
import { useEffect, useRef, useState } from 'react'
import { partThumbnail } from '@/lib/engine/thumbnails'

function Thumb({ part, colour }: { part: PartDefinition, colour: string }) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    // Drawn after first paint so opening the tray never waits on thirty pictures.
    const id = requestAnimationFrame(() => setUrl(partThumbnail(part, colour)))
    return () => cancelAnimationFrame(id)
  }, [part, colour])
  return url ? <img src={url} alt="" className="h-10 w-14 object-contain" draggable={false} /> : <div className="h-10 w-14" />
}

/**
 * The parts tray: big category tabs and a row of large part cards. Every part is always available, as many times as
 * you like. A touch that starts here scrolls the tray; it never turns the camera, because the tray is its own layer.
 */
export function PartTray({ category, onCategory, chosen, onChoose, colour }: {
  category: string
  onCategory: (id: string) => void
  chosen: string | null
  onChoose: (id: string | null) => void
  colour: string
}) {
  const scroller = useRef<HTMLDivElement>(null)
  const parts = partsIn(category as never)

  return (
    <div className="panel flex flex-col gap-1 rounded-b-none border-x-0 border-b-0 px-2 pb-1 pt-1" style={{ paddingBottom: 'max(0.25rem, var(--safe-bottom))', paddingLeft: 'max(0.5rem, var(--safe-left))', paddingRight: 'max(0.5rem, var(--safe-right))' }}>
      <div className="flex gap-1 overflow-x-auto" role="tablist" aria-label="Part types">
        {CATEGORIES.map(item => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={item.id === category}
            className={`btn-nav !min-h-9 shrink-0 !px-3 !text-xs ${item.id === category ? '!bg-secondary !text-secondary-content' : ''}`}
            onClick={() => onCategory(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div ref={scroller} className="flex gap-2 overflow-x-auto py-1" role="listbox" aria-label="Parts" style={{ touchAction: 'pan-x' }}>
        {parts.map(part => (
          <button
            key={part.id}
            type="button"
            role="option"
            aria-selected={chosen === part.id}
            aria-label={part.label}
            data-part={part.id}
            onClick={() => onChoose(chosen === part.id ? null : part.id)}
            className={`flex min-h-[4.5rem] w-[4.75rem] shrink-0 flex-col items-center justify-center rounded-xl border-2 px-1 py-1 ${chosen === part.id ? 'border-success bg-success/20' : 'border-secondary/40 bg-base-100'}`}
          >
            <Thumb part={part} colour={colour} />
            <span className="text-center text-[0.65rem] font-bold leading-tight">{part.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
