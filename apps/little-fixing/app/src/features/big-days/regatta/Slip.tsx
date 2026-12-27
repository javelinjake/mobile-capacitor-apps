import type { regattaGame, Save } from '@ld/little-fixing-core'
import type { CSSProperties, KeyboardEvent } from 'react'
import type { ArtSize } from '../BigDayPicture'
import { regattaGame as game, slipWords } from '@ld/little-fixing-core'
import { useCallback, useRef, useState } from 'react'
import { MatPage } from '@/components/MatPage'
import { haptics } from '@/lib/feedback'
import { sound } from '@/lib/sound'
import { createSlipPainter, planSlip } from '@/world/art/big-days/regatta/slip'
import { BigDayPicture } from '../BigDayPicture'
import { useFollowedFocus } from '../use-followed-focus'
import { useFrames } from '../use-frames'
import { useKeptFocus } from '../use-kept-focus'
import { useSprings } from '../use-springs'
import { AskMags, OneOf } from './OneOf'
import { HULL_WORDS, LONGEST_OF_THE_SLIP, READY, said, slipPicture, TITLE, WEIGHT_WORDS } from './words'

const { HULLS, WEIGHTS } = game
/** Where the arrows can be: a row to choose from, a row to choose from, and then the two buttons at the foot. */
const [HULL_ROW, WEIGHT_ROW, ASK_ROW, GO_ROW] = [0, 1, 2, 3]

/** A push down, as the nut goes on. */
const PLOP = 46

/** Getting it ready: which hull, and where the nut goes. The water is there to be looked at, and so is Mags. */
export function Slip({ save, regatta, boat, yours, style, isCalm, change, ready, leave }: {
  save: Save
  regatta: regattaGame.Regatta
  boat: regattaGame.Boat
  /** The hull you printed, if you did. */
  yours: regattaGame.HullId | null
  style: CSSProperties
  isCalm: boolean
  change: (boat: regattaGame.Boat) => void
  ready: () => void
  leave: () => void
}) {
  const [row, setRow] = useState(HULL_ROW)
  const [saying, setSaying] = useState(() => said(slipWords.waters[regatta.water]))
  const [clock, setClock] = useState(0)
  const springs = useSprings({ dip: 0 }, isCalm)
  useKeptFocus()
  const follow = useFollowedFocus(`${row} ${boat.hull} ${boat.weight}`)
  useFrames(!isCalm, seconds => setClock(clock + seconds))

  function pick(next: Partial<regattaGame.Boat>) {
    change({ ...boat, ...next })
    setSaying(said(next.hull ? slipWords.hulls[next.hull] : slipWords.weights[next.weight!]))
    haptics.tick(next.weight ? 'medium' : 'light')
    sound.play(next.weight ? 'regatta-nut' : 'regatta-plop')
    if (!isCalm)
      springs.push('dip', PLOP)
  }

  function ask() {
    setSaying(said(slipWords.hints[regatta.water]))
    haptics.tick('light')
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    const down = { ArrowUp: -1, ArrowDown: 1 }[event.key] ?? 0
    const along = { ArrowLeft: -1, ArrowRight: 1 }[event.key] ?? 0
    if (!down && !along)
      return
    event.preventDefault()
    follow()
    if (down)
      return setRow(Math.max(HULL_ROW, Math.min(ASK_ROW, Math.min(row, ASK_ROW) + down)))
    if (row >= ASK_ROW)
      return setRow(along > 0 ? GO_ROW : ASK_ROW)
    const hull = HULLS[HULLS.indexOf(boat.hull) + along]
    const weight = WEIGHTS[WEIGHTS.indexOf(boat.weight) + along]
    if (row === HULL_ROW && hull)
      pick({ hull })
    if (row === WEIGHT_ROW && weight)
      pick({ weight })
  }

  const painter = useRef<{ size: ArtSize, paint: ReturnType<typeof createSlipPainter> } | null>(null)
  const { dip } = springs.at
  const paint = useCallback((brush: CanvasRenderingContext2D, size: ArtSize) => {
    if (painter.current?.size.width !== size.width || painter.current.size.height !== size.height)
      painter.current = { size, paint: createSlipPainter(planSlip(size.width, size.height), save, regatta) }
    painter.current!.paint(brush, { boat, clock, dip, isYours: yours !== null })
  }, [save, regatta, boat, clock, dip, yours])

  return (
    <MatPage
      title={TITLE}
      picture={<BigDayPicture label={slipPicture(regatta, boat)} paint={paint} onLeave={leave} />}
      saying={saying}
      longest={LONGEST_OF_THE_SLIP}
      style={style}
      isCalm={isCalm}
      onClose={leave}
      onKeyDown={onKeyDown}
      foot={(
        <>
          <AskMags isPicked={row === ASK_ROW} ask={ask} />
          <button type="button" className={`btn ${row === ASK_ROW ? 'btn-outline' : 'btn-primary'} flex-1 px-1`} data-picked={row === GO_ROW || undefined} onClick={ready}>{READY}</button>
        </>
      )}
    >
      <div data-arrows className="flex flex-col gap-1.5">
        <OneOf name="Hull" ids={HULLS} chosen={boat.hull} words={HULL_WORDS} isHere={row === HULL_ROW} iconFor={id => `hull-${id}`} noteFor={id => yours && (id === yours ? 'yours' : 'bucket')} onChoose={hull => pick({ hull })} />
        <OneOf name="Where the nut goes" ids={WEIGHTS} chosen={boat.weight} words={WEIGHT_WORDS} isHere={row === WEIGHT_ROW} onChoose={weight => pick({ weight })} />
      </div>
    </MatPage>
  )
}
