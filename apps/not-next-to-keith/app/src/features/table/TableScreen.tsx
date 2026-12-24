import type { Wedding } from '@ld/not-next-to-keith-core'
import { coupleNames } from '@ld/not-next-to-keith-core'
import { useToast } from '@ld/ui'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { FacePicture } from '@/components/faces/Face'
import { HintIcon, UndoIcon } from '@/components/icons'
import { Screen, TitleBar } from '@/components/Screen'
import { Board } from './Board'
import { ClueList } from './ClueList'
import { HintPanel } from './HintPanel'
import { LESSONS } from './lessons'
import { PencilSheet } from './PencilSheet'
import { tipFor } from './tips'
import { Tray } from './Tray'
import { useDrag } from './use-drag'
import { useHints } from './use-hints'
import { useTable } from './use-table'

/** The playing screen: the table on top, and on the cream sheet below it the guests still standing and the clues. */
export function TableScreen({ wedding, subtitle, onBack, onSolved }: { wedding: Wedding, subtitle: string, onBack: () => void, onSolved: () => void }) {
  const board = useRef<HTMLDivElement>(null)
  const toast = useToast()
  const table = useTable(wedding, onSolved)
  const hints = useHints(wedding, table)
  const [pencilChair, setPencilChair] = useState<number | null>(null)
  const { dragging, pressable } = useDrag({
    board,
    seats: wedding.seats,
    onPickUp: table.pickUp,
    onDrop: (person, chair, below) => {
      if (chair !== null)
        table.dropInto(person, chair)
      else if (below)
        table.dropBack(person)
      else
        table.putDown()
    },
  })

  const lesson = LESSONS[wedding.id]
  const hasMoved = table.state.playing.before.length > 0
  const lit = hints.open?.chairs ?? (hasMoved ? [] : lesson?.pointsAt ?? [])
  const couple = coupleNames(wedding.couple)

  useEscape(table.state.held !== null, table.putDown)

  return (
    <Screen onBack={onBack}>
      <TitleBar
        title={couple}
        subtitle={lesson?.subtitle ?? subtitle}
        onBack={onBack}
        end={lesson
          ? null
          : <button type="button" className="btn btn-secondary btn-circle h-12 w-12 p-0" aria-label="Ask Nan for a hint" onClick={hints.ask}><HintIcon /></button>}
      />
      <div className="relative shrink-0">
        <Board
          ref={board}
          wedding={wedding}
          table={table}
          dragging={dragging}
          pressable={pressable}
          lit={lit}
          onPencil={setPencilChair}
          onCouple={() => toast.push(`${couple} stay put. It’s their day.`)}
        />
        {table.canUndo
          ? <button type="button" className="btn btn-evening btn-circle absolute bottom-3 right-2.5 h-12 w-12 p-0" aria-label="Undo" onClick={table.undo}><UndoIcon /></button>
          : null}
      </div>
      {lesson ? <NanSays words={lesson.says(table.state)} /> : null}
      <div className="relative flex min-h-0 flex-1 flex-col rounded-t-[1.75rem] bg-base-100 text-base-content">
        {hints.open
          ? <HintPanel wedding={wedding} table={table} hints={hints} />
          : (
              <>
                <div className="shrink-0 px-[1.125rem] pt-2.5">
                  <Tray wedding={wedding} table={table} dragging={dragging} pressable={pressable} hopping={lesson !== undefined && !hasMoved} />
                </div>
                <div className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-[1.125rem] pb-4 pt-0.5">
                  {lesson ? <h2 className="mb-2 text-lg font-extrabold">{lesson.heading}</h2> : null}
                  <ClueList wedding={wedding} table={table} />
                  <p className="mt-3 text-center text-base text-ink">{tipFor(wedding, table.state, table.showsClashes)}</p>
                </div>
              </>
            )}
      </div>
      <p className="sr-only" role="status">{table.announcement}</p>
      <PencilSheet wedding={wedding} table={table} chair={pencilChair} onClose={() => setPencilChair(null)} />
      {dragging ? <InTheAir person={dragging.person} finger={dragging.finger} /> : null}
    </Screen>
  )
}

/** Escape puts down whoever is picked up. */
function useEscape(active: boolean, onEscape: () => void) {
  useEffect(() => {
    if (!active)
      return
    const listen = (event: KeyboardEvent) => {
      if (event.key === 'Escape')
        onEscape()
    }
    window.addEventListener('keydown', listen)
    return () => window.removeEventListener('keydown', listen)
  }, [active, onEscape])
}

/** What Nan says over an introduction wedding. */
function NanSays({ words }: { words: string }) {
  return (
    <div className="mx-[1.125rem] mb-3 flex shrink-0 items-center gap-3 rounded-3xl bg-secondary px-3 py-1.5 text-secondary-content">
      <FacePicture person="nan" size={56} />
      <p className="text-[1.0625rem] font-bold leading-snug">{`“${words}”`}</p>
    </div>
  )
}

/** A dragged guest, a fifth bigger and just above the finger so it never covers them. */
function InTheAir({ person, finger }: { person: Parameters<typeof FacePicture>[0]['person'], finger: { x: number, y: number } }) {
  return createPortal(
    <div
      className="pointer-events-none fixed left-0 top-0 z-50"
      style={{ transform: `translate(${finger.x}px, ${finger.y - 18}px) translate(-50%, -50%) scale(1.2)` }}
    >
      <FacePicture person={person} size={64} />
    </div>,
    document.body,
  )
}
