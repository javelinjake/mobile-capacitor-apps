import type { eggGame } from '@ld/little-fixing-core'
import type { ArtSize } from '../BigDayPicture'
import type { BigDayPageProps } from '../page-props'
import type { Looking } from './street'
import { eggGame as game, yearOf } from '@ld/little-fixing-core'
import { useCallback, useEffect, useRef, useState } from 'react'
import { MatPage } from '@/components/MatPage'
import { RoomFor } from '@/components/RoomFor'
import { haptics } from '@/lib/feedback'
import { sound } from '@/lib/sound'
import { SPOTS, standsAt } from '@/world/art/big-days/egg-hunt/where'
import { portraitUrl } from '@/world/art/people'
import { BigDayPicture } from '../BigDayPicture'
import { useFrames } from '../use-frames'
import { useKeptFocus } from '../use-kept-focus'
import { stepsOf } from './steps'
import { createStreetPainter, homeOf, middleOf } from './street'
import { LONGEST, LONGEST_SMALL, lookingPicture, lookingWords, overWords, stepWords, TITLE } from './words'

type Step = ReturnType<typeof stepsOf>[number]

/** In at your own garden gate. */
const GATE = { x: 216, feet: 200 }
/** Art pixels a second for somebody who can smell an egg, and the longest that anybody is made to wait for them. */
const HURRY = { speed: 210, most: 1.5, least: 0.45 }
/** How long one that has been found stays up in the air. */
const WINS_FOR = 0.9

const roomOf = (step: Step): 'street' | 'garden' => step.type === 'sets' || step.type === 'back' ? 'street' : game.placeOf(step.egg.place).room

