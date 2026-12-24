import { useNavigate } from 'react-router'
import { TonightScreen } from '@/features/tonight/TonightScreen'
import { TONIGHTS_RUN, unlockPlace } from '@/lib/places'
import { startNight } from '@/lib/save/play'
import { useTonight } from '@/lib/use-tonight'

export function TonightPage() {
  const navigate = useNavigate()
  const { date } = useTonight()

  function play() {
    startNight(date)
    // In this screen’s place, because the run comes back to it when it’s over.
    void navigate(TONIGHTS_RUN, { replace: true, state: { date } })
  }

  return <TonightScreen key={date} date={date} onPlay={play} onBuy={() => void navigate(unlockPlace('tonight'))} />
}
