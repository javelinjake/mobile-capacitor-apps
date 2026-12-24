import type { ResultAction } from './ResultPanel'
import type { Race } from '@/lib/race/use-race'
import { useAppState, useKeepAwake, useNetworkStatus } from '@ld/native/react'
import { cornersOf } from '@ld/one-lap-core'
import { useToast } from '@ld/ui'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { PauseIcon } from '@/components/icons'
import { Screen } from '@/components/Screen'
import { haptics } from '@/lib/feedback/haptics'
import { useLapsDriven } from '@/lib/race/lap-count'
import { useSettings } from '@/lib/settings'
import { playBlip } from '@/lib/sounds/sounds'
import { dateWords } from '@/lib/words'
import { DriveHud } from './DriveHud'
import { HowToSteer } from './HowToSteer'
import { useReading } from './hud'
import { lineUp } from './line-up'
import { PauseSheet } from './PauseSheet'
import { resultWords } from './result-words'
import { ResultPanel } from './ResultPanel'
import { steeringLesson } from './steering-lesson'
import { ThumbHints } from './ThumbHints'
import { useDrive } from './use-drive'
import { useLapBook } from './use-lap-book'
import { useSteering } from './use-steering'

export interface DriveScreenProps {
  race: Race
  /** The server's clock. */
  now: number
  /** The day whose track is open. It can move on while somebody is still on yesterday's. */
  today: string | undefined
}

/** One track, for as many laps as you like. */
export function DriveScreen(props: DriveScreenProps) {
  const navigate = useNavigate()
  const { steering } = useSettings()
  const [isTaught, setTaught] = useState(steeringLesson.isSeen)
  const [isFirstLap] = useState(!isTaught)
  if (!isTaught) {
    return (
      <HowToSteer
        loop={props.race.track}
        colour={props.race.me.colour}
        steering={steering}
        onBack={() => void navigate('/', { replace: true })}
        onDone={() => {
          steeringLesson.markSeen()
          setTaught(true)
        }}
      />
    )
  }
  return <Driving {...props} isFirstLap={isFirstLap} />
}

function Driving({ race, now, today, isFirstLap }: DriveScreenProps & { isFirstLap: boolean }) {
  const navigate = useNavigate()
  const toast = useToast()
  const { isOnline } = useNetworkStatus()
  const { onPause } = useAppState()
  const { view, steering, showsNames } = useSettings()
  const { track } = race
  const { table, crew, pace, best, rival, standings, result, finish } = useLapBook(race, now)
  const laps = useLapsDriven(track.day)
  const words = result && resultWords(result)

  const me = { colour: table.me.colour, hasGoldWing: crew?.winners.includes(table.me.id) ?? false }
  const drive = useDrive({
    loop: track,
    pace,
    lineUp: useMemo(() => lineUp(track, standings.rows, best, rival), [track, standings.rows, best, rival]),
    me,
    view,
    showsNames,
    hasMap: true,
    onFinish: (lap) => {
      const isBest = best === null || lap.steps < best.steps
      playBlip(best === null ? 'first' : isBest ? 'best' : 'finish')
      haptics.buzz(isBest ? 'success' : 'warning')
      finish(lap)
    },
    onLost: () => toast.push('Two minutes is as long as a lap can be. Have another go.'),
  })
  const { phase, canvas, hud, start, pause, carryOn } = drive
  const steer = useSteering(drive, steering)
  useKeepAwake(phase === 'driving')
  useEffect(() => onPause(pause), [onPause, pause])

  const firstCorner = useMemo(() => cornersOf(track)[0]?.to ?? 60, [track])
  const isPastCorner = useReading(hud, ({ far }) => far > firstCorner)
  const showsThumbs = isFirstLap && laps === 0 && !isPastCorner && phase !== 'done'

  const isOver = race.isToday && today !== undefined && today !== track.day
  const home = () => void navigate('/')
  const again: ResultAction = isOver
    ? { label: 'Drive the new track', onPress: () => void navigate(`/drive/${today}`, { replace: true }) }
    : { label: 'Again', onPress: start }
  const actions: ResultAction[] = race.isToday && !isOver
    ? [
        { label: crew ? 'Send it to the group' : 'Send it to a mate', onPress: () => void navigate('/share') },
        { label: 'Full table', onPress: () => void navigate('/table') },
      ]
    : [
        { label: 'Home', onPress: home },
        { label: 'Past tracks', onPress: () => void navigate('/past') },
      ]

  return (
    <Screen insetBottom={false} onBack={() => (phase === 'driving' ? pause() : home())}>
      <div className="flex min-h-0 flex-1 touch-none select-none flex-col [-webkit-touch-callout:none]" {...steer}>
        {phase === 'done'
          ? null
          : (
              <header className="flex min-h-19 shrink-0 items-center gap-3 px-4.5 short:min-h-15" style={{ paddingTop: 'var(--safe-top)' }}>
                <div className="min-w-0 flex-1">
                  <h1 className="truncate font-race text-[2.125rem] font-extrabold leading-tight short:text-3xl">{track.name}</h1>
                  <p className="truncate text-base leading-tight">{race.isToday ? `Lap ${laps + 1} today` : `${dateWords(track.day)}, lap ${laps + 1}`}</p>
                </div>
                <button type="button" aria-label="Pause" className="btn btn-secondary size-12 shrink-0 border-0 p-0" onClick={() => (phase === 'driving' ? pause() : home())}>
                  <PauseIcon className="size-6.5" />
                </button>
              </header>
            )}
        <main className="relative min-h-24 flex-1">
          <canvas ref={canvas} role="img" aria-label={`Your car on ${track.name}, seen from above`} className="absolute inset-0 block size-full" />
          {phase === 'ready' ? <ReadyCard steering={steering} /> : null}
          {showsThumbs ? <ThumbHints steering={steering} /> : null}
        </main>
        {phase === 'done' && words && result
          ? (
              <ResultPanel
                {...words}
                steps={result.steps}
                rows={result.is.rows}
                note={isOver ? 'It’s gone midnight, and it still counts.' : words.isBest && !isOnline ? 'No signal. It’s kept on your phone, and goes when there is some.' : null}
                again={again}
                actions={actions}
              />
            )
          : <DriveHud hud={hud} rows={standings.rows} />}
      </div>
      <PauseSheet open={phase === 'paused'} onCarryOn={carryOn} onRestart={start} onHome={home} />
    </Screen>
  )
}

/** The car waits on the line for the first thumb, and that thumb is already steering. */
function ReadyCard({ steering }: { steering: 'sides' | 'slide' }) {
  return (
    <p className="pointer-events-none absolute left-4.5 right-28 top-4.5 max-w-60 rounded-field bg-you px-4 py-2.5 font-race text-[1.75rem] font-extrabold leading-none text-tarmac">
      {steering === 'slide' ? 'Put a thumb down to go' : 'Press a side to go'}
    </p>
  )
}
