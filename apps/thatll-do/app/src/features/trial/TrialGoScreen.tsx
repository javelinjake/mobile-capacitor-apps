import type { Go, TrialGo } from '@ld/thatll-do-core'
import type { Round } from '@/components/play/use-play'
import { bestGo, goesLeft, openTrial, thisWeek, trialBegun, trialDone, trialFor } from '@ld/thatll-do-core'
import { ConfirmDialog } from '@ld/ui'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { LeftOut } from '@/components/field/MiniFlock'
import { Panel } from '@/components/Panel'
import { PlayScreen } from '@/components/play/PlayScreen'
import { trialWeekNow } from '@/lib/clock'
import { HOME } from '@/lib/places'
import { game, useSave } from '@/lib/save/game'
import { telemetry } from '@/lib/services/telemetry'
import { sendGoes } from '@/lib/trial/goes'
import { useGoBack } from '@/lib/use-go-back'
import { startWithWords } from '@/lib/words'
import { bestWords, goWords, nextGoWords } from './trial-words'

function roundFor(week: string): Round {
  const plan = trialFor(week)
  // The trial is the same for everybody, so it has a clock whatever No dusk says.
  return { ...openTrial(plan), seconds: plan.seconds, noDusk: false, seed: `trial ${week} ${thisWeek(game.getView().save, week).begun}` }
}

function GoResult({ go, week, onNext, onTable }: { go: TrialGo, week: string, onNext: () => void, onTable: () => void }) {
  const save = useSave()
  const { begun, goes } = thisWeek(save, week)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus({ preventScroll: true }), [])
  const best = bestWords(go, bestGo(goes) ?? go, goes.length)
  const canGoAgain = goesLeft(save, week) > 0

  return (
    <Panel className="ld-rise overflow-y-auto">
      <div className="flex flex-col gap-4 pb-3 pt-5 short:gap-2.5 short:pt-3.5">
        <div>
          <h2 ref={heading} tabIndex={-1} className="text-[2.25rem] font-extrabold leading-tight outline-none">{go.lost === 0 ? 'All home' : `${startWithWords(go.lost)} left out`}</h2>
          <p className="mt-1.5 text-xl font-medium leading-snug">{[goWords(go), best].filter(Boolean).join(' ')}</p>
        </div>
        {go.lost > 0 ? <LeftOut strays={go.lost} className="h-28 w-full short:h-16" /> : null}
        <button type="button" className="btn btn-primary btn-main w-full" onClick={canGoAgain ? onNext : onTable}>{canGoAgain ? nextGoWords(begun) : 'See the table'}</button>
        {canGoAgain ? <button type="button" className="btn btn-plain self-center" onClick={onTable}>See the table</button> : null}
      </div>
    </Panel>
  )
}

/** One of the three goes. It counts from the first step, so walking off is asked about first. */
export function TrialGoScreen() {
  const navigate = useNavigate()
  const goBack = useGoBack()
  // Asked once: a go that runs past midnight on Sunday still belongs to the week it was begun in.
  const [week] = useState(trialWeekNow)
  const [go, setGo] = useState(() => ({ number: 1, round: roundFor(week) }))
  const [result, setResult] = useState<TrialGo | null>(null)
  const [isUnderWay, setUnderWay] = useState(false)
  const [isAsking, setAsking] = useState(false)

  function begin() {
    game.change(save => trialBegun(save, week))
    setUnderWay(true)
  }

  function finish({ seconds, count, home }: Go) {
    const done = trialDone(game.getView().save, week, { seconds, lost: count - home })
    game.change(() => done.save)
    setUnderWay(false)
    if (!done.go)
      return
    setResult(done.go)
    telemetry.track('trial_done', { go: done.go.go, lost: done.go.lost })
    void sendGoes().catch(() => undefined)
  }

  function next() {
    setResult(null)
    setGo({ number: go.number + 1, round: roundFor(week) })
  }

  return (
    <PlayScreen
      key={go.number}
      round={go.round}
      name={`${trialFor(week).name} trial`}
      tip="Sixty sheep, and ten seconds on for each one you leave out."
      onBegin={begin}
      onOver={finish}
      onLeave={isUnderWay ? () => setAsking(true) : goBack}
      onHome={() => void navigate(HOME, { replace: true })}
      result={result ? <GoResult go={result} week={week} onNext={next} onTable={goBack} /> : null}
    >
      <ConfirmDialog
        open={isAsking}
        title="Leave this go?"
        body="It’s begun, so it counts as one of your three, with no time to show for it."
        confirmLabel="Leave it"
        onCancel={() => setAsking(false)}
        onConfirm={goBack}
      />
    </PlayScreen>
  )
}
