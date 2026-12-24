import type { RaceRun } from '@/lib/game/race-run'
import { houseOfRace } from '@ld/skirting-board-gp-core'
import { formatNumber } from '@ld/utils/number/format-number'
import { useSyncExternalStore } from 'react'
import { houseWords } from '@/lib/career/houses'
import { raceLabel } from '@/lib/career/tour-words'
import { PLACE_LABEL, ROOM_LABEL, SETUP } from '@/lib/career/words'
import { LIGHTS } from '@/lib/game/race-run'
import { PALETTE } from '@/lib/race'
import { rivalNames } from '@/lib/roster'

function useRaceView(run: RaceRun) {
  return useSyncExternalStore(run.subscribe, run.getView, run.getView)
}

/** The top of the screen during a race, in the place of the coins: the race, the lap and the player's place. */
export function RaceHud({ run }: { run: RaceRun }) {
  const view = useRaceView(run)
  const { race } = run
  const house = houseOfRace(race.id)
  return (
    <header className="flex h-full flex-col items-center bg-linear-to-b from-base-100 via-base-100/80 to-transparent px-4 pt-[calc(var(--safe-top)+0.5rem)]" data-testid="race-hud">
      <div className="flex items-baseline gap-3">
        <span className="text-5xl font-bold leading-none" data-testid="race-place">{view.phase === 'lights' ? 'Ready' : PLACE_LABEL[view.places[0]! - 1]}</span>
        <span className="sb-num text-lg">{`Lap ${view.lap}/${race.laps}`}</span>
      </div>
      <p className="mt-1 truncate text-sm">{`${house > 0 ? houseWords(house).name : ROOM_LABEL[race.room]}  ·  ${raceLabel(race)}`}</p>
    </header>
  )
}

/** Three lights, then away. Over the track until the start. */
export function StartLights({ run, top }: { run: RaceRun, top: number }) {
  const view = useRaceView(run)
  if (view.phase !== 'lights')
    return null
  return (
    <div className="pointer-events-none absolute inset-x-0 z-10 flex justify-center" style={{ top }} data-testid="start-lights">
      <div className="sb-panel flex gap-3 px-4 py-3" role="img" aria-label="Start lights">
        {Array.from({ length: LIGHTS }, (_, index) => (
          <span key={index} className={`size-9 rounded-full border-2 border-keyline ${index < view.lights ? 'bg-error' : 'bg-base-100'}`} />
        ))}
      </div>
    </div>
  )
}

/** The four cars and how far each has gone, the push bar, and the ways out. It takes the place of the upgrades. */
export function RacePanel({ run, onLeave }: { run: RaceRun, onLeave: () => void }) {
  const view = useRaceView(run)
  const cars = [
    { name: 'You', colour: null, setup: run.plan.setup },
    ...rivalNames(houseOfRace(run.race.id)).map((name, index) => ({ name, colour: PALETTE.rivals[index]!, setup: run.rivals[index]!.plan.setup })),
  ]
  const { taps } = run.options.career.push
  return (
    <section className="flex h-full flex-col justify-end gap-2 px-3 pb-[calc(var(--safe-bottom)+0.5rem)]" aria-label="Race" data-testid="race-panel">
      <ul className="sb-panel flex flex-col gap-1 px-3 py-2">
        {cars.map((car, index) => (
          <li key={car.name} className={`grid h-8 grid-cols-[2.25rem_4.75rem_1fr] items-center gap-2 ${index === 0 ? 'text-primary' : ''}`}>
            <span className="sb-num text-sm">{PLACE_LABEL[view.places[index]! - 1]}</span>
            <span className="flex items-center gap-1.5 truncate text-lg font-bold leading-none -my-0.5 py-0.5">
              <span className={`h-4 w-1.5 shrink-0 ${car.colour ? '' : 'bg-primary'}`} style={car.colour ? { backgroundColor: car.colour } : undefined} aria-hidden="true" />
              {car.name}
            </span>
            <span className="flex items-center gap-2">
              <span className="relative h-2 min-w-0 flex-1 bg-base-300" aria-hidden="true">
                <span className={`sb-run absolute inset-y-0 left-0 ${car.colour ? '' : 'bg-primary'}`} style={{ width: `${view.shares[index]! * 100}%`, ...(car.colour ? { backgroundColor: car.colour } : {}) }} />
              </span>
              <span className="w-14 text-right text-sm text-base-content/80">{SETUP[car.setup].label}</span>
            </span>
          </li>
        ))}
      </ul>
      <div
        className="relative h-7 shrink-0 overflow-hidden border-2 border-keyline bg-base-100"
        role="progressbar"
        aria-label="Push from tapping"
        aria-valuemin={0}
        aria-valuemax={taps}
        aria-valuenow={Math.round(view.push * taps)}
        data-testid="push"
      >
        <span className="sb-fill absolute inset-y-0 left-0 bg-secondary" style={{ width: `${view.push * 100}%` }} />
        <PushLabel full={view.push >= 1} taps={taps} className="text-base-content" />
        <span className="sb-fill absolute inset-0" style={{ clipPath: `inset(0 ${100 - view.push * 100}% 0 0)` }} aria-hidden="true">
          <PushLabel full={view.push >= 1} taps={taps} className="text-primary-content" />
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="btn btn-outline min-h-12 bg-base-100 text-lg" onClick={onLeave}>Leave race</button>
        <button type="button" className="btn btn-outline min-h-12 bg-base-100 text-lg" onClick={() => run.skip()}>Skip to finish</button>
      </div>
    </section>
  )
}

function PushLabel({ full, taps, className }: { full: boolean, taps: number, className: string }) {
  return (
    <span className={`absolute inset-0 flex items-center justify-between px-2 text-base font-bold leading-none ${className}`} aria-hidden="true">
      <span>PUSH</span>
      <span className="text-sm font-medium">{full ? 'Flat out!' : `Tap the track, ${formatNumber(taps)} times counts`}</span>
    </span>
  )
}
