import type { PartDefinition } from '@ld/brick-car-core'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { CATEGORIES, getDefinition, partsIn, quickParts } from '@ld/brick-car-core'
import { useEffect, useMemo, useRef, useState } from 'react'
import { partThumbnail } from '@/lib/engine/thumbnails'

/** A finger that goes this far sideways off a card (pixels) is carrying the piece out, not scrolling the list. */
const CARRY_PX = 12

/** The piece that stands for each tab. */
const FACES: Record<string, string> = {
  quick: 'brick_2x4',
  fitting: 'chassis_short',
  wheel: 'wheel_road',
  brick: 'brick_2x2',
  plate: 'plate_2x4',
  shaped: 'slope_wide',
  window: 'windscreen',
  tile: 'tile_2x2',
  power: 'engine_v8',
  detail: 'spoiler',
  beam: 'beam_1x6',
}

function Thumb({ part, colour, className }: { part: PartDefinition, colour: string, className: string }) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    // Drawn after first paint, so opening a tab never waits on its pictures.
    const id = requestAnimationFrame(() => setUrl(partThumbnail(part, colour)))
    return () => cancelAnimationFrame(id)
  }, [part, colour])
  return url ? <img src={url} alt="" className={`${className} object-contain`} draggable={false} /> : <div className={className} />
}

interface Props {
  category: string
  onCategory: (id: string) => void
  chosen: string | null
  onChoose: (id: string | null) => void
  colour: string
  recent: readonly string[]
  /** A piece is being carried out of the tray: where the finger is on the page. */
  onCarry: (id: string, x: number, y: number) => void
  /** The finger let go, or was lost (null). */
  onDrop: (at: { x: number, y: number } | null) => void
}

/**
 * The parts tray, down the left side: tabs with a picture of what is in them, and the pieces two across. Tap a piece
 * to choose it, or pull it sideways out of the tray and straight on to the car. Up and down scrolls the list.
 */
export function PartTray({ category, onCategory, chosen, onChoose, colour, recent, onCarry, onDrop }: Props) {
  const parts = useMemo(() => (category === 'quick' ? quickParts(recent) : partsIn(category as never)), [category, recent])
  const list = useRef<HTMLDivElement>(null)
  const press = useRef<{ id: string, pointer: number, x: number, y: number, carrying: boolean } | null>(null)
  const carried = useRef(false)

  useEffect(() => {
    list.current?.scrollTo({ top: 0 })
  }, [category])

  const down = (event: ReactPointerEvent<HTMLButtonElement>, id: string) => {
    carried.current = false
    if (!press.current)
      press.current = { id, pointer: event.pointerId, x: event.clientX, y: event.clientY, carrying: false }
  }
  const move = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const held = press.current
    if (!held || held.pointer !== event.pointerId)
      return
    const across = event.clientX - held.x
    if (!held.carrying && across > CARRY_PX && across > Math.abs(event.clientY - held.y)) {
      held.carrying = true
      carried.current = true
      event.currentTarget.setPointerCapture(event.pointerId)
    }
    if (held.carrying)
      onCarry(held.id, event.clientX, event.clientY)
  }
  const up = (event: ReactPointerEvent<HTMLButtonElement>, landed: boolean) => {
    const held = press.current
    if (!held || held.pointer !== event.pointerId)
      return
    press.current = null
    if (held.carrying)
      onDrop(landed ? { x: event.clientX, y: event.clientY } : null)
  }

  return (
    <aside className="flex h-full shrink-0 border-r-2 border-secondary bg-base-200" style={{ paddingLeft: 'var(--safe-left)' }} aria-label="Pieces">
      <div className="flex w-[4.25rem] flex-col gap-1 overflow-y-auto bg-base-300 p-1" role="tablist" aria-label="Part types" aria-orientation="vertical" style={{ paddingTop: 'max(0.25rem, var(--safe-top))', paddingBottom: 'max(0.25rem, var(--safe-bottom))' }}>
        {[{ id: 'quick', label: 'Quick' }, ...CATEGORIES].map((item) => {
          const face = getDefinition(FACES[item.id] ?? '')
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={item.id === category}
              onClick={() => onCategory(item.id)}
              className={`flex min-h-[3.4rem] shrink-0 flex-col items-center justify-center rounded-lg text-[0.68rem] font-extrabold leading-none ${item.id === category ? 'bg-secondary text-secondary-content' : 'text-base-content'}`}
            >
              {face && <Thumb part={face} colour={item.id === 'quick' ? 'yellow' : 'white'} className="h-8 w-11" />}
              {item.label}
            </button>
          )
        })}
      </div>
      <div ref={list} className="grid w-[10.5rem] auto-rows-min grid-cols-2 gap-1.5 overflow-y-auto p-1.5 lg:w-[16rem] lg:grid-cols-3" role="listbox" aria-label="Parts" style={{ touchAction: 'pan-y', paddingTop: 'max(0.375rem, var(--safe-top))', paddingBottom: 'max(0.375rem, var(--safe-bottom))' }}>
        {parts.map(part => (
          <button
            key={part.id}
            type="button"
            role="option"
            aria-selected={chosen === part.id}
            aria-label={part.label}
            data-part={part.id}
            onPointerDown={event => down(event, part.id)}
            onPointerMove={move}
            onPointerUp={event => up(event, true)}
            onPointerCancel={event => up(event, false)}
            onClick={() => {
              if (!carried.current)
                onChoose(chosen === part.id ? null : part.id)
            }}
            className={`flex min-h-[5rem] flex-col items-center justify-center rounded-lg border-2 px-0.5 py-1 ${chosen === part.id ? 'border-success bg-success/25' : 'border-transparent bg-base-100'}`}
          >
            <Thumb part={part} colour={colour} className="h-12 w-16" />
            <span className="text-center text-[0.68rem] font-bold leading-tight">{part.label}</span>
          </button>
        ))}
      </div>
    </aside>
  )
}
