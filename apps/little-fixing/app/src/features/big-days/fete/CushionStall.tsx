import type { ChangeEvent, KeyboardEvent } from 'react'
import type { ArtPoint, ArtSize } from '../BigDayPicture'
import type { StallProps } from './FetePage'
import { cushionWords, feteGame } from '@ld/little-fixing-core'
import { useCallback, useRef, useState } from 'react'
import { MatPage } from '@/components/MatPage'
import { haptics } from '@/lib/feedback'
import { sound } from '@/lib/sound'
import { stringAt } from '@/lib/sound/small-fete'
import { createCushionPainter, planCushion } from '@/world/art/big-days/fete/cushion'
import { BigDayPicture } from '../BigDayPicture'
import { useFrames } from '../use-frames'
import { useKeptFocus } from '../use-kept-focus'
import { Afterwards } from './Afterwards'
import { cushionPicture, LONGEST_OF_THE_CUSHION, LONGEST_VERDICT, measuredWords, RING_BESIDE, said, STALL_NAMES, TAPE_OUT } from './words'

const { cushionFor, eyeFor, isNearest, LONGEST, nearestOf, SHORTEST, slid, STEP } = feteGame

/** Millimetres of tape a second, and what one press of up or down is worth, in steps. */
const QUICK = 330
const A_LOT = 5

/** Guess the length: a slider, a ring to go by, and five people who have said already. */
export function CushionStall({ save, style, isCalm, isYours, rosettes, settle, wave, onward, go, leave }: StallProps) {
  const [cushion] = useState(() => cushionFor(save))
  const [eye] = useState(() => eyeFor(save, cushion))
  const [says, setSays] = useState((SHORTEST + LONGEST) / 2)
  const [tape, setTape] = useState<number | null>(null)
  const isGuessed = tape !== null
  const isMeasured = tape === cushion.long
  const isWon = isNearest(cushion, says)
  useKeptFocus()

  function slide(to: number) {
    if (isGuessed || to === says)
      return
    // A string that gets longer, and a firmer tick as it goes past each hundred.
    const isHundred = Math.floor(to / 100) !== Math.floor(says / 100)
    haptics.tick(isHundred ? 'medium' : 'light')
    if (isHundred || Math.floor(to / 10) !== Math.floor(says / 10))
      sound.play(stringAt((to - SHORTEST) / (LONGEST - SHORTEST)))
    setSays(to)
  }

  function guess() {
    settle(isWon ? 'won' : 'lost')
    sound.play('fete-tape')
    haptics.tick('medium')
    if (isCalm)
      return finish()
    setTape(0)
  }
  function finish() {
    setTape(cushion.long)
    haptics.tick('medium')
    sound.play(isWon ? 'fete-won' : 'fete-lost')
  }
  useFrames(isGuessed && !isMeasured, (seconds) => {
    const next = Math.min(cushion.long, (tape ?? 0) + seconds * QUICK)
    if (next === cushion.long)
      finish()
    else
      setTape(next)
  })

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    // The slider looks after its own arrows.
    if (event.target instanceof HTMLInputElement)
      return
    const steps = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: A_LOT, ArrowDown: -A_LOT }[event.key]
    if (!steps)
      return
    event.preventDefault()
    slide(slid(says, steps))
  }

  const painter = useRef<{ size: ArtSize, plan: ReturnType<typeof planCushion>, paint: ReturnType<typeof createCushionPainter> } | null>(null)
  const paint = useCallback((brush: CanvasRenderingContext2D, size: ArtSize) => {
    if (painter.current?.size.width !== size.width || painter.current.size.height !== size.height) {
      const plan = planCushion(size.width, size.height)
      painter.current = { size, plan, paint: createCushionPainter(plan, save, cushion) }
    }
    painter.current!.paint(brush, { says, eye, tape, isMeasured, nearest: isWon ? null : nearestOf(cushion).who, rosettes, isYours })
    // The save changes as you go, and nothing in the picture is drawn from what changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cushion, eye, says, tape, isMeasured, isWon, rosettes.length, rosettes.hoopla, rosettes.bear, isYours])
  const point = ({ x }: ArtPoint) => painter.current && slide(painter.current.plan.saidAt(x))

  const saying = isMeasured ? measuredWords(cushion, says) : isGuessed ? TAPE_OUT : said(cushionWords.things[cushion.thing].says)
  const close = isMeasured ? leave : isGuessed ? finish : leave

  return (
    <MatPage
      title={STALL_NAMES.length.title}
      picture={<BigDayPicture label={cushionPicture(cushion, rosettes)} paint={paint} onLeave={close} onPoint={point} onDrag={point} />}
      saying={saying}
      longest={LONGEST_OF_THE_CUSHION}
      style={style}
      isCalm={isCalm}
      onClose={close}
      onKeyDown={onKeyDown}
      foot={isGuessed
        ? <button type="button" className="btn btn-primary flex-1" disabled={!isMeasured} onClick={go}>{onward}</button>
        : <button type="button" className="btn btn-primary flex-1" onClick={guess}>That’s my guess</button>}
    >
      <div className="grid [&>*]:[grid-area:1/1]">
        <div className={`flex flex-col gap-1 ${isGuessed ? 'invisible' : ''}`} inert={isGuessed || undefined}>
          <p className="text-sm">{eye ? said(cushionWords.eye) : RING_BESIDE}</p>
          <div role="group" aria-label="Your guess" data-arrows className="flex items-center gap-1.5">
            <button type="button" aria-label="A bit shorter" aria-disabled={says === SHORTEST} data-haptics="none" className="lf-turn" onClick={() => slide(slid(says, -1))}>−</button>
            <p className="min-w-0 flex-1 text-center text-3xl leading-none" role="status">{`${says} mm`}</p>
            <button type="button" aria-label="A bit longer" aria-disabled={says === LONGEST} data-haptics="none" className="lf-turn" onClick={() => slide(slid(says, 1))}>+</button>
          </div>
          <input
            type="range"
            className="range range-primary lf-slide"
            min={SHORTEST}
            max={LONGEST}
            step={STEP}
            value={says}
            aria-label="How long it is"
            aria-valuetext={`${says} millimetres`}
            onChange={(event: ChangeEvent<HTMLInputElement>) => slide(Number(event.target.value))}
          />
        </div>
        <Afterwards isYet={isMeasured} lines={[!isMeasured ? LONGEST_VERDICT : isWon ? cushionWords.won : cushionWords.lost, wave]} />
      </div>
    </MatPage>
  )
}
