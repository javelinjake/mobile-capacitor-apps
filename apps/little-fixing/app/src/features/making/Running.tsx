import type { Box, Printer, Save } from '@ld/little-fixing-core'
import { boxesToLay, boxPays, madeInWords, noteFor, pounds, printKey, printsOn, restOf, told, village } from '@ld/little-fixing-core'
import { Icon } from '@/components/Icon'
import { PlatePicture } from '@/components/plate/PlatePicture'
import { QueueList } from '@/components/plate/QueueList'
import { readyAt } from '@/lib/ready-at'
import { boxName, listOf } from '@/lib/several'
import { OnTheBed } from './OnTheBed'
import { nameOf } from './wanted'

/** What is on a printer that is busy, how far it has got, and when it will be done. */
export function Running({ save, kind, job }: { save: Save, kind: Printer['kind'], job: NonNullable<Printer['job']> }) {
  const items = printsOn(job).map(({ part }) => part)
  // One thing on a plate by itself is only that thing.
  const isSeveral = items.length > 1
  const ready = <p>{`In ${madeInWords(village, job)}. Ready at ${readyAt(save, job.left)}.`}</p>
  return (
    // There is not always room beside a whole plate, and then it goes on top.
    <div className={`flex items-center gap-4 ${job.plate ? 'flex-wrap justify-center' : ''}`}>
      {job.plate
        ? <PlatePicture save={save} kind={kind === 'large' ? 'large' : 'small'} madeIn={job.finish ?? job.plastic} things={job.plate.map(({ print, x, y, block }) => ({ item: printKey(print), x, y, block }))} made={1 - job.left / job.takes} />
        : <OnTheBed kind={kind} job={job} />}
      <div className={`flex min-w-0 grow flex-col gap-2 ${job.plate ? 'basis-40' : 'basis-0'}`}>
        {/* A plate is taller than one thing, and this is what anybody came to see. */}
        {job.plate ? ready : null}
        <p>{told.printerRunning(isSeveral ? `${items.length} things on one plate` : nameOf(village, job.part), job.left)[0]!.words}</p>
        <progress className="progress h-4 progress-primary" aria-label="How far it has got" max={job.takes} value={job.takes - job.left} />
        {job.plate ? null : ready}
        {isSeveral ? <p className="text-sm">{`${listOf(village, items)}.`}</p> : null}
      </div>
    </div>
  )
}

/** While it is busy, the next one can be laid out ready for it. Nothing here until there is a box to lay out or a plate waiting. */
export function WhatIsNext({ save, printer, onLayOut, onTakeApart }: { save: Save, printer: string, onLayOut: (box: Box) => void, onTakeApart: (plateId: string) => void }) {
  const boxes = boxesToLay(save).filter(box => restOf(village, save, box).length > 0)
  return (
    <>
      {boxes.length > 0
        ? (
            <section className="flex flex-col gap-1.5">
              <h2 className="text-xl text-primary">Lay one out while you wait</h2>
              <ul className="flex flex-col gap-1.5">
                {boxes.map(box => (
                  <li key={box.id}>
                    <button type="button" className="lf-wanted" onClick={() => onLayOut(box)}>
                      <Icon id={box.pieces[0]!.item} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-lg">{`${boxName(box)}, in ${box.plastic}`}</span>
                        <span className="block text-sm">{`${noteFor(box).from}, ${pounds(boxPays(box))}`}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )
        : null}
      <QueueList save={save} printer={printer} onTakeApart={onTakeApart} />
    </>
  )
}
