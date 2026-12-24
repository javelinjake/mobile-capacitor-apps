import type { Day } from '@ld/half-time-core'
import type { ReactNode } from 'react'
import { timeAt } from '@ld/half-time-core'
import { Bulb } from '@/components/Bulbs'
import { ChartLabels } from '@/components/charts/ChartLabels'
import { DemandChart } from '@/components/charts/DemandChart'
import { BackIcon } from '@/components/icons'
import { DayPicture } from '@/components/pictures/DayPicture'
import { Screen, ScreenActions, ScreenBody } from '@/components/Screen'
import { titleOf } from '@/lib/days'
import { millions } from '@/lib/words'

function Fact({ name, children }: { name: string, children: ReactNode }) {
  return (
    <li className="flex items-baseline gap-3">
      <span className="w-[4.125rem] shrink-0 text-lg font-extrabold leading-tight">{name}</span>
      <span className="text-[1.0625rem] font-medium leading-tight">{children}</span>
    </li>
  )
}

function ToWin({ children }: { children: ReactNode }) {
  return (
    <li className="flex items-center gap-2.5 text-[1.0625rem] font-semibold">
      <Bulb isLit width={20} on="night" />
      {children}
    </li>
  )
}

function Forecast({ day }: { day: Day }) {
  const { clock, seconds, surges, targets, words } = day
  const times = [
    { second: 0, words: timeAt(clock, 0) },
    ...surges.map(({ at }) => ({ second: at, words: timeAt(clock, at) })),
    { second: seconds, words: timeAt(clock, seconds) },
  ]
  return (
    <section className="rounded-[1.625rem] bg-night p-[1.125rem] text-white">
      <h2 className="text-lg font-bold">{words.forecast}</h2>
      <DemandChart day={day} label={`${words.forecast}, with ${surges.length === 1 ? 'one surge' : `${surges.length} surges`}`} className="mt-2.5 h-24 short:h-20" />
      <ChartLabels labels={times} seconds={seconds} className="mt-[0.3125rem]" />
      <ul className="mt-4 flex flex-col gap-[0.5625rem] short:mt-3">
        {surges.map(surge => <Fact key={surge.at} name={timeAt(clock, surge.at)}>{surge.kettles}</Fact>)}
        <Fact name="Wind">{words.wind}</Fact>
      </ul>
      <h2 className="mb-[0.5625rem] mt-[1.125rem] text-lg font-bold short:mt-3.5">Three lights to win</h2>
      <ul className="flex flex-col gap-[0.4375rem]">
        <ToWin>No town in the dark</ToWin>
        <ToWin>{`Steady for ${targets.steady}% of the day`}</ToWin>
        <ToWin>{`${millions(targets.cost)} or less`}</ToWin>
      </ul>
    </section>
  )
}

/** What the day has in store. The forecast is always right; what is hard is being ready for it. */
export function BriefingScreen({ day, action, onStart, onBack }: { day: Day, action: string, onStart: () => void, onBack: () => void }) {
  return (
    <Screen onBack={onBack}>
      <div className="absolute left-3 z-20" style={{ top: 'calc(var(--safe-top) + 0.5rem)' }}>
        <button type="button" className="btn btn-ghost h-12 w-12 p-0" aria-label="Back" onClick={onBack}><BackIcon /></button>
      </div>
      <ScreenBody>
        <div className="my-auto flex flex-col" style={{ paddingTop: 'var(--safe-top)' }}>
          <DayPicture picture={day.picture} className="mx-auto h-[6.25rem] w-[6.25rem] short:h-16 short:w-16" />
          <h1 className="mt-2 text-center text-4xl font-extrabold leading-tight tracking-[-0.02em] short:mt-1 short:text-3xl">{titleOf(day)}</h1>
          <p className="mb-5 mt-2 text-center text-lg leading-snug short:mb-3 short:mt-1">
            {day.words.line[0]}
            <br />
            {day.words.line[1]}
          </p>
          <Forecast day={day} />
        </div>
      </ScreenBody>
      <ScreenActions>
        <button type="button" className="btn btn-secondary btn-main h-[4.125rem] w-full text-[1.4375rem]" onClick={onStart}>{action}</button>
      </ScreenActions>
    </Screen>
  )
}
