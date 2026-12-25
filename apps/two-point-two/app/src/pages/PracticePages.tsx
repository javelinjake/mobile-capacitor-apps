import type { Ending, Stop, StopOptions } from '@ld/two-point-two-core'
import { dailyState, endingOf, goFor, handsOf, rememberEnding, slowGo, totalOf } from '@ld/two-point-two-core'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { PlayScreen } from '@/features/play/PlayScreen'
import { DoneScreen } from '@/features/result/DoneScreen'
import { LostScreen } from '@/features/result/LostScreen'
import { TimeScreen } from '@/features/result/TimeScreen'
import { newSeed } from '@/lib/chance'
import { dailyPlayPlace, DROP, HOME, PRACTICE, TIMES } from '@/lib/places'
import { lineForTime, roomIn } from '@/lib/result-words'
import { game, useSave } from '@/lib/save/game'
import { maybeShowAd } from '@/lib/services/ads'
import { telemetry } from '@/lib/services/telemetry'
import { playSound } from '@/lib/sounds/sounds'
import { useToday } from '@/lib/use-today'
import { timeWords } from '@/lib/words'
import { countEnding } from './count-ending'

const SLOW_GO = slowGo()
const SLOWLY: StopOptions = { isForgiving: true }
/** The end of a stop and nothing else: up, gun, green, down. */
const DROP_ONLY: StopOptions = { jobs: ['jackUp', 'nutOn', 'jackDown'] }

/** One practice go after another, each a little different, and how many of them there have been in a row. */
function useGoes() {
  const [round, setRound] = useState(() => ({ go: goFor(newSeed()), number: 1 }))
  const [isWaiting, setWaiting] = useState(false)
  const goes = useRef(0)

  useEffect(() => () => {
    if (goes.current > 0)
      telemetry.track('practice_run', { goes: goes.current })
    goes.current = 0
  }, [])

  return {
    ...round,
    isWaiting,
    countOne: () => void goes.current++,
    /** Another one. This is the only place an advert can turn up, and mostly one does not. */
    async again() {
      setWaiting(true)
      await maybeShowAd('between-practice')
      setWaiting(false)
      setRound(({ number }) => ({ go: goFor(newSeed()), number: number + 1 }))
    },
  }
}

/** The whole stop, as often as they like. */
export function PracticePage() {
  const save = useSave()
  const navigate = useNavigate()
  const { go, number, isWaiting, countOne, again } = useGoes()
  const [ended, setEnded] = useState<Ending>()
  const hands = handsOf(save)
  const times = save.times[hands]
  const goHome = () => void navigate(HOME)

  function finish(stop: Stop) {
    const ending = endingOf(stop)
    if (!ending)
      return
    countOne()
    countEnding('practice', ending)
    const { best } = game.getView().save.times[hands]
    if (ending.parts && best !== undefined && totalOf(ending.parts) < best)
      playSound('cheer')
    game.change(now => rememberEnding(now, hands, ending))
    setEnded(ending)
  }

  function goAgain() {
    void again().then(() => setEnded(undefined))
  }

  if (!ended)
    return <PlayScreen key={number} go={go} car={save.car} onEnd={finish} onBack={goHome} />

  if (ended.lost) {
    return (
      <LostScreen lost={ended.lost} best={times.best} car={save.car} onBack={goHome}>
        <button type="button" className="btn btn-primary w-full" disabled={isWaiting} onClick={goAgain}>Again</button>
        <div className="grid grid-cols-[3fr_2fr] gap-3.5">
          <button type="button" className="btn btn-quiet bg-pit" onClick={() => void navigate(DROP)}>Practise the drop</button>
          <button type="button" className="btn btn-quiet bg-pit" onClick={goHome}>Home</button>
        </div>
      </LostScreen>
    )
  }

  return (
    <TimeScreen
      heading="Practice"
      parts={ended.parts}
      bests={times.bestParts}
      isBest={totalOf(ended.parts) === times.best}
      line={lineForTime(save, hands, ended.parts)}
      room={roomIn(ended.parts, times.bestParts, go)}
      car={save.car}
      onBack={goHome}
    >
      <button type="button" className="btn btn-primary w-full" disabled={isWaiting} onClick={goAgain}>Again</button>
      <div className="grid grid-cols-2 gap-3.5">
        <button type="button" className="btn btn-quiet" onClick={() => void navigate(TIMES)}>Your times</button>
        <button type="button" className="btn btn-quiet" onClick={goHome}>Home</button>
      </div>
    </TimeScreen>
  )
}

