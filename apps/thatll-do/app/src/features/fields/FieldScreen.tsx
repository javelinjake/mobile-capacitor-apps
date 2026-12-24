import type { FieldPlan, FieldResult, Go } from '@ld/thatll-do-core'
import type { Ending } from '@/components/play/play-loop'
import type { Round } from '@/components/play/use-play'
import { arrivesWith, canTakeBack, fieldDone, openUp, setOff, shouldOfferNoAds, takeBack } from '@ld/thatll-do-core'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { PlayScreen } from '@/components/play/PlayScreen'
import { fieldPlace, FIELDS, HOME, noAdsPlace } from '@/lib/places'
import { game } from '@/lib/save/game'
import { shopMode } from '@/lib/services/shop'
import { telemetry } from '@/lib/services/telemetry'
import { useGoBack } from '@/lib/use-go-back'
import { ResultPanel } from './ResultPanel'

/** The sheep start in the same places every time, so a quicker go is a better one. */
function roundFor(plan: FieldPlan, number: number): Round {
  const { save } = game.getView()
  return { ...openUp(plan, arrivesWith(save, plan.id), `field ${plan.id}`), seconds: plan.seconds, noDusk: save.settings.noDusk, seed: `field ${plan.id} go ${number}` }
}

/** One of the thirty fields, for as many goes as it takes. */
export function FieldScreen({ plan }: { plan: FieldPlan }) {
  const navigate = useNavigate()
  const goBack = useGoBack()
  const [go, setGo] = useState(() => ({ number: 1, round: roundFor(plan, 1) }))
  const [result, setResult] = useState<FieldResult | null>(null)
  const { id } = plan

  function begin() {
    const isAgain = go.number > 1 || game.getView().save.fields[id] !== undefined
    game.change(save => setOff(save, id))
    telemetry.track('field_started', { field: id, sheep: go.round.flock.count, again: isAgain })
  }

  function finish(done: Go, ending: Ending) {
    if (ending === 'thatll-do')
      telemetry.track('thatll_do', { field: id, out: done.count - done.home })
    const { save, result: how } = fieldDone(game.getView().save, id, done)
    game.change(() => save)
    telemetry.track('field_done', { field: id, stars: how.stars, lost: how.lost, seconds: Math.round(how.seconds) })
    setResult(how)
  }

  function again() {
    // After leaving some out at a new field, going again puts the flock back as it was before it.
    if (result && canTakeBack(game.getView().save, id))
      game.change(save => takeBack(save, id))
    setResult(null)
    setGo({ number: go.number + 1, round: roundFor(plan, go.number + 1) })
  }

  function goOn() {
    const isOffered = shouldOfferNoAds(game.getView().save) && shopMode() !== 'none'
    void navigate(isOffered ? `${noAdsPlace('neighbour')}&then=${id + 1}` : fieldPlace(id + 1), { replace: true })
  }

  return (
    <PlayScreen
      key={go.number}
      round={go.round}
      name={plan.name}
      tip={plan.tip}
      onBegin={begin}
      onOver={finish}
      onAgain={again}
      onLeave={goBack}
      onHome={() => void navigate(HOME, { replace: true })}
      result={result ? <ResultPanel result={result} noDusk={go.round.noDusk} onNext={goOn} onAgain={again} onFields={() => void navigate(FIELDS, { replace: true })} /> : null}
    />
  )
}
