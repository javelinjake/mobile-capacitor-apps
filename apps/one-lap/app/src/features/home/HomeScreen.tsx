import type { ReactNode } from 'react'
import type { Row } from '@/lib/race/standings'
import type { Today } from '@/lib/race/use-race'
import { gapWords, lapWords, nextStar, placeWords, starsFor, starTimeWords } from '@ld/one-lap-core'
import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router'
import { CarPicture } from '@/components/CarPicture'
import { SettingsIcon } from '@/components/icons'
import { LapRows } from '@/components/LapRows'
import { Logo } from '@/components/Logo'
import { Screen } from '@/components/Screen'
import { Stars } from '@/components/Stars'
import { TrackMap } from '@/components/TrackMap'
import { useChosenCrew } from '@/lib/race/crew-choice'
import { useLapsDriven } from '@/lib/race/lap-count'
import { problemWords } from '@/lib/race/refusal'
import { useSender } from '@/lib/race/rival'
import { myBest, shortTable, standingsOf } from '@/lib/race/standings'
import { useToday } from '@/lib/race/use-race'
import { useSettings } from '@/lib/settings'
import { count } from '@/lib/telemetry/counts'
import { longDate, starsWords, startWithCapital, timeLeft } from '@/lib/words'

const ICON_BUTTON = 'btn btn-ghost size-12 shrink-0 border-0 p-0'
const MAP = { width: 340, height: 296 }

/** Today's track, how you are doing on it, and one big button. */
export function HomeScreen() {
  const { today, now, isBehind, problem, isAsking, askAgain } = useToday()
  const hasTrack = Boolean(today?.track)
  useEffect(() => {
    if (hasTrack)
      count('day_opened')
  }, [hasTrack, today?.day])

  return (
    <Screen insetBottom={false}>
      <header className="flex min-h-16 shrink-0 items-center gap-1 pl-4.5 pr-2" style={{ paddingTop: 'var(--safe-top)' }}>
        <h1 className="min-w-0 flex-1 pt-1.5"><Logo className="text-[3.375rem] max-[350px]:text-5xl" /></h1>
        <Link to="/garage" aria-label="Garage" className={ICON_BUTTON}>
          <CarPicture colour={today?.me.colour ?? 'marigold'} className="h-9 rotate-90" />
        </Link>
        <Link to="/settings" aria-label="Settings" className={ICON_BUTTON}><SettingsIcon /></Link>
      </header>
      {today?.track
        ? <TodaysTrack today={today} name={today.track.name} now={now} />
        : (
            <NoTrack
              words={isBehind ? 'It’s gone midnight, and today’s track is on its way.' : today ? 'There’s no track today. That’s our fault, and not yours.' : problem ? problemWords(problem) : null}
              onRetry={isAsking ? undefined : askAgain}
            />
          )}
    </Screen>
  )
}

function NoTrack({ words, onRetry }: { words: string | null, onRetry: (() => void) | undefined }) {
  return (
    <main className="sand-stripes flex min-h-0 flex-1 flex-col items-center justify-center gap-5 px-8 text-center text-tarmac">
      <p role={words ? 'alert' : 'status'} className="text-xl font-bold leading-snug">{words ?? 'Coming'}</p>
      {words && onRetry ? <button type="button" className="btn btn-neutral btn-go max-w-xs" onClick={onRetry}>Try again</button> : null}
    </main>
  )
}

/** `2nd of 5, 0.442 behind`. */
function placeLine(rows: readonly Row[]): string | null {
  const mine = rows.findIndex(row => row.isMe)
  if (rows.length < 2 || mine === -1)
    return null
  const next = mine === 0 ? rows[1]! : rows[0]!
  return `${placeWords(mine + 1)} of ${rows.length}, ${gapWords(next.lap.steps - rows[mine]!.lap.steps)} ${mine === 0 ? 'ahead' : 'behind'}`
}

