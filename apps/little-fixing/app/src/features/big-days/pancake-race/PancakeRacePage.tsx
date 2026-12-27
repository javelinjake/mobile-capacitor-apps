import type { pancakeGame } from '@ld/little-fixing-core'
import type { KeyboardEvent } from 'react'
import type { ArtSize } from '../BigDayPicture'
import type { BigDayPageProps } from '../page-props'
import type { Race } from './race-clock'
import { pancakeGame as game, halfDone, LANDS_ON, obstacleWords, raceWords, yearOf } from '@ld/little-fixing-core'
import { useCallback, useRef, useState } from 'react'
import { MatPage } from '@/components/MatPage'
import { RoomFor } from '@/components/RoomFor'
import { haptics } from '@/lib/feedback'
import { usePrefs } from '@/lib/prefs'
import { sound } from '@/lib/sound'
import { BigDayPicture } from '../BigDayPicture'
import { useFrames } from '../use-frames'
import { useKeptFocus } from '../use-kept-focus'
import { usePressDown } from '../use-press-down'
import { useSprings } from '../use-springs'
import { createCoursePainter } from './course'
import { carriedOn, chosen, hurried, isAtTheChalk, isHome, later, reached, slowed, tossed } from './race-clock'
import { cameOf, homeWords, HOW, LONGEST, LONGEST_SMALL, meanwhile, pictureWords, soFarWords, START, sunitaSays, TITLE, WALKS } from './words'

type Height = pancakeGame.Height

/** Tiles from one of them to the next, at the line and once they have got going, and how many tiles that takes. */
const GAP = { bunched: 0.8, spread: 1.9, after: 8 }
/** How near the next chalk mark you hear what is at it, when you are running. */
const HEARD_AT = 4.8
/** How long the last flip takes, all together. */
const TOGETHER = 2.1

/**
 * The Pancake Race. Run it, and it is a matter of catching: one button, and five pancakes. Walk it, and it is a matter of
 * thinking: low keeps it out of trouble, and high gives you time. Either gets you second. Nobody gets first.
 */
