import type { PastResponse, PastTrack } from '@ld/one-lap-core'
import { daysOf, lapWords, starsFor } from '@ld/one-lap-core'
import { useState } from 'react'
import { Link } from 'react-router'
import { Screen, ScreenActions, ScreenBody, TitleBar } from '@/components/Screen'
import { Stars } from '@/components/Stars'
import { TrackMap } from '@/components/TrackMap'
import { problemWords } from '@/lib/race/refusal'
import { usePast } from '@/lib/race/use-crews'
import { dateWords, longDate } from '@/lib/words'

/** Every track of the season so far. Yours to look at, and to drive with a season. */
export function PastScreen({ onBack }: { onBack: () => void }) {
  const [chosen, setChosen] = useState<string>()
  const { data, error, refetch } = usePast(chosen)
  return (
    <Screen onBack={onBack}>
      <TitleBar title={data ? `${data.season.name} season` : 'Past tracks'} onBack={onBack} />
      <ScreenBody>
        {data
          ? <Tracks past={data} onSeason={setChosen} />
          : error
            ? (
                <div className="flex flex-col gap-3 py-6">
                  <p role="alert" className="text-lg font-semibold">{problemWords(error)}</p>
                  <button type="button" className="btn btn-side" onClick={() => void refetch()}>Try again</button>
                </div>
              )
            : <p role="status" className="py-6 text-lg">Getting the maps out</p>}
      </ScreenBody>
      {data && !data.isOwned ? <ScreenActions><Link to="/season" className="btn btn-primary btn-go">See the season</Link></ScreenActions> : null}
    </Screen>
  )
}

function Tracks({ past: { season, seasons, tracks, isOwned }, onSeason }: { past: PastResponse, onSeason: (id: string) => void }) {
  const days = daysOf(season).length
  const driven = tracks.filter(track => track.steps !== null).length
  return (
    <>
      {seasons.length > 1
        ? (
            <div className="mb-3 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Season">
              {seasons.map(one => (
                <button key={one.id} type="button" aria-pressed={one.id === season.id} className="btn min-h-11 shrink-0 border-0 bg-tile text-paper aria-pressed:bg-you aria-pressed:text-tarmac" onClick={() => onSeason(one.id)}>
                  {`${one.name} ${one.from.slice(0, 4)}`}
                </button>
              ))}
            </div>
          )
        : null}
      <p className="text-[1.0625rem] leading-snug">
        {`${days} tracks, ${dateWords(season.from)} to ${dateWords(season.to)}. ${tracks.length === 0 ? 'The first one’s open today.' : `You’ve driven ${driven} of the first ${tracks.length}.`}`}
      </p>
      <ul className="mt-4 grid grid-cols-3 gap-x-3 gap-y-4 sm:grid-cols-4">
        {tracks.map(track => <li key={track.day}><Tile track={track} isOwned={isOwned} /></li>)}
      </ul>
    </>
  )
}

function Tile({ track: { day, name, map, steps, stars }, isOwned }: { track: PastTrack, isOwned: boolean }) {
  const isDriven = steps !== null
  return (
    <Link to={isOwned ? `/drive/${day}` : '/season'} className="block rounded-box" title={longDate(day)}>
      <span className={`block h-26 rounded-box p-1.5 ${isDriven ? 'sand-stripes' : 'bg-line'}`}>
        <TrackMap points={map} width={100} height={92} road={10} isQuiet={!isDriven} label="" className="size-full" />
      </span>
      <span className="mt-1.5 block text-base font-bold leading-tight">{name}</span>
      {isDriven ? <Stars held={starsFor(steps, stars)} size="size-5" className="mt-1 text-you" /> : null}
      <span className="block text-base leading-tight">{isDriven ? lapWords(steps) : 'Not driven'}</span>
    </Link>
  )
}