/** The second half: they look, and you watch them walk past it. One button, and as long as you like between presses. */
export function Watching({ save, style, isCalm, done, hunt }: BigDayPageProps & { hunt: eggGame.Hunt }) {
  const [steps] = useState(() => stepsOf(hunt, game.seekersFor(save)))
  const year = yearOf(save.day)
  const [at, setAt] = useState(0)
  /** Seconds since they set off for where they are going next. */
  const [since, setSince] = useState(0)
  const clock = useRef(0)

  const isOver = at >= steps.length
  const step = steps[Math.min(at, steps.length - 1)]!
  const before = steps[at - 1]
  const [home] = useState(() => Object.fromEntries(hunt.turns.map(({ who }) => [who, homeOf(save, who)])))
  const standsFor = (one: Step) => one.type === 'sets' || one.type === 'back' ? home[one.who]! : standsAt(one.egg.place)
  const [from, to] = [before && roomOf(before) === roomOf(step) && before.who === step.who ? standsFor(before) : roomOf(step) === 'street' ? home[step.who]! : GATE, standsFor(step)]
  const far = Math.hypot(to.x - from.x, to.feet - from.feet)
  const takes = isCalm || step.type === 'sets' ? 0 : Math.max(HURRY.least, Math.min(HURRY.most, far / HURRY.speed))
  const isThere = since >= takes || isOver
  const isWon = step.type === 'stop' && step.isFound && isThere && !isOver

  useKeptFocus()
  useFrames(!isCalm && !isOver && since < takes + WINS_FOR, (seconds) => {
    clock.current += seconds
    setSince(since + seconds)
  })

  // What is heard goes with getting there, whether that was by walking or by pressing the button again.
  const arrived = isOver ? 'over' : isThere ? `${at}` : ''
  useEffect(() => {
    if (arrived === '')
      return
    sound.play(arrived === 'over' ? 'egg-over' : step.type === 'sets' ? 'egg-off' : step.type === 'stop' && step.isFound ? 'egg-found' : step.type === 'back' ? 'egg-back' : 'egg-past')
    haptics.tick(isWon ? 'medium' : 'light')
    // Once for each place that they come to, and `arrived` is what says that they have.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arrived])

  const finish = () => done(game.howItWent(hunt))
  function goOn() {
    if (!isThere)
      return setSince(takes)
    setAt(at + 1)
    setSince(0)
  }

  const along = takes === 0 ? 1 : Math.min(1, since / takes)
  const walked = { x: from.x + (to.x - from.x) * along, feet: from.feet + (to.feet - from.feet) * along }
  const egg = step.type === 'stop' || step.type === 'old' ? step.egg : null
  const away = egg ? SPOTS[egg.place]!.x < walked.x ? 'left' : 'right' : 'down'
  const onTheWay = Math.abs(to.x - from.x) < 4 ? to.feet > from.feet ? 'down' : 'up' : to.x > from.x ? 'right' : 'left'
  const looking: Looking = {
    who: step.who,
    ...walked,
    // Looking at it, if they have found it, and very carefully at something else if they have not.
    facing: isThere ? isWon || !egg || step.type === 'old' ? away : away === 'left' ? 'right' : 'left' : onTheWay,
    isWalking: !isThere,
    thinks: isThere && egg && !isOver ? step.type === 'old' || isWon ? '!' : '?' : null,
  }
  const won = isWon && !isCalm ? { egg: step.egg, along: (since - takes) / WINS_FOR } : null
  // While they are still on the way to it, it is still there.
  const out = step.type === 'stop' && step.isFound && !isThere ? [...step.out, step.egg] : step.out

  const painter = useRef<ReturnType<typeof createStreetPainter> | null>(null)
  const paint = useCallback((brush: CanvasRenderingContext2D, size: ArtSize) => {
    painter.current ??= createStreetPainter(save)
    const [left] = hunt.left
    const middle = isOver && left ? middleOf(left.place) : egg && isThere ? { x: (middleOf(egg.place).x + looking.x) / 2, y: (middleOf(egg.place).y + looking.feet - 6) / 2 } : { x: looking.x, y: looking.feet - 12 }
    painter.current(brush, size, {
      room: isOver && left ? game.placeOf(left.place).room : roomOf(step),
      at: middle,
      eggs: hunt.old && step.type !== 'old' && !(isOver || steps[at - 1]?.type === 'old') ? [...out, hunt.old] : out,
      here: null,
      inHand: null,
      free: [],
      looking: isOver ? null : looking,
      won,
    }, { now: clock.current, isCalm })
    // Everything that is drawn comes from which step it is and how long ago that was.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at, since, isCalm])

  const { says, small } = isOver ? { says: overWords(hunt), small: '' } : isThere ? stepWords(step, year) : { says: lookingWords(step.who), small: '' }
  const counts = isOver ? hunt.turns.map(({ finds }) => finds.length) : isThere ? step.counts : before?.counts ?? step.counts

  return (
    <MatPage
      title={TITLE}
      picture={<BigDayPicture label={lookingPicture(step)} paint={paint} onLeave={finish} />}
      saying={says}
      longest={LONGEST}
      style={style}
      isCalm={isCalm}
      onClose={finish}
      foot={foot()}
    >
      <RoomFor className="lf-asked" longest={LONGEST_SMALL}><p>{small}</p></RoomFor>
      <ul className="lf-baskets">
        {hunt.turns.map(({ who }, turn) => (
          <li key={who} data-picked={(!isOver && turn === step.turn) || undefined}>
            <img src={portraitUrl(who)} alt={who} width={28} height={36} />
            <span>{counts[turn]}</span>
          </li>
        ))}
      </ul>
    </MatPage>
  )

  function foot() {
    if (isOver)
      return <button type="button" className="btn btn-primary flex-1" onClick={finish}>Say nothing</button>
    return (
      <>
        <button type="button" className="btn btn-outline flex-1 px-1" onClick={() => setAt(steps.length)}>See how it ends</button>
        <button type="button" className="btn btn-primary flex-1 px-1" onClick={goOn}>Go on</button>
      </>
    )
  }
}
