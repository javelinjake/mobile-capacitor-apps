import type { Driver, Level, LevelsResponse, Pace, SentLevel, StarsOn } from '@ld/one-lap-core'
import type { CupOnShow } from '@/lib/race/level-list'
import { isLevelOpen, lapWords, LEVELS, LEVELS_IN_A_CUP, levelsOf, MOST_STARS, STARS_FOR_NEXT_CUP } from '@ld/one-lap-core'
import { useLayoutEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { CarPicture } from '@/components/CarPicture'
import { LockIcon } from '@/components/icons'
import { Screen, ScreenActions, ScreenBody, TitleBar } from '@/components/Screen'
import { StarIcon, Stars } from '@/components/Stars'
import { TrackMap } from '@/components/TrackMap'
import { cupsOnShow, levelToDrive } from '@/lib/race/level-list'
import { problemWords } from '@/lib/race/refusal'
import { useLevels } from '@/lib/race/use-levels'
import { useTrackAhead } from '@/lib/race/use-race'
import { useSettings } from '@/lib/settings'
import { listNames } from '@/lib/words'

/** Tracks that never close, in cups of ten, with what you have won on each and which mates have been round. */
export function LevelsScreen({ onBack }: { onBack: () => void }) {
  const navigate = useNavigate()
  const { list, starsOn, problem, askAgain } = useLevels()
  const next = levelToDrive(starsOn)
  const nextName = list?.levels.find(level => level.id === next.id)?.name
  useTrackAhead(list ? next.id : undefined)
  const cups = cupsOnShow(starsOn)
  const total = cups.reduce((sum, { stars }) => sum + stars, 0)

  return (
    <Screen onBack={onBack}>
      <TitleBar
        title="Levels"
        onBack={onBack}
        end={list
          ? (
              <p className="flex items-center gap-1.5 text-lg font-bold" aria-label={`${total} stars in all`} role="img">
                <StarIcon className="size-6 text-you" />
                {total}
              </p>
            )
          : null}
      />
      <ScreenBody>
        {list
          ? (
              <>
                <p className="text-[1.0625rem] leading-snug">One star opens the next track.</p>
                {cups.map(cup => <CupSection key={cup.cup.id} {...cup} list={list} starsOn={starsOn} next={next} />)}
              </>
            )
          : problem
            ? (
                <div className="flex flex-col gap-3 py-6">
                  <p role="alert" className="text-lg font-semibold">{problemWords(problem)}</p>
                  <button type="button" className="btn btn-side" onClick={askAgain}>Try again</button>
                </div>
              )
            : <p role="status" className="py-6 text-lg">Getting the maps out</p>}
      </ScreenBody>
      {nextName
        ? (
            <ScreenActions>
              <button type="button" className="btn btn-primary btn-go" onClick={() => void navigate(`/drive/${next.id}`)}><span className="truncate">{`Drive ${nextName}`}</span></button>
            </ScreenActions>
          )
        : null}
    </Screen>
  )
}

function CupSection({ cup, stars, waitsFor, list, starsOn, next }: CupOnShow & { list: LevelsResponse, starsOn: StarsOn, next: Level }) {
  const levels = new Map(list.levels.map(level => [level.id, level]))
  return (
    <section aria-labelledby={`cup-${cup.id}`} className="mt-6">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id={`cup-${cup.id}`} className="truncate font-race text-3xl font-extrabold leading-tight">{cup.name}</h2>
        {waitsFor ? <LockIcon className="size-6 self-center" /> : <p className="shrink-0 font-semibold">{`${stars} of ${LEVELS_IN_A_CUP * MOST_STARS} stars`}</p>}
      </div>
      <p className="text-[1.0625rem] leading-snug">
        {waitsFor ? `Opens with ${STARS_FOR_NEXT_CUP} stars from the ${waitsFor.cup.name}. You have ${waitsFor.stars}.` : `${cup.feel}.`}
      </p>
      {waitsFor
        ? null
        : (
            <ul className="mt-3 grid grid-cols-3 gap-x-3 gap-y-4 sm:grid-cols-4">
              {levelsOf(cup).map((level) => {
                const sent = levels.get(level.id)
                return sent ? <li key={level.id}><Tile level={sent} number={level.number} held={starsOn(level.id)} isOpen={isLevelOpen(level, starsOn)} isNext={level.id === next.id} drivers={list.drivers} /></li> : null
              })}
            </ul>
          )}
    </section>
  )
}

const timeOf = (mine: SentLevel['mine'], pace: Pace) => mine[pace] ?? mine.normal ?? mine.slower

function Tile({ level: { id, name, map, mine, mates }, number, held, isOpen, isNext, drivers }: { level: SentLevel, number: number, held: number | null, isOpen: boolean, isNext: boolean, drivers: readonly Driver[] }) {
  const { pace } = useSettings()
  const steps = timeOf(mine, pace)
  const tile = useRef<HTMLSpanElement>(null)
  // Somebody four cups in does not want to scroll past the first three every time. Only as the screen opens: a star that
  // turns up later must not move it under a thumb.
  const [opensHere] = useState(isNext && id !== LEVELS[0]!.id)
  useLayoutEffect(() => {
    if (opensHere)
      tile.current?.scrollIntoView({ block: 'center' })
  }, [opensHere])

  const inside = (
    <>
      <span ref={tile} className={`relative block h-26 rounded-box p-1.5 ${isOpen ? 'sand-stripes' : 'bg-tile'}`}>
        <TrackMap points={map} width={100} height={92} road={10} isQuiet={!isOpen} label="" className={`size-full ${isOpen ? '' : 'opacity-60'}`} />
        {isOpen ? null : <LockIcon className="absolute inset-0 m-auto size-9" />}
      </span>
      <span className="mt-1.5 block text-base font-bold leading-tight">{`${number}. ${name}`}</span>
      {isOpen
        ? (
            <>
              <Stars held={held ?? 0} size="size-5" className="mt-1 text-you" />
              <span className="block text-base leading-tight">{steps === null ? 'Not driven' : lapWords(steps)}</span>
            </>
          )
        : <span className="block text-base leading-tight">Locked</span>}
      <MatesHere mates={drivers.filter(driver => mates.includes(driver.id))} />
    </>
  )
  return isOpen
    ? <Link to={`/drive/${id}`} className={`block rounded-box ${isNext ? 'outline-3 outline-offset-4 outline-you' : ''}`}>{inside}</Link>
    : <div>{inside}</div>
}

/** The cars of whoever else has been round: as many as there is room for. */
const MOST_CARS = 4

function MatesHere({ mates }: { mates: readonly Driver[] }) {
  if (mates.length === 0)
    return null
  return (
    <span className="mt-1 flex h-6 items-center gap-1">
      <span className="sr-only">{`${listNames(mates.map(mate => mate.name ?? 'Somebody'))} ${mates.length === 1 ? 'has' : 'have'} driven it`}</span>
      {mates.slice(0, MOST_CARS).map(mate => <CarPicture key={mate.id} colour={mate.colour} className="h-6" />)}
      {mates.length > MOST_CARS ? <span aria-hidden="true" className="text-[0.9375rem] font-semibold">{`+${mates.length - MOST_CARS}`}</span> : null}
    </span>
  )
}
