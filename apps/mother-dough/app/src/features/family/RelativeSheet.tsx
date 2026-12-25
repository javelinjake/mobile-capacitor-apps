import type { Relative } from '@ld/mother-dough-core'
import { BottomSheet } from '@ld/mobile-ui'
import { DAY, founderById, generationWords, labelOf, SOMEONE, townById, townName } from '@ld/mother-dough-core'
import { ConfirmDialog, useToast } from '@ld/ui'
import { useState } from 'react'
import { Jar } from '@/components/art/Jar'
import { useTime } from '@/lib/clock'
import { useReport } from '@/lib/family/use-family'

interface RelativeSheetProps {
  relative: Relative | null
  /** The tree is already opened on this one. */
  isFocus: boolean
  onClose: () => void
  onSeeTheirs: (id: string) => void
  onGoHome: () => void
}

/** One jar out of the tree. There is nothing here about whose it is: the game never asks anybody. */
export function RelativeSheet({ relative, isFocus, onClose, onSeeTheirs, onGoHome }: RelativeSheetProps) {
  const toast = useToast()
  const report = useReport()
  const [isAsking, setAsking] = useState(false)
  // Kept while the sheet slides away, so it doesn't empty on the way down.
  const [last, setLast] = useState(relative)
  if (relative && relative !== last)
    setLast(relative)
  const shown = relative ?? last
  if (!shown)
    return null

  const { name } = labelOf(shown)
  const canReport = !shown.isMine && !shown.founder && shown.name !== null

  function reportIt() {
    setAsking(false)
    onClose()
    report.mutate(shown!.id, {
      onSuccess: () => toast.push('Thank you. You won’t see that name again.'),
      onError: () => toast.push('It’s gone from your phone. It didn’t reach us, so try again when you’ve got signal.', 'error'),
    })
  }

  return (
    <>
      <BottomSheet open={relative !== null} title={shown.founder ? name : shown.name ?? SOMEONE} onClose={onClose}>
        <div className="mx-auto flex max-w-md flex-col gap-2.5 pb-1">
          <div className="mb-2 flex items-center gap-4">
            <div className="gingham flex h-32 w-28 shrink-0 items-end justify-center rounded-[1.25rem] pb-2.5 pt-4"><Jar look={shown.look} level={shown.living || shown.founder ? 0.8 : 0} mood={shown.living || shown.founder ? 'rising' : 'neglected'} className="h-full" /></div>
            <About relative={shown} />
          </div>
          {shown.isMine ? <button type="button" className="btn btn-primary btn-main" onClick={onGoHome}>{`Go to ${name}`}</button> : null}
          {isFocus ? null : <button type="button" className={`btn ${shown.isMine ? 'btn-secondary' : 'btn-primary btn-main'}`} onClick={() => onSeeTheirs(shown.id)}>See his side of the family</button>}
          {canReport ? <button type="button" className="btn btn-words" onClick={() => setAsking(true)}>Report this name</button> : null}
        </div>
      </BottomSheet>
      <ConfirmDialog
        open={isAsking}
        title="Report this name?"
        body={`“${name}” comes off your tree straight away, and we’ll be told about it.`}
        confirmLabel="Report it"
        onConfirm={reportIt}
        onCancel={() => setAsking(false)}
      />
    </>
  )
}

function About({ relative }: { relative: Relative }) {
  const now = useTime()
  const words = 'text-[1.0625rem] leading-snug'
  if (relative.founder) {
    const { owner, name, town, since } = founderById(relative.founder)
    return (
      <div className="flex flex-col gap-1.5">
        <p className={words}>{`${owner} started ${name} in ${townName(town)} in ${since}. Everybody in this family is a piece of it.`}</p>
        <p className={words}>{`We made ${owner} up. Everybody since is real.`}</p>
      </div>
    )
  }
  const days = Math.max(0, Math.floor((now - relative.born) / DAY))
  const town = townById(relative.town)
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-lg font-extrabold">{`${generationWords(relative.generation)}.`}</p>
      <p className={words}>{`${days === 0 ? 'Born today' : days === 1 ? '1 day old' : `${days} days old`}${town ? `, and lives in ${town.name}` : ''}.`}</p>
      {relative.living ? null : <p className={words}>Nobody’s fed him for a while. He’d soon come round.</p>}
    </div>
  )
}