/** The first go: the same five jobs with time to see each one, and a dropped jack only has to be picked up again. */
export function SlowPage() {
  const save = useSave()
  const today = useToday()
  const navigate = useNavigate()
  const [isDone, setDone] = useState(false)
  const isReady = dailyState(save, today, today) === 'ready'
  const goHome = () => void navigate(HOME)

  function finish() {
    game.change(now => ({ ...now, hasLearned: true }))
    setDone(true)
  }

  if (!isDone)
    return <PlayScreen go={SLOW_GO} options={SLOWLY} car={save.car} onEnd={finish} onBack={goHome} />

  return (
    <DoneScreen title="That’s all five" words="Now without the waiting. The nuts take a slightly different time every go, so go by the green and not by counting." car={save.car} onBack={goHome}>
      <button type="button" className="btn btn-primary w-full" onClick={() => void navigate(PRACTICE, { replace: true })}>Full speed</button>
      <div className="grid grid-cols-2 gap-3.5">
        {isReady ? <button type="button" className="btn btn-quiet" onClick={() => void navigate(dailyPlayPlace(today), { replace: true })}>Today’s stop</button> : null}
        <button type="button" className={`btn btn-quiet ${isReady ? '' : 'col-span-2'}`} onClick={goHome}>Home</button>
      </div>
    </DoneScreen>
  )
}

/** As good as anybody gets at it, and good enough, in thousandths after the green. */
const SHARP = 160
const FINE = 280

function dropWords(late: number): string {
  if (late <= SHARP)
    return 'Nothing left in that one. Do it again so it’s not luck.'
  return late <= FINE ? 'That’s a good stop’s worth. There’s a bit more in it.' : 'The green’s when to go, not when to think about going.'
}

/** Waiting for the green and letting go, which is where the wheels go missing. None of it goes in their times. */
export function DropPage() {
  const save = useSave()
  const navigate = useNavigate()
  const { go, number, isWaiting, countOne, again } = useGoes()
  const [ended, setEnded] = useState<Stop>()
  const goHome = () => void navigate(HOME)

  function finish(stop: Stop) {
    countOne()
    setEnded(stop)
  }

  function goAgain() {
    void again().then(() => setEnded(undefined))
  }

  if (!ended)
    return <PlayScreen key={number} go={go} options={DROP_ONLY} car={save.car} onEnd={finish} onBack={goHome} />

  const buttons = (quiet: string) => (
    <>
      <button type="button" className="btn btn-primary w-full" disabled={isWaiting} onClick={goAgain}>Again</button>
      <div className="grid grid-cols-2 gap-3.5">
        <button type="button" className={`btn btn-quiet ${quiet}`} onClick={() => void navigate(PRACTICE, { replace: true })}>The whole stop</button>
        <button type="button" className={`btn btn-quiet ${quiet}`} onClick={goHome}>Home</button>
      </div>
    </>
  )
  const { lost } = endingOf(ended) ?? {}
  if (lost)
    return <LostScreen lost={lost} car={save.car} isWhole={false} onBack={goHome}>{buttons('bg-pit')}</LostScreen>

  const late = (ended.splits.jackDown ?? go.jackDown) - go.jackDown
  return (
    <DoneScreen title="After the green" figure={<p className="figure text-6xl">{timeWords(late)}</p>} words={dropWords(late)} car={save.car} onBack={goHome}>
      {buttons('')}
    </DoneScreen>
  )
}
