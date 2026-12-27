import type { regattaGame } from '@ld/little-fixing-core'
import type { KeyboardEvent } from 'react'
import type { ArtSize } from '../BigDayPicture'
import type { BigDayPageProps } from '../page-props'
import { regattaGame as game, offWords, regattaWords, slipWords } from '@ld/little-fixing-core'
import { useCallback, useMemo, useRef, useState } from 'react'
import { MatPage } from '@/components/MatPage'
import { haptics } from '@/lib/feedback'
import { sound } from '@/lib/sound'
import { createCoursePainter, planCourse } from '@/world/art/big-days/regatta/course'
import { BigDayPicture } from '../BigDayPicture'
import { useFollowedFocus } from '../use-followed-focus'
import { useKeptFocus } from '../use-kept-focus'
import { AskMags, OneOf } from './OneOf'
import { useRace } from './use-race'
import { AND_THEN, coursePicture, heatWords, LET_GO, LONGEST_OF_THE_HEATS, nameOf, NEXT_HEAT, PRIZES, raceIsOver, said, SAIL_WORDS, SHOUT, TITLE, TO_THE_FINISH } from './words'

const { asBookmark, heatFor, HEATS, howItWent, SAILS, standings } = game
/** Where the arrows can be: the sail, and then the two buttons at the foot. */
const [SAIL_ROW, ASK_ROW, GO_ROW] = [0, 1, 2]

/** Three heats: the flag, the sail, letting go, and then nothing to do but shout. */
export function Heats({ save, regatta, boat, been, style, isCalm, soFar, done, leave }: Pick<BigDayPageProps, 'save' | 'style' | 'isCalm' | 'soFar' | 'done' | 'leave'> & {
  regatta: regattaGame.Regatta
  boat: regattaGame.Boat
  /** How it was set for any heats that have been already. */
  been: readonly regattaGame.SailSet[]
}) {
  /** How you have set it for each heat, up to this one. */
  const [sails, setSails] = useState<readonly regattaGame.SailSet[]>([...been, 'half'])
  const [row, setRow] = useState(SAIL_ROW)
  const at = sails.length - 1
  const sail = sails[at]!
  const wind = regatta.winds[at]!
  const heat = useMemo(() => heatFor(save, regatta, at, boat, sail), [save, regatta, at, boat, sail])
  const race = useRace(heat, isCalm)
  const [asked, setAsked] = useState<string | null>(null)
  useKeptFocus()
  const follow = useFollowedFocus(`${row} ${sail}`)

  const { now, clock, shout, isOver, moment } = race
  const isOnTheLine = now === null
  const order = heat.boats.map(({ who }) => who)
  const table = standings(save, regatta, boat, sails)
  const isLast = at === HEATS - 1

  function set(to: regattaGame.SailSet) {
    if (!isOnTheLine || to === sail)
      return
    setSails(sails.with(at, to))
    haptics.tick('light')
    sound.play('regatta-sail')
  }

  function letGo() {
    soFar(howItWent(save, regatta, boat, sails), { bookmark: asBookmark(boat, sails), ...(isLast ? { isOver: true } : {}) })
    setAsked(null)
    setRow(SAIL_ROW)
    race.start()
  }

  function onward() {
    if (isLast)
      return done(howItWent(save, regatta, boat, sails))
    setSails([...sails, 'half'])
    race.again()
  }

  function ask() {
    setAsked(said(slipWords.sails[wind]))
    haptics.tick('light')
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    const along = { ArrowLeft: -1, ArrowRight: 1 }[event.key] ?? 0
    const down = { ArrowUp: SAIL_ROW, ArrowDown: ASK_ROW }[event.key]
    if (!isOnTheLine || (!along && down === undefined))
      return
    event.preventDefault()
    follow()
    if (down !== undefined)
      return setRow(down)
    if (row !== SAIL_ROW)
      return setRow(along > 0 ? GO_ROW : ASK_ROW)
    const next = SAILS[SAILS.indexOf(sail) + along]
    if (next)
      set(next)
  }

  const painter = useRef<{ size: ArtSize, paint: ReturnType<typeof createCoursePainter> } | null>(null)
  const paint = useCallback((brush: CanvasRenderingContext2D, size: ArtSize) => {
    if (painter.current?.size.width !== size.width || painter.current.size.height !== size.height)
      painter.current = { size, paint: createCoursePainter(planCourse(size.width, size.height), save, regatta) }
    painter.current!.paint(brush, { heat, wind, now: now ?? 0, clock, hull: boat.hull, sail, shout })
    // The save changes as you go, and nothing in the picture is drawn from what changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [regatta, heat, wind, now, clock, boat.hull, sail, shout])

  const line = isOnTheLine ? slipWords.flags[wind] : moment?.kind === 'off' ? offWords[at]! : regattaWords[moment!.kind][moment!.who as keyof typeof regattaWords.leads]
  const saying = isOver ? heatWords(order.indexOf('you'), table, isLast) : asked ?? said(line)
  const label = isOver ? raceIsOver(order) : coursePicture(regatta, at, wind, sail)
  // Once the last one is off there is nothing left to set, so going now only misses the end of it, and nobody has to finish it for you.
  const close = isLast && !isOnTheLine ? onward : leave

  return (
    <MatPage
      title={`${TITLE}, heat ${at + 1}`}
      picture={<BigDayPicture label={label} paint={paint} onLeave={close} />}
      saying={saying}
      longest={LONGEST_OF_THE_HEATS}
      style={style}
      isCalm={isCalm}
      onClose={close}
      onKeyDown={onKeyDown}
      foot={isOnTheLine
        ? (
            <>
              <AskMags isPicked={row === ASK_ROW} ask={ask} />
              <button type="button" className={`btn ${row === ASK_ROW ? 'btn-outline' : 'btn-primary'} flex-1 px-1`} data-picked={row === GO_ROW || undefined} onClick={letGo}>{LET_GO}</button>
            </>
          )
        : isOver
          ? <button type="button" className="btn btn-primary flex-1" onClick={onward}>{isLast ? PRIZES : NEXT_HEAT}</button>
          : (
              <>
                <button type="button" className="btn btn-outline flex-1 px-1" onClick={race.skip}>{TO_THE_FINISH}</button>
                {isCalm
                  ? <button type="button" className="btn btn-primary flex-1 px-1" onClick={race.onward}>{AND_THEN}</button>
                  : <button type="button" className="btn btn-primary flex-1 px-1" data-haptics="none" onClick={race.cheer}>{SHOUT}</button>}
              </>
            )}
    >
      <div className="grid [&>*]:[grid-area:1/1]">
        <div data-arrows className={isOnTheLine ? '' : 'invisible'} inert={!isOnTheLine || undefined}>
          <OneOf name="How to set the sail" ids={SAILS} chosen={sail} words={SAIL_WORDS} isHere={row === SAIL_ROW} onChoose={set} />
        </div>
        <Standings table={table} isShown={isOver} />
      </div>
    </MatPage>
  )
}

/** All six with their points, in two columns. It keeps its place until there is something to put in it. */
function Standings({ table, isShown }: { table: readonly regattaGame.Standing[], isShown: boolean }) {
  return (
    <ol aria-label="Points so far" className={`lf-standings ${isShown ? '' : 'invisible'}`} aria-hidden={!isShown || undefined}>
      {table.map(({ who, points }, index) => (
        <li key={who} className={who === 'you' ? 'lf-chosen' : ''}>
          <span>{`${index + 1} ${nameOf(who)}`}</span>
          <span>{points}</span>
        </li>
      ))}
    </ol>
  )
}
