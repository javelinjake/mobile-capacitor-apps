import type { LevelNews } from './star-news'
import type { Race } from '@/lib/race/use-race'
import { useAppState, useKeepAwake, useNetworkStatus } from '@ld/native/react'
import { cornersOf, levelAfter, levelById } from '@ld/one-lap-core'
import { useToast } from '@ld/ui'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { PauseIcon } from '@/components/icons'
import { Screen } from '@/components/Screen'
import { haptics } from '@/lib/feedback/haptics'
import { useLapsDriven } from '@/lib/race/lap-count'
import { useLevels } from '@/lib/race/use-levels'
import { useTrackAhead } from '@/lib/race/use-race'
import { useSettings } from '@/lib/settings'
import { playBlip } from '@/lib/sounds/sounds'
import { dateWords, starsWords } from '@/lib/words'
import { afterLap, wayOut } from './after-lap'
import { DriveHud } from './DriveHud'
import { GhostPicker } from './GhostPicker'
import { HowToSteer } from './HowToSteer'
import { useReading } from './hud'
import { lineUp } from './line-up'
import { PauseSheet } from './PauseSheet'
import { resultWords } from './result-words'
import { ResultPanel } from './ResultPanel'
import { levelNews } from './star-news'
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
        onBack={() => void navigate(wayOut(props.race.kind).path, { replace: true })}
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
  const { table, crew, pace, best, held, rival, standings, result, finish } = useLapBook(race, now)
  const laps = useLapsDriven(track.id)
  const words = result && resultWords(result)
  const times = track.stars[pace]

  const level = levelById(track.id)
  const { list, starsOn } = useLevels(level !== null)
  const [news, setNews] = useState<LevelNews | null>(null)
  useTrackAhead(level ? levelAfter(level)?.id : undefined)

  const cars = useMemo(() => lineUp(track, pace, standings.rows, best, rival), [track, pace, standings.rows, best, rival])
  const me = { colour: table.me.colour, hasGoldWing: crew?.winners.includes(table.me.id) ?? false }
  const drive = useDrive({
    loop: track,
    pace,
    lineUp: cars,
    me,
    view,
    showsNames,
    hasMap: true,
    onFinish: (lap) => {
      const isBest = best === null || lap.steps < best.steps
      playBlip(best === null ? 'first' : isBest ? 'best' : 'finish')
      haptics.buzz(isBest ? 'success' : 'warning')
      const stars = finish(lap)
      if (level)
        setNews(levelNews(level, starsOn, stars.held, id => list?.levels.find(one => one.id === id)?.name))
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

  const isOver = race.kind === 'today' && today !== undefined && today !== track.id
  const go = (path: string, how?: { replace: boolean }) => void navigate(path, how)
  const out = wayOut(race.kind)
  const leave = () => go(out.path)
  const place = level ? `${level.cup.name} ${level.number}, lap ${laps + 1}` : race.kind === 'today' ? `Lap ${laps + 1} today` : `${dateWords(track.id)}, lap ${laps + 1}`
  const note = isOver ? 'It’s gone midnight, and it still counts.' : words?.isBest && !isOnline ? 'No signal. It’s kept on your phone, and goes when there is some.' : news?.note ?? null

  return (
    <Screen insetBottom={false} onBack={() => (phase === 'driving' ? pause() : leave())}>
      <div className="flex min-h-0 flex-1 touch-none select-none flex-col [-webkit-touch-callout:none]" {...steer}>
        {phase === 'done'
          ? null
          : (
              <header className="flex min-h-19 shrink-0 items-center gap-3 px-4.5 short:min-h-15" style={{ paddingTop: 'var(--safe-top)' }}>
                <div className="min-w-0 flex-1">
                  <h1 className="truncate font-race text-[2.125rem] font-extrabold leading-tight short:text-3xl">{track.name}</h1>
                  <p className="truncate text-base leading-tight">{place}</p>
                </div>
                <button type="button" aria-label="Pause" className="btn btn-secondary size-12 shrink-0 border-0 p-0" onClick={() => (phase === 'driving' ? pause() : leave())}>
                  <PauseIcon className="size-6.5" />
                </button>
              </header>
            )}
        <main className="relative min-h-24 flex-1">
          <canvas ref={canvas} role="img" aria-label={`Your car on ${track.name}, seen from above`} className="absolute inset-0 block size-full" />
          {phase === 'ready' ? <ReadyCard steering={steering} stars={cars.paceCar?.stars ?? null} /> : null}
          {showsThumbs ? <ThumbHints steering={steering} /> : null}
        </main>
        {phase === 'done' && words && result
          ? (
              <ResultPanel
                {...words}
                steps={result.steps}
                stars={result.stars}
                rows={result.is.rows}
                note={note}
                {...afterLap({ kind: race.kind, newDay: isOver ? today : null, news, hasCrew: crew !== null, again: start, go })}
              >
                {level && result.is.rows.length > 1 ? <GhostPicker track={track.id} rows={result.is.rows} rival={rival} /> : null}
              </ResultPanel>
            )
          : <DriveHud hud={hud} rows={standings.rows} times={times} held={held} />}
      </div>
      <PauseSheet open={phase === 'paused'} onCarryOn={carryOn} onRestart={start} onLeave={leave} leaveLabel={out.label} />
    </Screen>
  )
}

/** The car waits on the line for the first thumb, and that thumb is already steering. */
function ReadyCard({ steering, stars }: { steering: 'sides' | 'slide', stars: number | null }) {
  return (
    <div className="pointer-events-none absolute left-4.5 right-28 top-4.5 max-w-60 rounded-field bg-you px-4 py-2.5 text-tarmac">
      <p className="font-race text-[1.75rem] font-extrabold leading-none">{steering === 'slide' ? 'Put a thumb down to go' : 'Press a side to go'}</p>
      {stars ? <p className="mt-1.5 text-balance text-base font-bold leading-tight">{`Beat the grey car for ${starsWords(stars)}.`}</p> : null}
    </div>
  )
}
