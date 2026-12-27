import type { HowItWent, Line, marrowGame, Save } from '@ld/little-fixing-core'
import type { CSSProperties, KeyboardEvent } from 'react'
import type { ArtPoint, ArtSize } from '../BigDayPicture'
import type { Notebook } from './MarrowShowPage'
import type { Prize } from './prizes'
import { marrowGame as game, joyceSays, placedWords, rosetteWords } from '@ld/little-fixing-core'
import { Fragment, useCallback, useRef, useState } from 'react'
import { MatPage } from '@/components/MatPage'
import { haptics } from '@/lib/feedback'
import { sound } from '@/lib/sound'
import { ACROSS, createStandPainter, marrowAt, planStand } from '@/world/art/big-days/marrow-show/stand'
import { BigDayPicture } from '../BigDayPicture'
import { stepThrough } from '../step-through'
import { useFrames } from '../use-frames'
import { useKeptFocus } from '../use-kept-focus'
import { prizesFor } from './prizes'
import { AND_THEN, BACK, LONGEST, markedWords, PLACES, said, SAY_NOTHING, SAY_SO, SIX_MARROWS, standPicture, THATS_THE_ORDER, THE_END, TITLE, totalOf } from './words'

const { howItWent, ROSETTES } = game
/** Seconds for something to come off a marrow and be somewhere else, and for everybody to have finished laughing. */
const [GOES, LAUGHS] = [0.85, 1.7]
/** The two buttons at the foot, whatever they say. */
const [LEFT, RIGHT] = ['left', 'right'] as const

