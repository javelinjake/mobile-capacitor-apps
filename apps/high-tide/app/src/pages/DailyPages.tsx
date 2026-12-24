import type { Ground } from '@/lib/ground'
import { canPlayDaily } from '@ld/high-tide-core'
import { useToast } from '@ld/ui'
import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router'
import { ClipScreen } from '@/features/clip/ClipScreen'
import { PlayScreen } from '@/features/play/PlayScreen'
import { DailyScreen } from '@/features/today/DailyScreen'
import { PastScreen } from '@/features/today/PastScreen'
import { today } from '@/lib/clock'
import { findDaily, scoopsLeftHere } from '@/lib/ground'
import { addedWords, takeResult } from '@/lib/mates'
import { dailyPlace, HOME, TODAY } from '@/lib/places'
import { readResultParams } from '@/lib/results'
import { game } from '@/lib/save/game'
import { useGoBack } from '@/lib/use-go-back'
import { useToday } from '@/lib/use-today'

type Daily = Extract<Ground, { kind: 'daily' }>

/** A day that has come, or nothing. Tomorrow's beach is not to be looked at, whatever address is typed. */
function useDaily(): Daily | undefined {
  const { date } = useParams()
  const ground = findDaily(date)
  return ground?.kind === 'daily' && ground.date <= today() ? ground : undefined
}

export function TodayPage() {
  const date = useToday()
  const ground = findDaily(date)
  return ground?.kind === 'daily' ? <DailyScreen key={date} ground={ground} /> : <Navigate to={HOME} replace />
}

export function DailyPage() {
  const ground = useDaily()
  return ground ? <DailyScreen key={ground.date} ground={ground} /> : <Navigate to={TODAY} replace />
}

export const PastPage = () => <PastScreen />

function PlayingDaily({ ground }: { ground: Daily }) {
  const goBack = useGoBack()
  // Asked once: a tide that is still going at midnight is allowed to finish.
  const [canPlay] = useState(() => canPlayDaily(game.getView().save, ground.date, today()))
  return canPlay ? <PlayScreen ground={ground} onBack={goBack} /> : <Navigate to={dailyPlace(ground.date)} replace />
}

export function DailyPlayPage() {
  const ground = useDaily()
  return ground ? <PlayingDaily key={ground.date} ground={ground} /> : <Navigate to={TODAY} replace />
}

export function DailyClipPage() {
  const ground = useDaily()
  const [scoops] = useState(() => ground && scoopsLeftHere(game.getView().save, ground))
  return ground && scoops ? <ClipScreen ground={ground} scoops={scoops} /> : <Navigate to={TODAY} replace />
}

/** A link somebody sent: puts their go in the table and opens it. */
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
    const isHere = result !== undefined && (added === 'added' || added === 'yours')
    void navigate(isHere ? dailyPlace(result.date) : TODAY, { replace: true })
  }, [navigate, params, toast])

  return <div className="app-shell">High Tide</div>
}
