import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { SettingsIcon } from '@/components/icons'
import { RoundButton, Screen } from '@/components/Screen'
import { game, useGame, useQueue } from '@/lib/game/game'
import { SETTINGS } from '@/lib/places'
import { useOpenPurchase } from '@/lib/use-open-purchase'
import { AwayPanel } from './AwayPanel'
import { MainButton } from './MainButton'
import { NumbersCard } from './NumbersCard'
import { PlaceBar } from './PlaceBar'
import { Scene } from './scene/Scene'
import { Upgrades } from './Upgrades'

/** The line under the button, until they've got the idea. */
const WHAT_THEY_DO = ['Two people: faster.', 'A cup: more money.']
const HINTS = [['You sell them tea.', 'Say it, and more people join.'], WHAT_THEY_DO, WHAT_THEY_DO]

/** How long the buttons ignore touches after they've moved, so a thumb that was tapping one doesn't press another. */
const SETTLES_IN = 700

/** True for a moment after getting somewhere new. */
function useJustArrived(place: number): boolean {
  const [settled, setSettled] = useState(place)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(place), SETTLES_IN)
    return () => clearTimeout(timer)
  }, [place])
  return settled !== place
}

/** Outside the door, the big button is in the middle, with a line about what to do. */
function OutsideControls() {
  const hint = HINTS[useQueue(queue => queue.bought.length)]
  return (
    <>
      <MainButton className="min-h-19" />
      <p className="flex min-h-12 flex-wrap content-center items-center justify-center py-0.5 text-center text-base font-semibold leading-[1.35]">{hint?.map(sentence => <span key={sentence} className="whitespace-pre">{`${sentence} `}</span>)}</p>
      <Upgrades />
    </>
  )
}

/** Everywhere else, it's at the bottom, under a thumb. */
function Controls() {
  return (
    <>
      <PlaceBar />
      <Upgrades />
      <MainButton className="mt-3 min-h-14.5 text-[min(1.25rem,6vw)]" />
    </>
  )
}

/** The purchase opens by itself once, the first time the queue stops at the coast with nothing over it. */
function useOfferOnce() {
  const openPurchase = useOpenPurchase()
  const isTime = useGame(({ save }) => game.isStopped() && !save.offered && !save.away)
  useEffect(() => {
    if (isTime && !game.getView().save.offered)
      openPurchase()
  })
}

/** The queue, and what to do about it. */
export function QueueScreen() {
  const navigate = useNavigate()
  const place = useQueue(queue => queue.place)
  const away = useGame(view => view.save.away)
  const justArrived = useJustArrived(place)
  const isOutside = place === 0

  useEffect(() => game.watch(), [])
  useOfferOnce()

  return (
    <Screen>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden overscroll-contain">
        <header className="z-10 flex shrink-0 items-center gap-3 px-3.5" style={{ paddingTop: 'calc(var(--safe-top) + 1rem)' }}>
          <NumbersCard />
          <RoundButton label="Settings" onPress={() => void navigate(SETTINGS)}><SettingsIcon /></RoundButton>
        </header>
        {/* The picture is as tall as there's room for, and lined up with the bottom. The rest of it goes behind the numbers. */}
        <main className={`relative min-h-[176px] flex-1 ${isOutside || away ? '' : '-mb-3'}`}>
          <Scene />
        </main>
        <div className={`z-10 flex shrink-0 flex-col bg-queue px-3.5 ${justArrived ? 'pointer-events-none' : ''} ${away ? 'pb-[max(1rem,6.6dvh)]' : isOutside ? 'pb-[max(1rem,8dvh)]' : 'pb-6 pt-1.5'}`}>
          {away ? <AwayPanel away={away} /> : isOutside ? <OutsideControls /> : <Controls />}
        </div>
      </div>
    </Screen>
  )
}
