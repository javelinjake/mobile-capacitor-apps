import type { Wedding } from '@ld/not-next-to-keith-core'
import type { Table } from './use-table'
import { cluesAbout, clueStates } from '@ld/not-next-to-keith-core'
import { useEffect, useRef } from 'react'
import { ClueRow } from './ClueRow'

/** Every clue, with the ones about whoever is picked up outlined and brought into view. */
export function ClueList({ wedding, table }: { wedding: Wedding, table: Table }) {
  const list = useRef<HTMLUListElement>(null)
  const { held, playing } = table.state
  const states = clueStates(wedding, playing.seating)
  const outlined = held === null ? [] : cluesAbout(wedding, held)

  useEffect(() => {
    if (held !== null)
      list.current?.querySelector('[data-outlined="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [held])

  return (
    <ul ref={list} className="flex flex-col gap-1.5" aria-label="Clues">
      {wedding.clues.map((clue, index) => (
        <ClueRow
          key={clue.words}
          clue={clue}
          state={table.showsClashes ? states[index]! : 'not yet'}
          outlined={outlined.includes(index)}
        />
      ))}
    </ul>
  )
}
