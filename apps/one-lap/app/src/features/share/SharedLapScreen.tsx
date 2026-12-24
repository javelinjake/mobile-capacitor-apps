import type { SharedResponse } from '@ld/one-lap-core'
import { lapWords } from '@ld/one-lap-core'
import { Link, useNavigate } from 'react-router'
import { CarPicture } from '@/components/CarPicture'
import { Screen, ScreenActions, ScreenBody, TitleBar } from '@/components/Screen'
import { Waiting } from '@/components/Waiting'
import { refusalOf } from '@/lib/race/refusal'
import { raceSender } from '@/lib/race/rival'
import { useSharedLap } from '@/lib/race/use-crews'
import { changeSettings } from '@/lib/settings'
import { dayName } from '@/lib/words'

/** What the link under somebody's lap opens: their time, and a button that puts you on the track with their ghost. */
export function SharedLapScreen({ token, onBack }: { token: string, onBack: () => void }) {
  const { data: lap, error, refetch } = useSharedLap(token)
  if (!lap) {
    return (
      <Waiting title="One Lap" onBack={onBack} problem={error} onRetry={() => void refetch()}>
        {refusalOf(error) === 'lap-missing' ? <Link to="/" replace className="btn btn-primary btn-go">Drive today’s track</Link> : null}
      </Waiting>
    )
  }
  return <Lap lap={lap} onBack={onBack} />
}

function Lap({ lap, onBack }: { lap: SharedResponse, onBack: () => void }) {
  const navigate = useNavigate()
  const { driver, day, trackName, pace, steps, changes } = lap
  const name = driver.name ?? 'A mate'

  function race() {
    raceSender(lap)
    // Their time only means something at the same speed.
    changeSettings({ pace })
    void navigate(`/drive/${day}`, { replace: true })
  }

  return (
    <Screen onBack={onBack}>
      <TitleBar title={trackName} onBack={onBack} />
      <ScreenBody className="items-center justify-center gap-2 text-center">
        <CarPicture colour={driver.colour} className="mb-4 h-40 short:h-24" />
        <h2 className="text-2xl font-bold">{changes ? `${name} did it in` : `${name} did ${dayName(day)}’s in`}</h2>
        <p className="font-race text-8xl font-extrabold leading-[0.9] text-you">{lapWords(steps)}</p>
        <p className="mt-3 max-w-xs text-lg leading-snug">
          {changes
            ? `Beat that. Everybody gets the same track and the same car, and your best lap counts.${pace === 'slower' ? ' This one’s in the slower car.' : ''}`
            : 'That track has closed. There’s a new one today, and it’s the same for everybody.'}
        </p>
      </ScreenBody>
      <ScreenActions>
        {changes
          ? <button type="button" className="btn btn-primary btn-go" onClick={race}><span className="truncate">{`Race ${name}`}</span></button>
          : <Link to="/" replace className="btn btn-primary btn-go">Drive today’s track</Link>}
      </ScreenActions>
    </Screen>
  )
}
