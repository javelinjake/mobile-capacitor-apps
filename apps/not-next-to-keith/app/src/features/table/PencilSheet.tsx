import type { Person, Wedding } from '@ld/not-next-to-keith-core'
import type { Table } from './use-table'
import { BottomSheet } from '@ld/mobile-ui'
import { GAME, nameOf } from '@ld/not-next-to-keith-core'
import { FacePicture } from '@/components/faces/Face'

/** Pencils up to three guests in above an empty chair, as a reminder. It never seats anybody. */
export function PencilSheet({ wedding, table, chair, onClose }: { wedding: Wedding, table: Table, chair: number | null, onClose: () => void }) {
  const marks = chair === null ? [] : table.state.playing.pencil[chair] ?? []
  const isFull = marks.length >= GAME.pencilMarks

  function toggle(person: Person) {
    if (chair !== null)
      table.togglePencil(chair, person)
  }

  return (
    <BottomSheet open={chair !== null} title="Who might sit here?" onClose={onClose}>
      <p className="mb-3 text-base text-ink">Pencil in up to three. It’s only a note to yourself.</p>
      <ul className="grid grid-cols-4 gap-2">
        {wedding.guests.map((person) => {
          const isMarked = marks.includes(person)
          return (
            <li key={person}>
              <button
                type="button"
                aria-pressed={isMarked}
                disabled={isFull && !isMarked}
                className={`flex w-full flex-col items-center rounded-2xl pb-1.5 pt-1 font-bold disabled:opacity-40 ${isMarked ? 'bg-secondary' : 'bg-base-200'}`}
                onClick={() => toggle(person)}
              >
                <FacePicture person={person} size={54} />
                <span className="text-[0.9375rem] leading-tight">{nameOf(person)}</span>
              </button>
            </li>
          )
        })}
      </ul>
      <button type="button" className="btn btn-neutral mt-4 w-full" onClick={onClose}>Done</button>
    </BottomSheet>
  )
}
