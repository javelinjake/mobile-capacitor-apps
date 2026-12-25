import type { ReactNode } from 'react'
import { allBestParts, handsOf, usualTime } from '@ld/two-point-two-core'
import { useNavigate } from 'react-router'
import { Actions, Screen, ScreenBody, TitleBar } from '@/components/Screen'
import { howPlace, morePlace, PRACTICE } from '@/lib/places'
import { useSave } from '@/lib/save/game'
import { shopMode } from '@/lib/services/shop'
import { timeWords } from '@/lib/words'
import { TimesChart } from './TimesChart'

/** Goes on the chart: as many as can be told apart on a phone. */
const SHOWN = 15

function Tile({ children, words, isBest = false }: { children: string, words: string, isBest?: boolean }) {
  return (
    <div className="flex flex-col-reverse justify-end rounded-box bg-white px-4 py-3">
      <dt className="text-base font-semibold leading-tight">{words}</dt>
      <dd><span className={`figure block text-[2.125rem] ${isBest ? 'text-best' : ''}`}>{children}</span></dd>
    </div>
  )
}

const Note = ({ children }: { children: ReactNode }) => <p className="rounded-box bg-white px-4 py-3.5 text-lg leading-snug">{children}</p>

/** How it has been going, for whichever way they are playing. */
export function TimesScreen({ onBack }: { onBack: () => void }) {
  const save = useSave()
  const navigate = useNavigate()
  const hands = handsOf(save)
  const times = save.times[hands]
  const recent = times.recent.slice(-SHOWN)
  const usual = usualTime(times)
  const together = allBestParts(times)
  const dailies = Object.values(save.dailies).filter(record => record.hands === hands).length
  const canBuy = !save.unlocked && shopMode() !== 'none'

  return (
    <Screen onBack={onBack}>
      <TitleBar title="Your times" onBack={onBack} />
      <ScreenBody className="gap-3.5">
        {hands === 'one' ? <p className="text-lg font-semibold leading-snug">One finger at a time. Three fingers has its own.</p> : null}
        {recent.length > 0 ? <TimesChart times={recent} best={times.best} /> : <Note>Nothing yet. Have a go and it’ll all be here, wheels and all.</Note>}
        <dl className="grid grid-cols-2 gap-2.5">
          <Tile words="best ever" isBest={times.best !== undefined}>{times.best === undefined ? '–' : timeWords(times.best)}</Tile>
          <Tile words="usual">{usual === undefined ? '–' : timeWords(usual)}</Tile>
          <Tile words={dailies === 1 ? 'daily stop' : 'daily stops'}>{String(dailies)}</Tile>
          <Tile words={times.lost === 1 ? 'wheel lost' : 'wheels lost'}>{String(times.lost)}</Tile>
        </dl>
        {together === undefined
          ? null
          : (
              <section className="flex flex-col gap-2 rounded-box bg-white px-4 py-3.5">
                <h2 className="font-sans text-[1.0625rem] font-semibold leading-snug">Best of each job, added up</h2>
                <p className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
                  <span className="figure text-[2.125rem]">{timeWords(together)}</span>
                  <span className="text-[1.0625rem] font-semibold leading-tight">if you ever put it together</span>
                </p>
              </section>
            )}
      </ScreenBody>
      <Actions>
        <button type="button" className="btn btn-primary w-full" onClick={() => void navigate(save.hasLearned ? PRACTICE : howPlace(PRACTICE))}>Practise</button>
        {canBuy ? <button type="button" className="btn w-full bg-white" onClick={() => void navigate(morePlace('times'))}>Take the ads off</button> : null}
      </Actions>
    </Screen>
  )
}