export function PancakeRacePage({ save, brought, style, isCalm, soFar, done, leave }: BigDayPageProps) {
  const { hasSteadyHands } = usePrefs()
  /** Walking is the way with nothing to catch in time, so it is the one that is lit. Running is still there to choose. */
  const isForWalking = isCalm || hasSteadyHands
  const [course] = useState(() => game.courseFor(save))
  const grip = game.gripOf(brought)
  /** Whose head yours will be on, and what is said about it. */
  const [onWhom, itsOn] = LANDS_ON[game.landsOn(save, LANDS_ON.length)]!
  const year = yearOf(save.day)
  const [race, setRace] = useState<Race>(() => carriedOn(game.fromBookmark(halfDone(save, 'pancake-race')?.bookmark), course))
  const now = useRef(race)
  const [saying, setSaying] = useState(() => race.pace ? cameOf(course[race.flips.length - 1]!, race.flips.at(-1)!) : START)
  const [small, setSmall] = useState(race.pace ? '' : isCalm ? HOW.calm : hasSteadyHands ? HOW.steady : HOW.run)
  const [picked, setPicked] = useState<Height>('low')
  /** The one at the end that does not count, from going up to coming down. */
  const [together, setTogether] = useState<number | null>(null)
  const clock = useRef(0)

  const { pace, flips, flight } = race
  const mark = course[flips.length]
  const home = isHome(race)
  const went = game.howItWent(grip, pace ?? 'run', flips)
  const isOver = together !== null && together >= 1
  const isChoosing = pace === 'walk' && !flight && !race.choice && !race.isStopped && !home

  useKeptFocus()
  const [spread, field] = [gapAt(race.gone), game.fieldOf(save, game.placeOf(went))]
  const ahead = useSprings(Object.fromEntries(field.flatMap((who, place) => who ? [[who, (field.indexOf(null) - place) * spread]] : [])), isCalm).at

  /** Shows it, and says whatever has just happened. */
  function show(next: Race) {
    const before = now.current
    now.current = next
    setRace(next)
    if (next.flips.length > before.flips.length)
      cameDown(next)
    else if (next.flight && !before.flight)
      sound.play('pancake-flip')
    const ahead = course[next.flips.length]
    if (next.pace === 'run' && ahead && before.gone < ahead.at - HEARD_AT && next.gone >= ahead.at - HEARD_AT)
      setSaying(obstacleWords[ahead.obstacle].ahead)
    if (isHome(next) && !isHome(before)) {
      setSaying(homeWords(game.howItWent(grip, next.pace!, next.flips)))
      setSmall(next.pace === 'walk' ? raceWords.allWalk : '')
      sound.play('pancake-home')
    }
  }

  function cameDown(next: Race) {
    const here = course[next.flips.length - 1]!
    const flip = next.flips.at(-1)!
    setSaying(cameOf(here, flip))
    setSmall(meanwhile(here, year))
    sound.play(flip === 'dropped' ? 'pancake-splat' : 'pancake-land')
    const leftNow = game.wentOff(grip, next.pace!, next.flips)
    soFar({ went: leftNow, place: game.placeOf(leftNow) }, next.flips.length === course.length ? { isOver: true } : { bookmark: game.asBookmark(next.pace!, next.flips) })
  }

  useFrames(!isCalm && !isOver, (seconds) => {
    clock.current += seconds
    if (together !== null)
      return together + seconds / TOGETHER >= 1 ? allDown() : setTogether(together + seconds / TOGETHER)
    if (pace)
      show(later(now.current, course, grip, seconds))
    else
      setRace({ ...now.current })
  })

  function run() {
    show({ ...now.current, pace: 'run' })
    setSmall('')
  }

  function walk() {
    const next = slowed(now.current)
    show(isCalm ? hurried(next, course, grip) : next)
    // What there is at the first chalk mark comes before anything else, because the next thing you are asked is how high.
    if (mark)
      setSaying(obstacleWords[mark.obstacle].ahead)
    setSmall(pace ? '' : WALKS)
  }

  /** The one button there is, for somebody running: up at the chalk, and then under it. */
  function press() {
    if (pace !== 'run' || !mark || race.isStopped)
      return
    if (flight) {
      const next = reached(now.current, grip)
      if (next === now.current && !flight.comesDown)
        setSaying(sunitaSays('tooSoon'))
      return show(next)
    }
    if (isAtTheChalk(now.current, course))
      return show(tossed(now.current, course))
    setSaying(sunitaSays('chalk'))
  }

  function choose(height: Height) {
    setPicked(height)
    const next = chosen(now.current, height)
    show(isCalm ? hurried(next, course, grip) : next)
  }

  function onYouGo() {
    const next = { ...now.current, isStopped: false }
    setPicked('low')
    setSmall('')
    const ahead = course[next.flips.length]
    if (ahead)
      setSaying(obstacleWords[ahead.obstacle].ahead)
    show(isCalm ? hurried(next, course, grip) : next)
  }

  function allTogether() {
    if (isCalm)
      return allDown()
    setTogether(0)
    setSaying(raceWords.together)
    setSmall('')
    sound.play('pancake-flip')
  }

  function allDown() {
    setTogether(1)
    setSaying(itsOn)
    setSmall('')
    sound.play('pancake-all-down')
  }

  const finish = () => done({ went, place: game.placeOf(went) })
  const close = home ? finish : leave

  // A catch is in the coming down, and not in the lifting.
  const onPress = usePressDown(press)

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (!isChoosing || !event.key.startsWith('Arrow'))
      return
    event.preventDefault()
    const height = event.key === 'ArrowUp' || event.key === 'ArrowRight' ? 'high' : 'low'
    setPicked(height)
    haptics.tick('light')
    event.currentTarget.querySelector<HTMLElement>(`#lf-way-${height}`)?.focus()
  }

  const painter = useRef<ReturnType<typeof createCoursePainter> | null>(null)
  const paint = useCallback((brush: CanvasRenderingContext2D, size: ArtSize) => {
    painter.current ??= createCoursePainter(save, course, grip, onWhom)
    painter.current(brush, size, {
      gone: race.gone,
      isMoving: race.pace !== null && !race.isStopped && !isHome(race) && !(race.pace === 'walk' && course[race.flips.length]?.at === race.gone),
      ahead,
      flips: race.flips,
      flight: race.flight && race.flight.seconds / race.flight.of,
      height: race.flight?.height ?? 'low',
      together,
    }, { now: clock.current, isCalm })
    // The save changes as you go, and nothing in the picture is drawn from what changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [race, ahead, together, isCalm])

  return (
    <MatPage
      title={TITLE}
      picture={<BigDayPicture label={pictureWords(race, course, went)} paint={paint} onLeave={close} onPoint={press} />}
      saying={saying}
      longest={LONGEST}
      style={style}
      isCalm={isCalm}
      onClose={close}
      onKeyDown={onKeyDown}
      foot={foot()}
    >
      <RoomFor className="lf-asked" longest={LONGEST_SMALL}><p>{small}</p></RoomFor>
      <div data-arrows className="grid">
        <p className="self-center text-center">{pace ? soFarWords(flips) : 'Five flips, and no hurry.'}</p>
      </div>
    </MatPage>
  )

  function foot() {
    if (isOver)
      return <button type="button" className="btn btn-primary flex-1" onClick={finish}>Have a pancake</button>
    if (together !== null)
      return <button type="button" className="btn btn-primary flex-1" onClick={allDown}>Catch it</button>
    if (home)
      return <button type="button" className="btn btn-primary flex-1" onClick={allTogether}>All together, then</button>
    if (!pace) {
      return (
        <>
          <button type="button" className={`btn flex-1 px-1 ${isForWalking ? 'btn-primary' : 'btn-outline'}`} onClick={walk}>Walk it</button>
          {!isCalm && <button type="button" className={`btn flex-1 px-1 ${isForWalking ? 'btn-outline' : 'btn-primary'}`} onClick={run}>Run it</button>}
        </>
      )
    }
    if (race.isStopped)
      return <button type="button" className="btn btn-primary flex-1" onClick={onYouGo}>On you go</button>
    if (pace === 'walk') {
      if (!isChoosing || !mark)
        return <button type="button" className="btn btn-primary flex-1" onClick={() => show(hurried(now.current, course, grip))}>{mark ? 'Look out' : 'On you go'}</button>
      return (['low', 'high'] as const).map(height => (
        <button key={height} type="button" id={`lf-way-${height}`} className={`btn flex-1 px-1 ${picked === height ? 'btn-primary' : 'btn-outline'}`} onClick={() => choose(height)}>
          {height === 'low' ? 'Flip it low' : 'Flip it high'}
        </button>
      ))
    }
    // They are all done, and there is only the way home.
    if (!mark)
      return <button type="button" className="btn btn-primary flex-1" onClick={() => show(hurried(now.current, course, grip))}>On you go</button>
    return (
      <>
        <button type="button" className="btn btn-outline flex-1 px-1" onClick={walk}>Walk the rest</button>
        <button
          type="button"
          className="btn btn-primary flex-1 touch-manipulation px-1"
          {...onPress}
        >
          {flight ? 'Catch it' : 'Flip it'}
        </button>
      </>
    )
  }
}

/** Closer together at both ends of it. */
function gapAt(gone: number): number {
  const along = Math.max(0, Math.min(1, gone / GAP.after, (game.FINISH - gone) / GAP.after))
  return GAP.bunched + (GAP.spread - GAP.bunched) * along
}
