import { bakesMade, describe, feedProblem, howLongHeIsFine, LOOKS, looksOwned, progressNow, setFridge, startedBy, stateNow } from '@ld/mother-dough-core'
import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router'
import { SettingsIcon } from '@/components/icons'
import { Kitchen } from '@/components/Kitchen'
import { COLUMN, Screen } from '@/components/Screen'
import { localTime, useTime } from '@/lib/clock'
import { useFamily } from '@/lib/family/use-family'
import { haptics } from '@/lib/haptics'
import { BAKE, DOUBLED, FAMILY, FEED, JARS, NAME, SETTINGS } from '@/lib/places'
import { game, useHim } from '@/lib/save/game'
import { playSound } from '@/lib/sounds/sounds'
import { AskAboutReminders } from './AskAboutReminders'
import { HisJar } from './HisJar'

/** How he is, right now. */
export function HomeScreen() {
  const save = useHim()
  const { starter, roots, bakes, ownsJars } = save
  const now = useTime()
  const navigate = useNavigate()
  const { family } = useFamily()
  const { title, detail } = describe(starter, now)
  const { mood } = stateNow(starter, now)
  const isOnTheWayUp = mood === 'justFed' || mood === 'rising' || mood === 'doubled'
  const baked = bakesMade(bakes)
  useDoubling(mood === 'doubled')

  return (
    <Screen>
      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">
        <Kitchen className="min-h-[19rem] flex-1">
          <header className={`flex shrink-0 items-start gap-3 px-5 ${COLUMN}`} style={{ paddingTop: 'calc(var(--safe-top) + 1.125rem)' }}>
            <div className="min-w-0 flex-1 pt-1">
              <h1 className={starter.name.length > 10 ? 'text-[1.75rem]' : 'text-[2.5rem] leading-none'}>{starter.name}</h1>
              {roots ? <p className="mt-0.5 text-[1.0625rem] font-bold">{startedBy(roots.founder)}</p> : null}
            </div>
            <button type="button" className="btn btn-corner shrink-0" aria-label="Settings" onClick={() => void navigate(SETTINGS)}><SettingsIcon /></button>
          </header>
          <HisJar save={save} now={now} />
        </Kitchen>
        <section aria-label="How he is" className={`relative z-10 -mt-px shrink-0 rounded-t-[1.75rem] bg-base-100 px-5 pt-5 ${COLUMN}`} style={{ paddingBottom: 'calc(var(--safe-bottom) + 1.25rem)' }}>
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-[1.6875rem]" aria-live="polite">{title}</h2>
            <p className="text-right text-[1.0625rem] font-bold">{detail}</p>
          </div>
          <div className="mt-2.5 h-3.5 overflow-hidden rounded-full bg-track" aria-hidden="true">
            <div className="h-full rounded-full bg-jam" style={{ width: `${isOnTheWayUp ? progressNow(starter, now) * 100 : 0}%` }} />
          </div>
          <div className="mt-5 flex gap-2.5">
            <WhatToDo save={save} now={now} />
          </div>
          <nav aria-label="Around the kitchen" className="mt-3.5 grid grid-cols-3 gap-2.5">
            <Tile label="Family" value={family ? `${family.living} living` : 'Who’s who'} onPress={() => void navigate(FAMILY)} />
            <Tile label="Baked" value={baked === 0 ? 'Nothing yet' : baked === 1 ? '1 bake' : `${baked} bakes`} onPress={() => void navigate(BAKE)} />
            <Tile label="Jars" value={`${looksOwned(ownsJars).length} of ${LOOKS.length}`} onPress={() => void navigate(JARS)} />
          </nav>
          {family?.isNameHidden
            ? <button type="button" className="btn btn-words mt-3 w-full" onClick={() => void navigate(NAME)}>Nobody can see his name. Give him another?</button>
            : <p className="mt-6 text-center text-base font-bold short:mt-3">{howLongHeIsFine(starter, now, localTime)}</p>}
        </section>
      </main>
      <AskAboutReminders />
    </Screen>
  )
}

/** The one thing to do about him now. When he has doubled that is to use him, and he can still be fed instead. */
function WhatToDo({ save: { starter }, now }: { save: ReturnType<typeof useHim>, now: number }) {
  const navigate = useNavigate()
  const main = 'btn btn-primary btn-main flex-1'
  const problem = feedProblem(starter, now)

  if (problem === 'inTheFridge')
    return <button type="button" className={main} onClick={() => game.change(save => setFridge(save, false, now))}>Take him out</button>
  if (stateNow(starter, now).mood === 'doubled') {
    return (
      <>
        <button type="button" className={main} onClick={() => void navigate(DOUBLED)}>Bake or split</button>
        <button type="button" className="btn btn-secondary btn-main px-6" onClick={() => void navigate(FEED)}>Feed</button>
      </>
    )
  }
  if (problem === 'tooSoon')
    return <button type="button" className={main} disabled>Full for now</button>
  return <button type="button" className={main} onClick={() => void navigate(FEED)}>Feed him</button>
}

function Tile({ label, value, onPress }: { label: string, value: string, onPress: () => void }) {
  return (
    <button type="button" className="flex h-[4.5rem] flex-col items-center justify-center gap-0.5 rounded-[1.125rem] bg-gingham px-1 short:h-16" onClick={onPress}>
      <span className="text-[1.0625rem] font-extrabold leading-tight">{label}</span>
      <span className="text-[0.9375rem] font-bold leading-tight">{value}</span>
    </button>
  )
}

/** Seen to double: he goes pop. Not for somebody who opens the app and finds that he already has. */
function useDoubling(isDoubled: boolean) {
  const wasDoubled = useRef(isDoubled)
  useEffect(() => {
    if (isDoubled && !wasDoubled.current) {
      playSound('pop')
      haptics.buzz('success')
    }
    wasDoubled.current = isDoubled
  }, [isDoubled])
}
