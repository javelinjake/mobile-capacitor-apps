import type { Save } from '@ld/little-fixing-core'
import { madeInWords, ownPrinters, plateMinutes, told, village } from '@ld/little-fixing-core'
import { listOf } from '@/lib/several'
import { LaidOut } from './LaidOut'
import { waitsFor } from './waits-for'

/** Plates that are laid out and not printing yet, in the order they will go on. One can be taken apart again, with nothing lost. They say how long they would take on this printer, or on the only one there is. */
export function QueueList({ save, printer, onTakeApart }: { save: Save, printer?: string, onTakeApart: (plateId: string) => void }) {
  if (save.plates.length === 0)
    return null
  const [first, another] = ownPrinters(save)
  const on = printer ?? (another ? undefined : first?.id)
  return (
    <section className="flex flex-col gap-1.5">
      <h2 className="text-xl text-primary">Laid out already</h2>
      <ul className="flex flex-col gap-2">
        {save.plates.map((plate, index) => (
          <li key={plate.id} className="lf-queued">
            <LaidOut save={save} plate={plate} />
            <div className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
              <p className="text-lg leading-tight">{`${plate.things.length} in ${madeInWords(village, plate)}, ${told.howLong(plateMinutes(village, save, plate.things, on))}`}</p>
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