function TodaysTrack({ today, name, now }: { today: Today, name: string, now: number }) {
  const navigate = useNavigate()
  const { pace } = useSettings()
  const crew = useChosenCrew(today.crews)
  const sender = useSender(today.day)
  const laps = useLapsDriven(today.day)
  const { rows } = standingsOf(today, crew, pace, sender)
  const best = myBest(today, pace)
  const { points, feel, stars } = today.track!
  const next = nextStar(best?.steps ?? null, stars[pace])
  const leader = best ? null : rows[0]
  // Somebody to catch, if there is one, and if not a star to go for.
  const aim = placeLine(rows) ?? (leader ? `${leader.name} did ${lapWords(leader.lap.steps)}` : next ? `${startWithCapital(starsWords(next.stars))} at ${starTimeWords(next.steps)}` : '')

  return (
    <main className="flex min-h-0 flex-1 flex-col">
      <section className="sand-stripes flex min-h-0 flex-1 flex-col px-4.5 pb-3 pt-3 text-tarmac tiny:flex-row tiny:py-2">
        <div className="tiny:w-1/2">
          <h2 className="truncate font-race text-[2.375rem] font-extrabold leading-none tiny:whitespace-normal tiny:text-3xl tiny:leading-none">{name}</h2>
          <p className="font-semibold">
            <span className="tiny:hidden">{`${longDate(today.day)}, `}</span>
            {timeLeft(today.closesAt - now)}
          </p>
        </div>
        <TrackMap points={points} {...MAP} road={20} label={`Map of ${name}. ${feel}.`} className="mx-auto min-h-0 w-full flex-1 tiny:h-full tiny:w-1/2 tiny:flex-none" />
      </section>
      <section className="shrink-0 border-t-[6px] border-you bg-paper px-4.5 pt-4 text-tarmac short:pt-2.5" style={{ paddingBottom: 'calc(1.125rem + var(--safe-bottom))' }}>
        <div className="mb-2 flex min-h-16 items-end justify-between gap-3 short:mb-1 short:min-h-13">
          <p className="whitespace-nowrap font-race text-6xl font-extrabold leading-[0.9] short:text-5xl max-[350px]:text-[2.5rem]">{best ? lapWords(best.steps) : 'No lap yet'}</p>
          <div className="text-right leading-snug">
            <Stars held={best ? starsFor(best.steps, stars[pace]) : 0} size="size-5.5" className="align-top" />
            <span className="block font-semibold">{best ? (laps > 1 ? `Your best of ${laps} laps` : 'Your best') : feel}</span>
            <span className="block text-[1.0625rem] font-bold">{aim}</span>
          </div>
        </div>
        <Mates hasCrew={crew !== null} rows={rows} />
        <div className="mt-3 flex flex-col gap-3 short:mt-2 short:gap-2">
          <button type="button" className="btn btn-neutral btn-go" onClick={() => void navigate(`/drive/${today.day}`)}>Drive</button>
          <div className="flex gap-2.5">
            <Link to="/levels" className="btn btn-side">Levels</Link>
            <Link to="/week" className="btn btn-side">This week</Link>
            <Link to="/past" className="btn btn-side">Past tracks</Link>
          </div>
        </div>
      </section>
    </main>
  )
}

/** The top of the table, or the way to get one. The room for it is the same whatever is in it. */
function Mates({ hasCrew, rows }: { hasCrew: boolean, rows: readonly Row[] }): ReactNode {
  if (!hasCrew && rows.every(row => row.isMe)) {
    return (
      <div className="flex min-h-36 flex-col justify-center gap-2 rounded-box bg-you px-4 py-3 short:min-h-28 short:gap-1">
        <p className="text-lg font-bold leading-snug">It’s better with somebody to beat.</p>
        <Link to="/groups" className="btn btn-side w-full flex-none bg-transparent short:min-h-11">Race your mates</Link>
      </div>
    )
  }
  return (
    <Link to="/table" className="block min-h-36 rounded-field short:min-h-28">
      <span className="sr-only">Today’s table</span>
      {rows.length > 0 ? <LapRows rows={shortTable(rows)} isTight /> : <p className="px-3 py-4 text-lg font-semibold">Nobody’s been round yet. You could be first.</p>}
    </Link>
  )
}
