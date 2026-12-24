import type { Save } from '@ld/thatll-do-core'
import { useAppState } from '@ld/native/react'
import { bestGo, dogOf, goesLeft, openTrial, thisWeek, trialFor } from '@ld/thatll-do-core'
import { useToast } from '@ld/ui'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { StillField } from '@/components/field/StillField'
import { BackButton, Screen } from '@/components/Screen'
import { trialWeekNow } from '@/lib/clock'
import { TRIAL_GO } from '@/lib/places'
import { useSave } from '@/lib/save/game'
import { sendWaiting, takeTooLate } from '@/lib/trial/goes'
import { useTrialTable } from '@/lib/trial/table'
import { useGoBack } from '@/lib/use-go-back'
import { MatesSheet } from './MatesSheet'
import { TableRows } from './TableRows'
import { TableSheet } from './TableSheet'
import { nextGoWords } from './trial-words'

/** Their own line, from the phone alone, for somebody with no table or no signal. */
function yourRow(save: Save, week: string) {
  const best = bestGo(thisWeek(save, week).goes)
  return { id: 'you', name: 'You', isYou: true, ...(best ? { best } : {}) }
}

/** The table, or why it is not there. The buttons under it stay where they are whichever it is. */
function Table({ save, week }: { save: Save, week: string }) {
  const { entry, table, isWaiting, isStuck, isOld, refetch } = useTrialTable()
  if (table)
    return <TableRows rows={table.rows} />
  return (
    <>
      <TableRows rows={[yourRow(save, week)]} />
      <div role="status" className="mt-3 text-lg font-medium leading-snug">
        {isWaiting ? 'Finding your table.' : null}
        {isStuck ? <p>Couldn’t reach your table. Your goes are safe on this phone, and they’ll be sent when there’s signal.</p> : null}
        {entry ? null : 'Start a table and your mates can have a go at the same sixty sheep.'}
      </div>
      {isStuck && !isOld ? <button type="button" className="btn btn-plain -ml-4 self-start" onClick={refetch}>Try again</button> : null}
    </>
  )
}

export function TrialScreen() {
  const save = useSave()
  const goBack = useGoBack()
  const navigate = useNavigate()
  const toast = useToast()
  const [sheet, setSheet] = useState<'mates' | 'table' | null>(null)
  // Coming back on a Monday draws the new week.
  const { isActive } = useAppState()
  const week = trialWeekNow()
  const plan = useMemo(() => trialFor(week), [week])
  const { field, flock } = useMemo(() => openTrial(plan), [plan])
  const left = goesLeft(save, week)

  useEffect(() => {
    if (!isActive)
      return
    void sendWaiting().then(() => {
      if (takeTooLate() > 0)
        toast.push('A go from last week came in too late to count.', 'error')
    })
  }, [isActive, toast])

  return (
    <Screen onBack={goBack} isWide insetBottom={false}>
      <div className="relative h-[29%] max-h-[17rem] shrink-0 short:h-[18%]">
        <StillField field={field} flock={flock} dog={dogOf(save)} middle="inset-x-0 top-0 mt-[-35%] aspect-[390/620]" />
        <div className="absolute left-3.5 z-10" style={{ top: 'calc(var(--safe-top) + 0.875rem)' }}><BackButton onBack={goBack} /></div>
      </div>
      <main className="relative z-10 -mt-7 flex min-h-0 flex-1 flex-col rounded-t-[1.875rem] bg-base-100">
        <div className="mx-auto flex min-h-0 w-full max-w-[34rem] flex-1 flex-col">
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-[1.125rem] pt-5 short:pt-3">
            <h1 className="text-[1.875rem] font-extrabold leading-tight">{`${plan.name} trial`}</h1>
            <p className="mb-4 mt-1 text-[1.1875rem] font-medium leading-snug short:mb-2">
              Sixty borrowed sheep, the same for everyone. Three goes, best one counts. Ends Sunday.
              {save.settings.noDusk ? ' There’s always a clock here, even with No dusk on.' : ''}
            </p>
            <Table save={save} week={week} />
          </div>
          <div className="flex shrink-0 flex-col items-center gap-1 px-[1.125rem] pt-2" style={{ paddingBottom: 'calc(var(--safe-bottom) + 0.875rem)' }}>
            <button type="button" className="btn btn-plain" onClick={() => setSheet(save.entry ? 'table' : 'mates')}>{save.entry ? 'Table code' : 'Play against mates'}</button>
            {left > 0
              ? <button type="button" className="btn btn-primary btn-main w-full" onClick={() => void navigate(TRIAL_GO)}>{nextGoWords(thisWeek(save, week).begun)}</button>
              : <p className="flex min-h-[3.875rem] items-center text-center text-lg font-semibold leading-snug">That’s your three goes. There’s a new trial on Monday.</p>}
          </div>
        </div>
      </main>
      {/* A new table is no use without its code, so that comes next. */}
      <MatesSheet open={sheet === 'mates'} onStarted={() => setSheet('table')} onClose={() => setSheet(null)} />
      {save.entry ? <TableSheet open={sheet === 'table'} entry={save.entry} onClose={() => setSheet(null)} /> : null}
    </Screen>
  )
}
