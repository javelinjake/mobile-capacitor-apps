import type { FairResult } from '@ld/flea-market-core'
import { canPlayFair, favouredOn, inPounds, playFair, resultOf, themeOf } from '@ld/flea-market-core'
import { useMemo } from 'react'
import { ThingPicture } from '@/components/art/ThingPicture'
import { Screen, ScreenActions, ScreenBody, TitleBar } from '@/components/Screen'
import { dateName, useSundays } from '@/lib/clock'
import { useSave } from '@/lib/save/game'
import { useGoNews } from '@/lib/tables/goes'
import { Tables } from './Tables'
import { sayRow, sayTally } from './words'

/** Two of one line and three of the other, for the card. */
const ON_THE_CARD = [3, 1, 4, 2, 5]

interface SundayScreenProps {
  /** The code of a table they have been sent a link to. */
  invited: string | null
  onOpen: (date: string) => void
  onUnlock: () => void
  onBack: () => void
}

/** The Sunday fair: what this week’s is, and how everybody you know got on. */
export function SundayScreen({ invited, onOpen, onUnlock, onBack }: SundayScreenProps) {
  const save = useSave()
  const { latest, isOn, isDayAfter, next, left } = useSundays()
  const news = useGoNews(latest)
  const go = save.fairs[latest] ?? null
  const mine = useMemo(() => {
    const day = go && playFair(latest, go.moves)
    return day ? resultOf(day) : null
  }, [go, latest])
  const isPacked = go?.isPackedUp === true
  const isUnfinished = go !== null && !isPacked
  const canGo = (isOn && !isPacked) || (isDayAfter && isUnfinished)
  const canPlay = canPlayFair(save, latest)
  const shown = isOn ? latest : next

  return (
    <Screen onBack={onBack}>
      <TitleBar title="Sunday fair" onBack={onBack} />
      <ScreenBody className="gap-4">
        <section className="rounded-2xl bg-base-100 px-4 py-3.5 shadow-sm">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="big-words text-[1.375rem]">{themeOf(shown)}</h2>
            <p className="shrink-0 text-base font-semibold text-quiet">{isOn ? left : dateName(next)}</p>
          </div>
          <div aria-hidden="true" className="mt-1.5 flex justify-between">
            {ON_THE_CARD.map((step, at) => <ThingPicture key={step} thing={{ line: favouredOn(shown)[at % 2]!, step }} className="aspect-square w-[18.5%]" />)}
          </div>
          <p className="mt-2 text-[1.0625rem] leading-snug">{isOn ? 'The same van and the same customers for everyone. One go. Best takings by midnight.' : 'It’s only on a Sunday. The same van and the same customers for everyone, and one go each.'}</p>
        </section>
        {mine && (isPacked || !isOn) ? <Mine result={mine} date={latest} isOn={isOn} left={isPacked ? null : canGo ? 'You’re still in the middle of it. Finish it today and it counts.' : 'You never packed up, so it didn’t go on a table.'} /> : null}
        {news ? <p role="status" className="rounded-xl bg-secondary px-3 py-2 text-[1.0625rem] font-semibold">{news}</p> : null}
        <Tables date={latest} isOn={isOn} go={go} invited={invited} />
      </ScreenBody>
      {canGo && canPlay
        ? <ScreenActions><button type="button" className="btn btn-primary btn-main w-full" onClick={() => onOpen(latest)}>{go ? 'Back to the stall' : 'Open the stall'}</button></ScreenActions>
        : null}
      {!canPlay && !isPacked
        ? (
            <ScreenActions>
              <p className="text-center text-[1.0625rem] font-semibold leading-snug">You’ve had your free Sunday. The rest come with the whole hall.</p>
              <button type="button" className="btn btn-primary btn-main w-full" onClick={onUnlock}>Get every Sunday</button>
            </ScreenActions>
          )
        : null}
    </Screen>
  )
}

/** How your own go went. `left` is what there is to say about one that was never packed up. */
function Mine({ result, date, isOn, left }: { result: FairResult, date: string, isOn: boolean, left: string | null }) {
  const extra = sayRow(result, [result])
  const tally = sayTally(result)
  return (
    <section className="rounded-2xl bg-secondary px-4 py-3">
      <h2 className="big-words text-[1.5rem]">{`You took ${inPounds(result.takings)}`}</h2>
      <p className="mt-1 text-[1.0625rem] font-semibold leading-snug">{`${isOn ? '' : `On ${dateName(date)}. `}${tally}.${extra === tally ? '' : ` ${extra}.`}`}</p>
      {left ? <p className="mt-0.5 text-[1.0625rem] leading-snug">{left}</p> : null}
    </section>
  )
}
