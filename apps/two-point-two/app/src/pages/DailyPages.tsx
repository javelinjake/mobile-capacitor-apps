import type { Stop } from '@ld/two-point-two-core'
import { DAILY_VERSION, dailyFinished, dailyGo, dailyStarted, dailyState, endingOf, FIRST_DAILY, totalOf } from '@ld/two-point-two-core'
import { useToast } from '@ld/ui'
import { isDayKey } from '@ld/utils/date/local-time'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router'
import { SendIcon } from '@/components/icons'
import { NameSheet } from '@/components/sheets'
import { PlayScreen } from '@/features/play/PlayScreen'
import { LostScreen } from '@/features/result/LostScreen'
import { TimeScreen } from '@/features/result/TimeScreen'
import { PastScreen } from '@/features/table/PastScreen'
import { TableScreen } from '@/features/table/TableScreen'
import { stopName, today } from '@/lib/clock'
import { addedWords, takeResult } from '@/lib/mates'
import { dailyPlayPlace, DROP, HOME, howPlace, PRACTICE, stopPlace, tablePlace } from '@/lib/places'
import { lineForTime, roomIn, sendWords } from '@/lib/result-words'
import { readResultParams } from '@/lib/results'
import { game, useSave } from '@/lib/save/game'
import { playSound } from '@/lib/sounds/sounds'
import { useGoBack } from '@/lib/use-go-back'
import { useSending } from '@/lib/use-sending'
import { useToday } from '@/lib/use-today'
import { countEnding } from './count-ending'

/** A day that has come, or nothing. Tomorrow's stop is not to be looked at, whatever address is typed. */
function useDay(): string | undefined {
  const { date = '' } = useParams()
  return isDayKey(date) && date >= FIRST_DAILY && date <= today() ? date : undefined
}

function PlayingDaily({ date }: { date: string }) {
  const navigate = useNavigate()
  const save = useSave()
  const go = useMemo(() => dailyGo(date), [date])
  // Asked once: a stop that is still going at midnight is allowed to finish, and one that has begun is not asked again.
  const [state] = useState(() => dailyState(game.getView().save, date, today()))
  if (state !== 'ready')
    return <Navigate to={tablePlace(date)} replace />
  if (!save.hasLearned)
    return <Navigate to={howPlace(dailyPlayPlace(date))} replace />

  function finish(stop: Stop) {
    const ending = endingOf(stop)
    if (!ending)
      return
    countEnding('daily', ending)
    if (ending.parts)
      playSound('cheer')
    game.change(now => dailyFinished(now, date, ending))
    void navigate(stopPlace(date), { replace: true })
  }

  return (
    <PlayScreen
      go={go}
      car={save.car}
      onBegin={() => game.change(now => dailyStarted(now, date))}
      onEnd={finish}
      onBack={() => void navigate(HOME)}
      onWalkOff={() => void navigate(tablePlace(date), { replace: true })}
    />
  )
}

export function DailyPlayPage() {
  const date = useDay()
  return date ? <PlayingDaily key={date} date={date} /> : <Navigate to={HOME} replace />
}

/** How a day's stop went. It stays the same however often it is looked at, except that a best can be beaten since. */
export function StopPage() {
  const date = useDay()
  const save = useSave()
  const navigate = useNavigate()
  const now = useToday()
  const sending = useSending(date ?? now)
  const record = date === undefined ? undefined : save.dailies[date]
  const goHome = () => void navigate(HOME)
  if (!date || !record || (!record.parts && !record.lost))
    return <Navigate to={date ? tablePlace(date) : HOME} replace />

  const { hands, parts, lost } = record
  const times = save.times[hands]
  if (lost) {
    return (
      <LostScreen lost={lost} best={times.best} car={save.car} onBack={goHome}>
        <button type="button" className="btn btn-primary w-full" onClick={() => void navigate(DROP)}>Practise the drop</button>
        <button type="button" className="btn btn-quiet -mb-1" onClick={() => void navigate(tablePlace(date))}>See the table anyway</button>
      </LostScreen>
    )
  }
  return (
    <TimeScreen
      heading={stopName(date, now)}
      parts={parts!}
      bests={times.bestParts}
      isBest={totalOf(parts!) === times.best}
      line={lineForTime(save, hands, parts!, date)}
      // A day played by an older way of making stops cannot be measured against this one's.
      room={record.made === DAILY_VERSION ? roomIn(parts!, times.bestParts, dailyGo(date)) : undefined}
      car={save.car}
      onBack={goHome}
    >
      <button type="button" className="btn btn-primary w-full" onClick={sending.start}>
        <SendIcon />
        {sendWords(save)}
      </button>
      <div className="grid grid-cols-2 gap-3.5">
        <button type="button" className="btn btn-quiet" onClick={() => void navigate(PRACTICE)}>Practice</button>
        <button type="button" className="btn btn-quiet" onClick={goHome}>Home</button>
      </div>
      <NameSheet isOpen={sending.isAsking} onClose={sending.stopAsking} onName={sending.takeName} />
    </TimeScreen>
  )
}

export function TablePage() {
  const date = useDay()
  const goBack = useGoBack()
  return date ? <TableScreen key={date} date={date} onBack={goBack} /> : <Navigate to={HOME} replace />
}

export const PastPage = () => <PastScreen onBack={useGoBack()} />

/** A link somebody sent: puts their time in the table and opens it. */
export function ResultPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const toast = useToast()
  const hasTaken = useRef(false)

  useEffect(() => {
    if (hasTaken.current)
      return
    hasTaken.current = true
    const result = readResultParams(params)
    const added = takeResult(result)
    toast.push(addedWords(added, result?.name), added === 'broken' ? 'error' : undefined)
    const isHere = result !== undefined && added !== 'broken' && added !== 'tomorrow'
    void navigate(isHere ? tablePlace(result.date) : HOME, { replace: true })
  }, [navigate, params, toast])

  return <div className="app-shell">Two Point Two</div>
}
