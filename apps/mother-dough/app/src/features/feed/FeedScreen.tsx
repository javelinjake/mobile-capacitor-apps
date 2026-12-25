import type { CSSProperties } from 'react'
import { useGoBack } from '@ld/app-kit/router'
import { DAY, daysNeglected, FEED, feedHim, feedingGuess, feedProblem, FLOUR_WORDS, paceOf, stateNow, warmthOn, WATER_WORDS, waterHint } from '@ld/mother-dough-core'
import { useId, useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { Jar } from '@/components/art/Jar'
import { FlourBag, Jug } from '@/components/art/things'
import { Kitchen } from '@/components/Kitchen'
import { BackButton, COLUMN, Screen } from '@/components/Screen'
import { localTime, timeNow, useTime } from '@/lib/clock'
import { haptics } from '@/lib/haptics'
import { HOME } from '@/lib/places'
import { game, useHim } from '@/lib/save/game'
import { telemetry } from '@/lib/services/telemetry'
import { playSound } from '@/lib/sounds/sounds'

/** The yawn comes once the glugs have finished. */
const YAWNS_AFTER = 900

/** Two sliders, and a guess. */
export function FeedScreen() {
  const { starter, look } = useHim()
  const now = useTime()
  const goBack = useGoBack()
  const navigate = useNavigate()
  // Where they were last time, so somebody who has found what suits him only has to press the button.
  const [flour, setFlour] = useState(starter.flour)
  const [water, setWater] = useState(starter.water)
  const { day } = localTime(now)
  const { level, mood } = stateNow(starter, now)

  // Just fed, or in the fridge. Somebody who has come here by hand, since nothing leads here then.
  if (feedProblem(starter, now))
    return <Navigate to={HOME} replace />

  function stirItIn() {
    const at = timeNow()
    const daysOld = Math.max(0, Math.floor((at - starter.born) / DAY))
    const days = daysNeglected(starter, at)
    if (days !== null)
      telemetry.track('revived', { days })
    telemetry.track('fed', { day: daysOld, state: mood })
    game.change(save => feedHim(save, { flour, water }, at, localTime(at).day))
    playSound('glug')
    setTimeout(playSound, YAWNS_AFTER, 'yawn')
    haptics.buzz('success')
    void navigate(HOME, { replace: true })
  }

  return (
    <Screen onBack={goBack}>
      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">
        <Kitchen className="min-h-[17rem] flex-1">
          <header className={`flex shrink-0 items-center gap-3.5 px-5 ${COLUMN}`} style={{ paddingTop: 'calc(var(--safe-top) + 1.25rem)' }}>
            <BackButton onBack={goBack} />
            <h1 className="text-[1.75rem]">Feeding time</h1>
          </header>
          <div className={`flex min-h-0 flex-1 items-end justify-center gap-1 px-4 pt-6 ${COLUMN}`}>
            <FlourBag className="h-[52%] max-h-36 min-w-0 flex-1" />
            <Jar look={look} level={level} mood={mood} name={starter.name} className="h-full max-h-60 min-w-0 flex-[1.7]" />
            <Jug full={water / FEED.mostSteps} className="h-[44%] max-h-30 min-w-0 flex-1" />
          </div>
        </Kitchen>
        <div className={`relative z-10 -mt-4 flex shrink-0 flex-col gap-4 rounded-t-[1.75rem] bg-base-100 px-5 pt-6 short:gap-2 ${COLUMN}`} style={{ paddingBottom: 'calc(var(--safe-bottom) + 1.25rem)' }}>
          <Amount label="Flour" words={FLOUR_WORDS[flour]!} hint="More flour, slower and steadier" value={flour} onChange={setFlour} />
          <Amount label="Water" words={WATER_WORDS[water]!} hint={waterHint(water)} value={water} onChange={setWater} />
          <p role="status" className="rounded-[1.125rem] bg-gingham px-4 py-3 text-lg font-bold leading-snug">
            {feedingGuess({ flour, water }, warmthOn(day), paceOf(starter))}
          </p>
          <button type="button" className="btn btn-primary btn-main mt-1" onClick={stirItIn}>Stir it in</button>
        </div>
      </main>
    </Screen>
  )
}

function Amount({ label, words, hint, value, onChange }: { label: string, words: string, hint: string, value: number, onChange: (value: number) => void }) {
  const id = useId()
  return (
    <div>
      <p className="flex items-baseline justify-between text-[1.1875rem] font-extrabold">
        <label htmlFor={id}>{label}</label>
        <span aria-hidden="true">{words}</span>
      </p>
      <input
        id={id}
        type="range"
        min={0}
        max={FEED.mostSteps}
        step={1}
        value={value}
        aria-valuetext={words}
        aria-describedby={`${id}-hint`}
        className="spoonful"
        style={{ '--full': value / FEED.mostSteps } as CSSProperties}
        onChange={event => onChange(Number(event.target.value))}
      />
      <p id={`${id}-hint`} className="text-base">{hint}</p>
    </div>
  )
}
