import type { Day } from '@ld/half-time-core'
import { recordOf } from '@ld/half-time-core'
import { useCallback, useState } from 'react'
import { Navigate, useLocation, useNavigate, useParams } from 'react-router'
import { PlayScreen } from '@/features/play/PlayScreen'
import { today } from '@/lib/clock'
import { isDaily } from '@/lib/days'
import { reportPlace } from '@/lib/places'
import { game } from '@/lib/save/game'
import { useGoBack } from '@/lib/use-go-back'
import { wayInto } from '@/lib/way-in'

interface Go { number: number, isKickedOff: boolean }

/** The first go at one of the twelve waits behind a card that says what the day teaches, even after "Kick off". */
function firstGo(day: Day, wasPressed: boolean): Go {
  const isNew = !isDaily(day.id) && recordOf(game.getView().save, day.id).tries === 0
  return { number: 1, isKickedOff: wasPressed && !isNew }
}

function Playing({ day }: { day: Day }) {
  const navigate = useNavigate()
  const goBack = useGoBack()
  const { state } = useLocation() as { state: { isKickedOff?: boolean } | null }
  const [go, setGo] = useState(() => firstGo(day, state?.isKickedOff === true))
  const showReport = useCallback(() => void navigate(reportPlace(day.id), { replace: true }), [navigate, day])
  return (
    <PlayScreen
      key={go.number}
      day={day}
      isKickedOff={go.isKickedOff}
      onAgain={() => setGo({ number: go.number + 1, isKickedOff: true })}
      onLeave={goBack}
      onOver={showReport}
    />
  )
}

function Door({ id }: { id: string }) {
  // Asked once: finishing a daily grid closes it, and the last second of it still has to be shown.
  const [wayIn] = useState(() => wayInto(id, game.getView().save, today()))
  return 'day' in wayIn ? <Playing day={wayIn.day} /> : <Navigate to={wayIn.goTo} replace />
}

export function PlayPage() {
  const { id = '' } = useParams()
  return <Door key={id} id={id} />
}
