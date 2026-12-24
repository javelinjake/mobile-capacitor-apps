import type { Wedding } from '@ld/not-next-to-keith-core'
import type { useHints } from './use-hints'
import type { Table } from './use-table'
import { clueStates } from '@ld/not-next-to-keith-core'
import { useEffect, useRef } from 'react'
import { FacePicture } from '@/components/faces/Face'
import { ClueRow } from './ClueRow'

/**
 * Nan leans in. It takes the place of the clues and leaves the table in view, because the hint is about the chairs lit
 * up on it. She says why, never who goes where.
 */
export function HintPanel({ wedding, table, hints }: { wedding: Wedding, table: Table, hints: ReturnType<typeof useHints> }) {
  const heading = useRef<HTMLHeadingElement>(null)
  const { open: hint, another, isWaiting } = hints
  const title = hint?.title

  // The panel replaces what had focus, so focus follows it, and a screen reader reads the hint out.
  useEffect(() => heading.current?.focus(), [title])

  if (!hint)
    return null
  const states = clueStates(wedding, table.state.playing.seating)

  return (
    <section aria-label="A hint from Nan" className="flex min-h-0 flex-1 flex-col px-[1.125rem] pb-3">
      <div className="relative flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto pb-2 pt-4 short:pt-3">
        <div className="flex items-start gap-3">
          <FacePicture person="nan" size={64} />
          <div className="min-w-0 flex-1">
            <h2 ref={heading} tabIndex={-1} className="text-xl font-extrabold leading-tight outline-none">{hint.title}</h2>
            <p className="mt-1 text-[1.0625rem] leading-snug">{hint.says}</p>
          </div>
        </div>
        <ul className="flex flex-col gap-1.5" aria-label="The clues that matter">
          {hint.clues.map(index => (
            <ClueRow key={index} clue={wedding.clues[index]!} state={table.showsClashes ? states[index]! : 'not yet'} outlined />
          ))}
        </ul>
      </div>
      <div className="flex shrink-0 flex-col gap-2 pt-1 short:flex-row">
        <button type="button" className="btn btn-neutral btn-main short:flex-1 short:px-2 short:text-base" onClick={hints.close}>Got it, Nan</button>
        {another
          ? (
              <button type="button" className="btn btn-secondary short:h-auto short:flex-[1.6] short:px-2 short:text-base short:leading-tight" disabled={isWaiting} onClick={() => void hints.askForAnother()}>
                {isWaiting ? 'Nan’s clearing her throat' : another === 'ad' ? 'Another hint, after an ad' : 'Another hint'}
              </button>
            )
          : null}
        {another === 'ad' ? <p className="text-center text-[0.9375rem] leading-tight text-ink short:hidden">One free hint every wedding</p> : null}
      </div>
    </section>
  )
}
