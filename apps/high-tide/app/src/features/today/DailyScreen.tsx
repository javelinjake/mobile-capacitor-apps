import type { Ground } from '@/lib/ground'
import { canPlayDaily, dailyDiggingOn, dailyRecordOf, readScoops, tableFor } from '@ld/high-tide-core'
import { readCopiedText } from '@ld/native'
import { useToast } from '@ld/ui'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { BeachPicture } from '@/components/beach/BeachPicture'
import { BackIcon } from '@/components/icons'
import { RoundButton, Screen } from '@/components/Screen'
import { longDateName } from '@/lib/clock'
import { addedWords, takeResult } from '@/lib/mates'
import { dailyPlace, dailyPlayPlace, morePlace, PAST } from '@/lib/places'
import { readPasted } from '@/lib/results'
import { useSave } from '@/lib/save/game'
import { useGoBack } from '@/lib/use-go-back'
import { useToday } from '@/lib/use-today'
import { NameSheet, PasteSheet } from './Sheets'
import { TableRow } from './TableRow'
import { useSending } from './use-sending'

/** A day's beach: what it looks like, everybody's goes at it, and the way in. */
export function DailyScreen({ ground }: { ground: Extract<Ground, { kind: 'daily' }> }) {
  const { beach, date } = ground
  const save = useSave()
  const today = useToday()
  const navigate = useNavigate()
  const goBack = useGoBack()
  const toast = useToast()
  const sending = useSending(date)
  const [isPasting, setPasting] = useState(false)
  const record = dailyRecordOf(save, date)
  const table = tableFor(save, date)
  const canPlay = canPlayDaily(save, date, today)
  const isToday = date === today
  // Their best castle, as the sea left it. Until there is one, the beach before anybody touched it.
  const shown = useMemo(() => {
    const digging = record.bestDigging ?? record.lostDigging
    return digging ? { scoops: readScoops(digging) ?? [], steps: Number.POSITIVE_INFINITY } : { scoops: dailyDiggingOn(save, date), steps: 0 }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- digging that is not finished only matters as the screen opens
  }, [record.bestDigging, record.lostDigging, date])

  function paste(text: string) {
    const result = readPasted(text)
    const added = takeResult(result)
    toast.push(addedWords(added, result?.name), added === 'broken' ? 'error' : undefined)
    if (added === 'broken')
      return
    setPasting(false)
    if (added === 'added' && result && result.date !== date)
      void navigate(dailyPlace(result.date))
  }

  return (
    <Screen onBack={goBack}>
      <div className="relative -mb-7 h-[20.5rem] max-h-[38dvh] shrink-0 short:max-h-[27dvh]">
        <BeachPicture beach={beach} scoops={shown.scoops} steps={shown.steps} goes={Math.max(0, record.tides - 1)} covered={28} className="absolute inset-0" />
        <div className="absolute left-3" style={{ top: 'calc(var(--safe-top) + 0.75rem)' }}><RoundButton label="Back" onPress={goBack}><BackIcon /></RoundButton></div>
      </div>
      <main className="relative flex min-h-0 flex-1 flex-col rounded-t-[1.75rem] bg-panel">
        <div className="mx-auto min-h-0 w-full max-w-[34rem] flex-1 overflow-y-auto overscroll-contain px-[1.125rem] pb-3 pt-6">
          <h1 className="text-3xl">{beach.name}</h1>
          <p className="mt-1.5 text-[1.1875rem] leading-snug">{`${longDateName(date)}. Try as often as you like. Fewest scoops wins, and the driest castle settles a tie.`}</p>
          {table.length > 0
            ? <ol className="mt-4 flex flex-col gap-1.5" aria-label="Everybody’s goes">{table.map((row, index) => <TableRow key={`${row.name}-${row.isYou ?? false}`} row={row} place={index + 1} />)}</ol>
            : <p className="mt-4 rounded-[1.125rem] bg-panel-raised px-4 py-3.5 text-[1.0625rem] font-bold leading-snug">Nobody’s had a go yet. Send yours to your mates, and theirs turn up here when they send them back.</p>}
          <div className="mt-2 flex flex-wrap justify-around gap-x-2">
            {record.tides > 0 ? <button type="button" className="btn btn-link" onClick={sending.start}>Send my go</button> : null}
            <button type="button" className="btn btn-link" onClick={() => setPasting(true)}>Add a mate’s go</button>
            {isToday ? <button type="button" className="btn btn-link" onClick={() => void navigate(PAST)}>Past beaches</button> : null}
          </div>
        </div>
        <div className="mx-auto w-full max-w-[34rem] shrink-0 px-[1.125rem] pb-5 pt-2">
          {canPlay
            ? <button type="button" className="btn btn-secondary w-full" onClick={() => void navigate(dailyPlayPlace(date))}>{record.tides > 0 ? 'Have another go' : 'Have a go'}</button>
            : <button type="button" className="btn btn-secondary w-full" onClick={() => void navigate(morePlace('past'))}>Open past beaches</button>}
        </div>
      </main>
      <NameSheet isOpen={sending.isAsking} onClose={sending.stopAsking} onName={sending.takeName} />
      <PasteSheet isOpen={isPasting} onClose={() => setPasting(false)} onText={paste} onPaste={readCopiedText} />
    </Screen>
  )
}
