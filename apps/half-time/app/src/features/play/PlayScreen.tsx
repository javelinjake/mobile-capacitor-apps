import type { Day, Grid, Wants } from '@ld/half-time-core'
import type { ReactNode } from 'react'
import type { Mood } from '@/components/map/Island'
import { bandOf, demandAt, NUMBERS } from '@ld/half-time-core'
import { useMediaQuery } from '@ld/react-utils'
import { useCallback, useMemo, useState } from 'react'
import { PauseIcon } from '@/components/icons'
import { Island } from '@/components/map/Island'
import { quietestOf, townStates } from '@/components/map/town-state'
import { RoundButton, Screen } from '@/components/Screen'
import { isDaily } from '@/lib/days'
import { useSettings } from '@/lib/save/game'
import { DemandCard } from './DemandCard'
import { Dial } from './Dial'
import { GasCard } from './GasCard'
import { HydroButton } from './HydroButton'
import { ImportsCard } from './ImportsCard'
import { PauseMenu } from './PauseMenu'
import { clockWords, importsWords, tipWords } from './play-words'
import { StartCard } from './StartCard'
import { useFeedback } from './use-feedback'
import { useKeys } from './use-keys'
import { usePlay } from './use-play'
import { YourPower } from './YourPower'

/** The same line as the `wide` variant in base.css: an iPad on its side. */
const WIDE = '(min-width: 56.25rem) and (min-aspect-ratio: 1/1)'

function moodOf(grid: Grid): Mood {
  if (grid.dark.length > 0 || grid.hertz < NUMBERS.BLACKOUT_BELOW)
    return 'dark'
  const band = bandOf(grid.hertz)
  return band === 'low' || band === 'high' ? 'low' : 'fine'
}

/** To the nearest quarter, so the speed of a moving line is not set again ten times a second. */
const toQuarter = (speed: number) => Math.round(speed * 4) / 4

function TheMap({ day, grid, wind }: { day: Day, grid: Grid, wind: number }) {
  const isWide = useMediaQuery(WIDE)
  const quietest = useMemo(() => quietestOf(day), [day])
  const towns = townStates(day, grid, quietest)
  return (
    <Island
      towns={towns}
      mood={moodOf(grid)}
      flow={toQuarter(1 + (demandAt(day, grid.second) - quietest) / 2)}
      wind={grid.second < grid.windOffUntil ? 0 : Math.max(0.25, toQuarter(wind / 2))}
      label="The island: a wind farm, a gas station, a reservoir and six towns"
      isClose={isWide}
    />
  )
}

/** A red edge round the map while it is going dark, which pulses while it is still getting worse. */
function RedFrame({ grid }: { grid: Grid }) {
  const isFalling = grid.hertz < NUMBERS.BLACKOUT_BELOW
  if (!isFalling && grid.dark.length === 0)
    return null
  return <div aria-hidden="true" className={`pointer-events-none absolute inset-0 -bottom-1 border-8 border-b-0 border-alarm wide:bottom-0 wide:border-b-8 ${isFalling ? 'pulsing' : ''}`} />
}

function Controls({ day, grid, wants, onWant }: { day: Day, grid: Grid, wants: Wants, onWant: (change: Partial<Wants>) => void }) {
  const { tapHydro } = useSettings()
  const wantGas = useCallback((gas: number) => onWant({ gas }), [onWant])
  const wantHydro = useCallback((hydro: boolean) => onWant({ hydro }), [onWant])
  const wantImports = useCallback((imports: number) => onWant({ imports }), [onWant])
  const size = 'h-[6.375rem] flex-1 short:h-[4.875rem] wide:w-full wide:flex-none'
  return (
    <>
      <GasCard making={grid.gas} wanted={wants.gas} onWant={wantGas} />
      {day.controls.includes('hydro') || day.controls.includes('imports')
        ? (
            <div className="flex gap-3.5 wide:min-h-0 wide:flex-col wide:gap-4">
              {day.controls.includes('hydro') ? <HydroButton isHeld={wants.hydro} reservoir={grid.reservoir} isTapped={tapHydro} onWant={wantHydro} className={`${size} wide:h-[10.625rem]`} /> : null}
              {day.controls.includes('imports') ? <ImportsCard wanted={wants.imports} words={importsWords(grid)} onWant={wantImports} className={`${size} wide:h-[6.75rem]`} /> : null}
            </div>
          )
        : null}
    </>
  )
}

function WithAKeyboard() {
  return (
    <section className="hidden rounded-[1.375rem] bg-hill px-5 py-[1.125rem] text-white [@media(min-height:47rem)]:wide:block">
      <h2 className="text-lg font-bold">With a keyboard</h2>
      <p className="mt-2 text-[1.0625rem] leading-normal">Left and right for gas. Space for hydro. Up and down for imports. P to pause.</p>
    </section>
  )
}

