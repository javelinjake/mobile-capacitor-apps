import type { DartsId, Game, MatId } from '@ld/treble-top-core'
import type { ReactNode } from 'react'
import type { Thrown } from './use-throws'
import { boardFor, canWinWithOneDart, dartsInTheBoard, flickFromBar, landlordOf, pubOf, sayMatch, withStrength } from '@ld/treble-top-core'
import { useEffect, useMemo, useState } from 'react'
import { PauseIcon } from '@/components/icons'
import { MatSheet } from '@/components/MatSheet'
import { Screen } from '@/components/Screen'
import { FlickArrow, TapToThrow } from '@/components/throwing/ThrowControls'
import { ThrowingBoard } from '@/components/throwing/ThrowingBoard'
import { useBar } from '@/components/throwing/use-bar'
import { useSight } from '@/components/throwing/use-sight'
import { useThrowKeys } from '@/components/throwing/use-throw-keys'
import { setPlaying } from '@/lib/playing'
import { useSettings } from '@/lib/save/game'
import { stopSpeaking } from '@/lib/services/speech'
import { goIntoThePub, hushThePub, leaveThePub } from '@/lib/sounds/sounds'
import { feelIt } from './feedback'
import { LastDart } from './LastDart'
import { MatRow } from './MatRow'
import { PauseSheet } from './PauseSheet'
import { ScorePanel } from './ScorePanel'
import { useThrows } from './use-throws'

interface MatchScreenProps {
  game: Game
  set: DartsId
  onPlay: (game: Game) => void
  onLeave: () => void
}

/** The pub, for as long as this match is on: its noise, the hush when one dart can win it, and nothing reloading. */
function useThePub({ run, match }: Game) {
  useEffect(() => {
    goIntoThePub()
    setPlaying(true)
    return () => {
      leaveThePub()
      setPlaying(false)
      stopSpeaking()
    }
  }, [])
  const isQuiet = useMemo(() => canWinWithOneDart(run, match), [run, match])
  useEffect(() => hushThePub(isQuiet), [isQuiet])
}

/** One match: the score, the board, and the whole of the rest of the screen to throw from. */
export function MatchScreen({ game, set, onPlay, onLeave }: MatchScreenProps) {
  const { run } = game
  const settings = useSettings()
  const landlord = landlordOf(run)
  const [openMat, setOpenMat] = useState<MatId | null>(null)
  const [isPaused, setPaused] = useState(false)
  /** The darts that were already in the board when the screen opened don’t fly in again. */
  const [alreadyIn] = useState(game.match.hits.length)
  useThePub(game)

  function whenItLands(thrown: Thrown, isSeen: boolean) {
    onPlay(thrown.game)
    if (isSeen)
      feelIt(thrown, settings)
  }

  const { flying, landed, throwDart } = useThrows({ game, onLand: whenItLands })
  const { match } = flying?.game ?? game
  const isReady = game.stage === 'throwing' && !flying
  const isTapping = settings.tapToThrow
  const { aim, isHeld, nudgeBy, pad } = useSight({
    isLeftHanded: settings.leftHanded,
    onFlick: isTapping ? undefined : (from, flick) => throwDart(from, withStrength(flick, settings.strength)),
  })
  const bar = useBar(isTapping && isReady && !isPaused)
  const tapThrow = () => isReady && throwDart(aim, flickFromBar(bar.read(), Math.random))
  useThrowKeys({ onArrow: nudgeBy, onSpace: isTapping ? tapThrow : undefined })

  const board = useMemo(() => boardFor(run, 0), [run])
  const inTheBoard = dartsInTheBoard(match)
  const first = match.hits.length - inTheBoard.length
  const darts = inTheBoard.map(({ x, y }, index) => ({ x, y, place: first + index, isThrown: first + index >= alreadyIn }))

  return (
    <Screen onBack={() => isPaused ? onLeave() : setPaused(true)}>
      <MatchHeader title={landlord?.name ?? pubOf(run.match).name} line={sayMatch(run)} isLeftHanded={settings.leftHanded} onPause={() => setPaused(true)} />
      <ScorePanel match={game.match} />
      <main className="pointer-events-none relative flex min-h-0 flex-1 flex-col">
        <div
          role="application"
          aria-label="Throwing area. Arrow keys move the sight."
          tabIndex={0}
          className="pointer-events-auto absolute inset-0 touch-none -outline-offset-4"
          {...pad}
        />
        <div className="relative min-h-0 flex-1 pt-2">
          <ThrowingBoard
            className="h-full w-full"
            board={board}
            turned={(landlord?.turns ?? 0) * game.match.hits.length}
            darts={darts}
            set={set}
            isMarked={settings.markRedBeds}
            aim={game.stage === 'throwing' ? aim : null}
            isHeld={isHeld}
            isDark={Boolean(landlord?.dark) && (isHeld || flying !== null)}
          >
            {landlord?.turns ? <TurnArrow /> : null}
          </ThrowingBoard>
        </div>
        <div className="relative shrink-0 pb-3 pt-2 short:pb-1.5">
          <LastDart thrown={landed} idle={isTapping ? 'Slide to aim, then stop the bar on green.' : 'Slide to aim, then flick up to throw.'} />
          {run.mats.length > 0 ? <div className="touch-none" {...pad}><MatRow mats={run.mats} onPick={setOpenMat} /></div> : null}
          <Below isTapping={isTapping} hint={run.mats.length > 0 ? 'Tap a mat to see what it does.' : 'Win a match to pick your first beer mat.'}>
            {isTapping ? <TapToThrow bar={bar} isReady={isReady} onThrow={tapThrow} /> : <FlickArrow className="mt-1 h-[4.5rem] short:h-11" />}
          </Below>
        </div>
      </main>
      <MatSheet mat={openMat} held={run.mats} onClose={() => setOpenMat(null)} />
      <PauseSheet isOpen={isPaused} onClose={() => setPaused(false)} onLeave={onLeave} />
    </Screen>
  )
}

function MatchHeader({ title, line, isLeftHanded, onPause }: { title: string, line: string, isLeftHanded: boolean, onPause: () => void }) {
  return (
    <header className={`flex shrink-0 items-start gap-3 pb-2.5 pl-5 pr-4 ${isLeftHanded ? 'flex-row-reverse pl-4 pr-5' : ''}`} style={{ paddingTop: 'calc(var(--safe-top) + 0.875rem)' }}>
      <div className="min-w-0 flex-1">
        <h1 className="big-words text-[1.5625rem] leading-[1.1]">{title}</h1>
        <p className="mt-0.5 text-[1.0625rem] text-soft">{line}</p>
      </div>
      <button type="button" aria-label="Pause" className="btn btn-neutral h-12 min-h-0 w-12 shrink-0 rounded-[0.875rem] p-0" onClick={onPause}><PauseIcon /></button>
    </header>
  )
}

/** Which way Spinning Norm sends the board. */
function TurnArrow() {
  return <path d="M298 20A203 203 0 0 1 361 78M340 74L363 81L368 56" className="stroke-gold" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
}

function Below({ isTapping, hint, children }: { isTapping: boolean, hint: string, children: ReactNode }) {
  return (
    <div className="px-5 pt-1">
      {children}
      {isTapping ? null : <p className="mt-0.5 text-center text-[0.9375rem] text-soft short:hidden">{hint}</p>}
    </div>
  )
}