/** Three rosettes for six marrows, then whether to say anything, and then whatever comes of it. */
export function Rosettes({ save, show, notebook, style, isCalm, soFar, done, leave, back }: {
  save: Save
  show: marrowGame.Show
  notebook: Notebook
  style: CSSProperties
  isCalm: boolean
  soFar: (how: HowItWent) => void
  done: (how: HowItWent, also?: readonly Line[]) => void
  leave: () => void
  back: () => void
}) {
  const { marked } = notebook
  const [rosettes, setRosettes] = useState<readonly number[]>([])
  const [stage, setStage] = useState<'giving' | 'whether' | 'prizes'>('giving')
  const [prizes, setPrizes] = useState<readonly Prize[]>([])
  const [step, setStep] = useState(0)
  const [how, setHow] = useState<HowItWent>(game.LEFT)
  const [picked, setPicked] = useState<string | null>(null)
  const [saying, setSaying] = useState(() => said(joyceSays.order))
  /** Since this page, and since this step of the prizes. */
  const [clock, setClock] = useState(0)
  const [since, setSince] = useState(0)
  useKeptFocus()
  useFrames(!isCalm, (seconds) => {
    setClock(clock + seconds)
    if (stage === 'prizes')
      setSince(since + seconds)
  })

  const isGiving = stage === 'giving'
  const isFull = rosettes.length === ROSETTES
  const prize = stage === 'prizes' ? prizes[step]! : null
  const isLast = step === prizes.length - 1

  const saysNothing = { rosettes, marked, isSaid: false }

  function give(at: number) {
    const has = rosettes.includes(at)
    haptics.tick('light')
    if (!has && isFull)
      return setSaying(said(rosetteWords.full))
    setRosettes(has ? rosettes.filter(one => one !== at) : [...rosettes, at])
    setSaying(said(has ? rosetteWords.off : placedWords[rosettes.length]!(show[at]!.who)))
    sound.play('marrow-rosette')
  }

  function hear({ going, cut }: Prize) {
    const { helped } = going === null ? { helped: null } : show[going]!
    sound.play(helped ? `marrow-${helped.how}` : cut === null ? 'marrow-clap' : 'marrow-cut')
    haptics.tick(helped ? 'medium' : 'light')
  }

  /** Going now is saying nothing. If one of them came off with a piece, you were there for that. */
  function slipAway() {
    const popped = prizesFor(show, saysNothing).filter(({ going }) => going !== null && rosettes.includes(going))
    done(howItWent(show, saysNothing), popped.map(({ line }) => line))
  }

  /** From here on it is settled, and shutting the page only misses the rest of the show. */
  function judge(isSaid: boolean) {
    const judging = { rosettes, marked, isSaid }
    const all = prizesFor(show, judging)
    const went = howItWent(show, judging)
    soFar(went)
    setHow(went)
    setPrizes(all)
    setPicked(null)
    setStage('prizes')
    setSaying(said(all[0]!.line))
    hear(all[0]!)
  }

  function thatsTheOrder() {
    if (!isFull)
      return
    if (marked.length === 0)
      return judge(false)
    setPicked(null)
    setStage('whether')
    soFar(howItWent(show, saysNothing))
    setSaying(markedWords(show, marked))
  }

  function onward() {
    if (isLast)
      return done(how)
    const next = prizes[step + 1]!
    setStep(step + 1)
    setSince(0)
    setSaying(said(next.line))
    hear(next)
  }

  const names = show.map((_, at) => String(at))
  const rows = [...isGiving ? [names.slice(0, ACROSS), names.slice(ACROSS)] : [], [LEFT, RIGHT]]
  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    const way = prize ? null : stepThrough(rows, picked, event.key)
    if (!way)
      return
    event.preventDefault()
    setPicked(way)
    event.currentTarget.querySelector<HTMLElement>(`[data-way="${way}"]`)?.focus({ preventScroll: true })
  }

  const painter = useRef<{ size: ArtSize, plan: ReturnType<typeof planStand>, paint: ReturnType<typeof createStandPainter> } | null>(null)
  const here = isGiving && picked !== null && names.includes(picked) ? Number(picked) : null
  const paint = useCallback((brush: CanvasRenderingContext2D, size: ArtSize) => {
    if (painter.current?.size.width !== size.width || painter.current.size.height !== size.height) {
      const plan = planStand(size.width, size.height)
      painter.current = { size, plan, paint: createStandPainter(plan, save) }
    }
    const through = isCalm ? 0.5 : since / GOES
    painter.current!.paint(brush, {
      show,
      rosettes: prize?.rosettes ?? rosettes,
      marked: prize ? [] : marked,
      at: here,
      gone: prizes.slice(0, step + 1).flatMap(({ going }) => going ?? []),
      going: prize && prize.going !== null && through < 1 ? { at: prize.going, through } : null,
      cut: prize?.cut ?? null,
      clock,
      isLively: prize !== null && !isCalm && since < LAUGHS,
    })
    // The save changes as you go, and nothing in the picture is drawn from what changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, rosettes, marked, prize, prizes, step, here, clock, since, isCalm])

  function point({ x, y }: ArtPoint) {
    if (isGiving && painter.current)
      give(marrowAt(painter.current.plan, x, y))
  }

  const close = prize ? () => done(how) : isGiving ? leave : slipAway
  const way = (id: string) => ({ 'data-way': id, 'data-main': picked === id || undefined, 'data-picked': picked === id || undefined })
  const isOnAnother = picked !== null && picked !== RIGHT
  return (
    <MatPage
      title={TITLE}
      picture={<BigDayPicture label={standPicture(show, prize?.rosettes ?? rosettes)} paint={paint} onLeave={close} onPoint={point} />}
      saying={saying}
      longest={LONGEST}
      style={style}
      isCalm={isCalm}
      onClose={close}
      onKeyDown={onKeyDown}
      foot={prize
        ? <button type="button" className="btn btn-primary flex-1" onClick={onward}>{isLast ? THE_END : AND_THEN}</button>
        // Two pairs and not one, or pressing Enter twice would be saying so by accident.
        : isGiving
          ? (
              <Fragment key="giving">
                <button type="button" className="btn btn-outline flex-1 px-1" {...way(LEFT)} onClick={back}>{BACK}</button>
                <button type="button" className={`btn ${isOnAnother ? 'btn-outline' : 'btn-primary'} flex-1 px-1`} aria-disabled={!isFull || undefined} {...way(RIGHT)} onClick={thatsTheOrder}>{THATS_THE_ORDER}</button>
              </Fragment>
            )
          : (
              <Fragment key="whether">
                <button type="button" className="btn btn-outline flex-1 px-1" {...way(LEFT)} onClick={() => judge(false)}>{SAY_NOTHING}</button>
                <button type="button" className="btn btn-outline flex-1 px-1" {...way(RIGHT)} onClick={() => judge(true)}>{SAY_SO}</button>
              </Fragment>
            )}
    >
      <div className="grid [&>*]:[grid-area:1/1]">
        <div role="group" aria-label={SIX_MARROWS} data-arrows className={`lf-ways lf-ways-three ${isGiving ? '' : 'invisible'}`} inert={!isGiving || undefined}>
          {show.map(({ who, sizes }, at) => {
            const place = rosettes.indexOf(at)
            return (
              <button key={who} type="button" className={`lf-way ${place < 0 ? '' : 'lf-chosen'}`} aria-pressed={place >= 0} aria-label={buttonWords(who, totalOf(sizes, notebook.done[at]!), marked.includes(at), place)} data-haptics="none" {...way(String(at))} onClick={() => give(at)}>
                <span>{place < 0 ? who : `${place + 1} ${who}`}</span>
                <span className="text-sm leading-[1rem]">{`${totalOf(sizes, notebook.done[at]!)}${marked.includes(at) ? ' ?' : ''}`}</span>
              </button>
            )
          })}
        </div>
        {stage === 'whether' && <p className="self-center">{said(joyceSays.whether)}</p>}
      </div>
    </MatPage>
  )
}

/** The same button, for somebody who hears it. */
function buttonWords(who: string, total: string, isMarked: boolean, place: number): string {
  return [`${who}’s`, /\d/.test(total) ? `${total} in all` : 'not all measured', isMarked && 'with a question mark', place >= 0 && PLACES[place]].filter(Boolean).join(', ')
}
