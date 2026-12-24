import type { Person, Wedding } from '@ld/not-next-to-keith-core'
import type { Dragging, useDrag } from './use-drag'
import type { Table } from './use-table'
import { nameOf, whoIsStanding } from '@ld/not-next-to-keith-core'
import { FacePicture } from '@/components/faces/Face'
import { StandUpIcon } from '@/components/icons'

/** More than this many and the names need smaller letters to stay apart. */
const CROWD = 6

interface TrayProps {
  wedding: Wedding
  table: Table
  dragging: Dragging | null
  pressable: ReturnType<typeof useDrag>['pressable']
  /** The first wedding: whoever is standing hops until they are picked up. */
  hopping: boolean
}

/** The guests still standing, close to the table. Its height never changes, so the clues below stay where they are. */
export function Tray({ wedding, table, dragging, pressable, hopping }: TrayProps) {
  const { held, playing } = table.state
  const standing = whoIsStanding(wedding, playing.seating)
  const isCrowded = standing.length > CROWD
  const heldIsSitting = held !== null && playing.seating[held] !== undefined

  return (
    <div className="flex min-h-[5.25rem] shrink-0 items-start">
      <ul className={`flex min-w-0 flex-wrap ${table.needsCheck ? '' : 'flex-1'}`} aria-label="Guests standing">
        {standing.map(person => (
          <li key={person} className="min-w-10 max-w-[3.7rem] flex-1">
            <button
              type="button"
              data-guest={person}
              aria-pressed={held === person}
              className={`relative flex w-full flex-col items-center rounded-xl ${hopping && held === null ? 'keith-hop' : ''}`}
              style={{ touchAction: 'none' }}
              {...pressable(person, () => table.tapGuest(person))}
            >
              {held === person ? <span aria-hidden="true" className="absolute top-0.5 aspect-square w-full max-w-14 rounded-full bg-candle" /> : null}
              <span className={`relative flex h-[3.7rem] w-full items-center justify-center ${dragging?.person === person ? 'opacity-25' : ''}`}>
                <TrayFace person={person} crowded={isCrowded} />
              </span>
              <span className={`relative font-bold leading-tight ${isCrowded ? 'text-xs' : 'text-[0.9375rem]'}`}>{nameOf(person)}</span>
            </button>
          </li>
        ))}
        {standing.length === 0 && !table.needsCheck
          ? <li className="flex h-[4.75rem] flex-1 items-center justify-center text-ink">Everyone’s found a chair</li>
          : null}
      </ul>
      {table.needsCheck
        ? <button type="button" className="btn btn-primary btn-main my-2 flex-1" onClick={table.check}>Check the table</button>
        : null}
      {heldIsSitting && !dragging
        ? (
            <button type="button" className="flex w-[4.25rem] shrink-0 flex-col items-center gap-1" onClick={() => table.dropBack(held)}>
              <span className="flex h-14 w-14 items-center justify-center rounded-full border-[3px] border-dashed border-dashes"><StandUpIcon /></span>
              <span className="text-[0.9375rem] font-bold leading-tight">Stand up</span>
            </button>
          )
        : null}
    </div>
  )
}

function TrayFace({ person, crowded }: { person: Person, crowded: boolean }) {
  return <FacePicture person={person} size={crowded ? 46 : 58} />
}
