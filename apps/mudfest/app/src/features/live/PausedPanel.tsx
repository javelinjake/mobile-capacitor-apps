import type { FestivalView } from '@/lib/game/festival'
import { oldestJob } from '@ld/mudfest-core'
import { useNavigate } from 'react-router'
import { Panel, Title } from '@/components/poster'
import { festival } from '@/lib/game/game'
import { prefs } from '@/lib/prefs'
import { timeWords } from '@/lib/words'

/** Everybody holds still. A yellow sign can stop the clock too, for anybody who asked for that in Settings. */
export function PausedPanel({ view }: { view: FestivalView }) {
  const navigate = useNavigate()
  const { stopForSigns } = prefs.use()
  const job = view.weekend ? oldestJob(view.weekend) : undefined
  if (!view.weekend)
    return null
  return (
    <Panel>
      <Title className="text-2xl">{stopForSigns && job ? 'A sign’s gone up' : `Stopped at ${timeWords(view.weekend.t)}`}</Title>
      {stopForSigns && job ? <button type="button" className="btn btn-neutral h-14 text-lg" onClick={() => festival.sendCrew()}>Send a crew</button> : null}
      <button type="button" className="btn btn-primary mf-big" data-testid="carry-on" onClick={() => festival.setPaused(false)}>Carry on</button>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="btn btn-neutral min-h-12 text-base" onClick={() => festival.goHome()}>Home</button>
        <button type="button" className="btn btn-neutral min-h-12 text-base" onClick={() => void navigate('/settings')}>Settings</button>
      </div>
    </Panel>
  )
}