/** On a phone the dial and map are above the controls. On its side, an iPad has the map on the left and the rest on the right. */
function Layout({ title, clock, onPause, dial, map, demand, controls, frame }: {
  title: string
  clock: string
  onPause: () => void
  dial: ReactNode
  map: ReactNode
  demand: ReactNode
  controls: ReactNode
  frame: ReactNode
}) {
  const isWide = useMediaQuery(WIDE)
  const header = (
    <header className="relative z-10 flex shrink-0 items-start justify-between gap-3 pl-[1.125rem] pr-4 wide:px-8" style={{ paddingTop: isWide ? 'calc(var(--safe-top) + 1.625rem)' : 'calc(var(--safe-top) + 0.75rem)' }}>
      <div className="min-w-0">
        <h1 className="truncate text-[1.375rem] font-extrabold leading-tight wide:text-[2rem]">{title}</h1>
        <p className="text-base font-medium leading-tight wide:mt-1 wide:text-xl">{clock}</p>
      </div>
      <RoundButton label="Pause" onPress={onPause}><PauseIcon /></RoundButton>
    </header>
  )

  if (isWide) {
    return (
      <div className="flex min-h-0 flex-1">
        <main className="relative flex min-w-0 flex-1 flex-col" style={{ paddingBottom: 'calc(2rem + var(--safe-bottom))' }}>
          {header}
          <div className="min-h-0 flex-1 px-5 py-4">{map}</div>
          <div className="flex flex-col px-8">{demand}</div>
          {frame}
        </main>
        <aside aria-label="Controls" className="flex w-[26.875rem] shrink-0 flex-col gap-4 overflow-y-auto bg-night px-5" style={{ paddingTop: 'calc(var(--safe-top) + 1.5rem)', paddingBottom: 'calc(var(--safe-bottom) + 1.5rem)' }}>
          <div className="shrink-0 rounded-[1.75rem] bg-mint">{dial}</div>
          {controls}
          <WithAKeyboard />
        </aside>
      </div>
    )
  }
  return (
    <main className="flex min-h-0 flex-1 flex-col">
      <div className="relative flex min-h-0 flex-1 flex-col">
        {header}
        {dial}
        <div className="min-h-0 flex-1">{map}</div>
        {frame}
      </div>
      <div className="mt-1 shrink-0 rounded-t-[1.625rem] bg-night px-[1.125rem] pt-4 text-white short:pt-2.5" style={{ paddingBottom: 'calc(1.125rem + var(--safe-bottom))' }}>
        <div className="mx-auto flex max-w-[34rem] flex-col gap-3.5 short:gap-2">
          {demand}
          {controls}
        </div>
      </div>
    </main>
  )
}

/** One go at one day. `onAgain` starts another from the beginning. */
export function PlayScreen({ day, isKickedOff, onAgain, onLeave, onOver }: { day: Day, isKickedOff: boolean, onAgain: () => void, onLeave: () => void, onOver: () => void }) {
  const play = usePlay(day, { isKickedOff, onOver })
  const { phase, evening: { grid, wants, diary } } = play
  const said = useFeedback(day, grid, phase)
  const [isReadingPower, setReadingPower] = useState(false)
  useKeys(day, play)

  function leave() {
    play.putDown()
    onLeave()
  }

  function again() {
    play.putDown()
    onAgain()
  }

  return (
    <Screen onBack={play.pause} isWide insetBottom={false}>
      <div className={`flex min-h-0 flex-1 flex-col ${phase === 'running' ? '' : 'held-still'}`}>
        <Layout
          title={day.name}
          clock={clockWords(day, grid.second)}
          onPause={play.pause}
          dial={<Dial hertz={grid.hertz} className="-mt-0.5 h-[9.375rem] shrink-0 short:h-[7.25rem] sm:h-60 wide:mt-0 wide:h-[12.25rem] wide:py-2" />}
          map={<TheMap day={day} grid={grid} wind={play.wind} />}
          demand={<DemandCard day={day} second={grid.second} making={play.making} made={diary.made} tip={tipWords(day, grid)} />}
          controls={<Controls day={day} grid={grid} wants={wants} onWant={play.ask} />}
          frame={<RedFrame grid={grid} />}
        />
      </div>
      <p role="status" className="sr-only">{said}</p>
      {phase === 'waiting' && !isKickedOff ? <StartCard day={day} onStart={play.begin} onLeave={leave} /> : null}
      {phase === 'paused' && !isReadingPower
        ? <PauseMenu isDaily={isDaily(day.id)} onCarryOn={play.carryOn} onAgain={again} onPower={() => setReadingPower(true)} onLeave={leave} />
        : null}
      {isReadingPower ? <YourPower onClose={() => setReadingPower(false)} /> : null}
    </Screen>
  )
}
