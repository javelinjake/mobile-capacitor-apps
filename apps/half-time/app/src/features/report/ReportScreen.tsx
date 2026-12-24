import type { Day, Evening, Report } from '@ld/half-time-core'
import type { ReactNode } from 'react'
import { timeAt, TOWNS } from '@ld/half-time-core'
import { formatNumber } from '@ld/utils/number/format-number'
import { useEffect } from 'react'
import { Bulb } from '@/components/Bulbs'
import { ChartLabels } from '@/components/charts/ChartLabels'
import { HertzChart } from '@/components/charts/HertzChart'
import { Screen, ScreenActions, ScreenBody } from '@/components/Screen'
import { playSound } from '@/lib/sounds/sounds'
import { asLabel, millions, tonnes } from '@/lib/words'

function LightRow({ isLit, name, children }: { isLit: boolean, name: string, children: ReactNode }) {
  return (
    <li className="flex items-center gap-3 border-t-2 border-track py-[0.6875rem] short:py-2">
      <Bulb isLit={isLit} width={30} />
      <span className="sr-only">{isLit ? 'Won:' : 'Not won:'}</span>
      <span className="flex-1 text-lg font-bold leading-tight">{name}</span>
      <span className="text-[1.0625rem] font-semibold">{children}</span>
    </li>
  )
}

/** A name under each surge, and the time the day opened if there is room. */
function labelsOf(day: Day) {
  return [
    ...day.surges.map(({ at, rise, name }) => ({ second: at + rise, words: asLabel(name) })),
    { second: 0, words: timeAt(day.clock, 0) },
    { second: day.seconds, words: timeAt(day.clock, day.seconds) },
  ]
}

/** The lights come on one at a time, and are heard to. */
function useLightSounds(won: number) {
  useEffect(() => {
    const timers = Array.from({ length: won }, (_, index) => setTimeout(() => playSound('light', 0.7), 350 + index * 220))
    return () => timers.forEach(clearTimeout)
  }, [won])
}

/** How the day went, why, and the three lights. `actions` is what comes next. */
export function ReportScreen({ day, evening, report, leastCarbon, actions, onBack }: {
  day: Day
  evening: Evening
  report: Report
  /** The least carbon on a day when nobody went dark, if there has been one. */
  leastCarbon?: number
  actions: ReactNode
  onBack: () => void
}) {
  const { score, lights } = report
  useLightSounds(report.won)
  const hasDoneBetter = leastCarbon !== undefined && leastCarbon < score.carbon

  return (
    <Screen onBack={onBack}>
      <ScreenBody>
        <div className="my-auto flex flex-col gap-[1.125rem] short:gap-3" style={{ paddingTop: 'var(--safe-top)' }}>
          <header className="text-center">
            <h1 className="text-[2.0625rem] font-extrabold leading-[1.08] tracking-[-0.02em] short:text-[1.75rem]">{report.title}</h1>
            <p className="mt-2 text-lg leading-snug short:mt-1">{report.line}</p>
          </header>
          <section className="rounded-[1.625rem] bg-white p-[1.125rem]">
            <h2 className="text-lg font-bold">{day.words.report}</h2>
            <HertzChart hertz={evening.diary.hertz} label={`Frequency through the day. Steady for ${score.steady}% of it.`} className="mt-2.5 h-24 short:h-20" />
            <ChartLabels labels={labelsOf(day)} seconds={day.seconds} className="mb-4 mt-[0.3125rem] short:mb-2.5" />
            <ul>
              <LightRow isLit={lights.nobodyDark} name="Nobody in the dark">{`${report.townsLit} of ${TOWNS.length} towns`}</LightRow>
              <LightRow isLit={lights.steady} name="Steady">{`${score.steady}% of the day`}</LightRow>
              <LightRow isLit={lights.underBudget} name="Under budget">{millions(score.cost)}</LightRow>
            </ul>
            <div className="flex items-baseline justify-between gap-3 border-t-2 border-track pt-3 text-[1.0625rem] font-semibold">
              <span>Carbon</span>
              <span className="text-right">{hasDoneBetter ? `${tonnes(score.carbon)}, best ${formatNumber(leastCarbon)}` : tonnes(score.carbon)}</span>
            </div>
            <p className="mt-3 text-base leading-snug text-muted">{report.sentence}</p>
          </section>
        </div>
      </ScreenBody>
      <ScreenActions>{actions}</ScreenActions>
    </Screen>
  )
}
