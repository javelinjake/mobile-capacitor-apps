import type { Save } from '@ld/little-fixing-core'
import { plateMinutes, told, village } from '@ld/little-fixing-core'
import { listOf } from '@/lib/several'
import { PlatePicture } from './PlatePicture'
import { waitsFor } from './waits-for'

/** Plates that are laid out and not printing yet, in the order they will go on. One can be taken apart again, with nothing lost. */
export function QueueList({ save, onTakeApart }: { save: Save, onTakeApart: (plateId: string) => void }) {
  if (save.plates.length === 0)
    return null
  return (
    <section className="flex flex-col gap-1.5">
      <h2 className="text-xl text-primary">Laid out already</h2>
      <ul className="flex flex-col gap-2">
        {save.plates.map((plate, index) => (
          <li key={plate.id} className="lf-queued">
            <PlatePicture save={save} kind={plate.kind} plastic={plate.plastic} things={plate.things} />
            <div className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
              <p className="text-lg leading-tight">{`${plate.things.length} in ${plate.plastic}, ${told.howLong(plateMinutes(village, save, plate.things))}`}</p>
              <p className="text-sm">{`${listOf(village, plate.things.map(({ item }) => item))}.`}</p>
              <p className="text-sm text-primary">{`${waitsFor(save, plate)}.`}</p>
              <button type="button" className="btn btn-outline mt-1 min-h-11 px-3 text-base" aria-label={`Take plate ${index + 1} apart`} onClick={() => onTakeApart(plate.id)}>Take it apart</button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
