import type { Hands } from '@ld/two-point-two-core'
import { readCopiedText } from '@ld/native'
import { dailyState, HANDS, handsOf, tableFor } from '@ld/two-point-two-core'
import { useToast } from '@ld/ui'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Actions, Screen, ScreenBody, TitleBar } from '@/components/Screen'
import { NameSheet, PasteSheet } from '@/components/sheets'
import { TABLE, TableLine, TableRow } from '@/components/TableRow'
import { longDateName, stopName } from '@/lib/clock'
import { addedWords, takeResult } from '@/lib/mates'
import { dailyPlayPlace, howPlace, morePlace, PAST, stopPlace, tablePlace } from '@/lib/places'
import { readPasted } from '@/lib/results'
import { useSave } from '@/lib/save/game'
import { shopMode } from '@/lib/services/shop'
import { useSending } from '@/lib/use-sending'
import { useToday } from '@/lib/use-today'

const HANDS_NAMES: Record<Hands, string> = { three: 'Three fingers', one: 'One finger at a time' }

/** Everybody's times at one day's stop, quickest first, with whoever plays the other way in a table of their own. */
export function TableScreen({ date, onBack }: { date: string, onBack: () => void }) {
  const save = useSave()
  const today = useToday()
  const navigate = useNavigate()
  const toast = useToast()
  const sending = useSending(date)
  const [isPasting, setPasting] = useState(false)
  const state = dailyState(save, date, today)
  const record = save.dailies[date]
  const hands = record?.hands ?? handsOf(save)
  const tables = [hands, ...HANDS.filter(other => other !== hands)].map(kind => ({ kind, rows: tableFor(save, date, kind) }))
  const isAlone = tables.every(({ rows }) => rows.every(({ isYou }) => isYou))
  const hasOther = tables[1]!.rows.length > 0

  function paste(text: string) {
    const result = readPasted(text)
    const added = takeResult(result)
    toast.push(addedWords(added, result?.name), added === 'broken' ? 'error' : undefined)
    if (added === 'broken')
      return
    setPasting(false)
    if (result && result.date !== date && result.date <= today)
      void navigate(tablePlace(result.date))
  }

  return (
    <Screen onBack={onBack}>
      <TitleBar title={stopName(date, today)} onBack={onBack} />
      <ScreenBody className="gap-3">
        <p className="text-lg leading-snug">{`${longDateName(date)}. One go each, and the car’s the same for everybody.`}</p>
        {tables.map(({ kind, rows }) => {
          const isYours = kind === hands && state === 'ready'
          return rows.length > 0 || isYours
            ? (
                <section key={kind} className="flex flex-col gap-2" aria-label={HANDS_NAMES[kind]}>
                  {hasOther ? <h2 className="mt-1 text-xl">{HANDS_NAMES[kind]}</h2> : null}
                  <ol className={TABLE}>
                    {rows.map((row, index) => <TableRow key={`${row.name}-${row.isYou ?? false}`} row={row} place={index + 1} />)}
                    {isYours ? <TableLine place={rows.length + 1} name="You" isYou>your go</TableLine> : null}
                  </ol>
                </section>
              )
            : null
        })}
        {isAlone ? <p className="text-lg leading-snug">Nobody else is in it yet. Send yours round, and theirs turn up here when they send them back.</p> : null}
        <div className="flex flex-wrap items-center gap-x-2">
          <button type="button" className="btn btn-link -ml-3" onClick={() => setPasting(true)}>Add a mate’s time</button>
          {record?.parts || record?.lost ? <button type="button" className="btn btn-link" onClick={() => void navigate(stopPlace(date))}>See how yours went</button> : null}
          {date === today ? <button type="button" className="btn btn-link -ml-3" onClick={() => void navigate(PAST)}>Stops you’ve missed</button> : null}
        </div>
      </ScreenBody>
      <Actions>
        {state === 'ready' ? <button type="button" className="btn btn-primary w-full" onClick={() => void navigate(save.hasLearned ? dailyPlayPlace(date) : howPlace(dailyPlayPlace(date)))}>Box, box</button> : null}
        {state === 'done' ? <button type="button" className="btn btn-primary w-full" onClick={sending.start}>{record?.parts ? 'Send your time' : 'Own up to it'}</button> : null}
        {state === 'locked' && date < today && shopMode() !== 'none' ? <button type="button" className="btn btn-primary w-full" onClick={() => void navigate(morePlace('past'))}>Open the ones you missed</button> : null}
      </Actions>
      <NameSheet isOpen={sending.isAsking} onClose={sending.stopAsking} onName={sending.takeName} />
      <PasteSheet isOpen={isPasting} onClose={() => setPasting(false)} onText={paste} onPaste={readCopiedText} />
    </Screen>
  )
}
