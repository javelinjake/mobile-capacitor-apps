import type { KeyboardEvent } from 'react'
import type { ArtPoint, ArtSize } from '../BigDayPicture'
import type { StallProps } from './FetePage'
import { feteGame, hooplaWords } from '@ld/little-fixing-core'
import { useCallback, useRef, useState } from 'react'
import { MatPage } from '@/components/MatPage'
import { haptics } from '@/lib/feedback'
import { usePrefs } from '@/lib/prefs'
import { sound } from '@/lib/sound'
import { createHooplaPainter, planHoopla } from '@/world/art/big-days/fete/hoopla'
import { BigDayPicture } from '../BigDayPicture'
import { useKeptFocus } from '../use-kept-focus'
import { Afterwards } from './Afterwards'
import { useThrowing } from './use-throwing'
import { acrossWords, FLYING, hardWords, hooplaPicture, LEAN_IN, LEANING, LONGEST_OF_THE_HOOPLA, said, STALL_NAMES, tallyWords } from './words'

const { ACROSS, aimed, carried, FOR_A_ROSETTE, GOES, HARDEST, hooplaFor, missedBy, throwRing } = feteGame

/**
 * Hoopla: how far over, how hard, and let go. The wind takes a ring to one side, and Wren has measured it. Your hand sways
 * unless you lean in, which is allowed, and changes nothing else.
 */
export function HooplaStall({ save, style, isCalm, isYours, rosettes, settle, wave, onward, go, leave }: StallProps) {
  const [game] = useState(() => hooplaFor(save))
  const [aim, setAim] = useState<feteGame.Throw>({ left: 0, hard: 3 })
  const { hasSteadyHands } = usePrefs()
  const [isLeaning, setLeaning] = useState(hasSteadyHands)
  const [landed, setLanded] = useState<readonly feteGame.Landed[]>([])
  const [saying, setSaying] = useState(() => said(hooplaWords.blows[game.wind < 0 ? 'left' : 'right']))
  const won = landed.flatMap(({ peg }) => peg === null ? [] : [peg])
  const isOver = landed.length === GOES
  useKeptFocus()

  const hand = useThrowing({
    isSteady: isLeaning || isCalm,
    isCalm,
    isOver,
    onBack: () => sound.play('duck-by'),
    onLanded: (ring) => {
      setLanded([...landed, ring])
      const count = won.length + (ring.peg === null ? 0 : 1)
      sound.play(ring.peg === null ? 'fete-miss' : 'fete-over')
      if (landed.length + 1 < GOES)
        return setSaying(said(ring.peg === null ? hooplaWords.missed[missedBy(game, ring)] : hooplaWords.prizes[game.pegs[ring.peg]!.prize].won))
      setSaying(said(count === GOES ? hooplaWords.all : count >= FOR_A_ROSETTE ? hooplaWords.won : hooplaWords.lost))
      sound.play(count >= FOR_A_ROSETTE ? 'fete-won' : 'fete-lost')
    },
  })
  const { now, sway, flying } = hand
  const isBusy = flying !== null || isOver

  function move(by: Partial<feteGame.Throw>) {
    const next = aimed(aim, by)
    if (isBusy || next === aim)
      return
    setAim(next)
    // A harder throw is a harder tick.
    haptics.tick(by.hard && next.hard > 4 ? 'medium' : 'light')
    sound.play(`fete-string-${by.hard ? 12 - next.hard : 6 - next.left}`)
  }

  function letGo() {
    if (isBusy)
      return
    const ring = throwRing(game, aim, sway, won)
    if (landed.length + 1 === GOES)
      settle(won.length + (ring.peg === null ? 0 : 1) >= FOR_A_ROSETTE ? 'won' : 'lost')
    setSaying(FLYING)
    haptics.tick('medium')
    sound.play('fete-throw')
    hand.letGo(aim, game.wind * carried(aim.hard), ring)
  }

  function lean() {
    setLeaning(!isLeaning)
    if (!isLeaning)
      setSaying(said(hooplaWords.leaning))
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    const by = { ArrowLeft: { left: -1 }, ArrowRight: { left: 1 }, ArrowUp: { hard: 1 }, ArrowDown: { hard: -1 } }[event.key]
    if (!by)
      return
    event.preventDefault()
    move(by)
  }

  const painter = useRef<{ size: ArtSize, plan: ReturnType<typeof planHoopla>, paint: ReturnType<typeof createHooplaPainter> } | null>(null)
  const paint = useCallback((brush: CanvasRenderingContext2D, size: ArtSize) => {
    if (painter.current?.size.width !== size.width || painter.current.size.height !== size.height) {
      const plan = planHoopla(size.width, size.height)
      painter.current = { size, plan, paint: createHooplaPainter(plan, save, game) }
    }
    painter.current!.paint(brush, { aim, sway, landed, flying, left: GOES - landed.length - (flying ? 1 : 0), now, rosettes, isYours })
    // The save changes as you go, and nothing in the picture is drawn from what changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game, aim, landed, now, flying, isLeaning, rosettes.length, rosettes.hoopla, rosettes.bear, isYours])

  function point({ x, y }: ArtPoint) {
    const to = painter.current?.plan.aimAt(x, y)
    if (to)
      move({ left: to.left - aim.left, hard: to.hard - aim.hard })
  }

  return (
    <MatPage
      title={STALL_NAMES.hoopla.title}
      picture={<BigDayPicture label={hooplaPicture(game, landed, rosettes)} paint={paint} onLeave={leave} onPoint={point} onDrag={point} />}
      saying={saying}
      longest={LONGEST_OF_THE_HOOPLA}
      style={style}
      isCalm={isCalm}
      onClose={leave}
      onKeyDown={onKeyDown}
      foot={isOver
        ? <button type="button" className="btn btn-primary flex-1" onClick={go}>{onward}</button>
        : (
            <>
              {!isCalm && <button type="button" className={`btn flex-1 px-1 ${isLeaning ? 'btn-accent' : 'btn-outline'}`} aria-pressed={isLeaning} onClick={lean}>{isLeaning ? LEANING : LEAN_IN}</button>}
              <button type="button" className="btn btn-primary flex-1" disabled={flying !== null} onClick={letGo}>Throw</button>
            </>
          )}
    >
      <div className="grid [&>*]:[grid-area:1/1]">
        <div className={`flex flex-col gap-2 ${isOver ? 'invisible' : ''}`} inert={isOver || undefined}>
          <div role="group" aria-label="Your throw" data-arrows className="flex items-center gap-1.5">
            <Step label="Further left" sign="◀" isAtEnd={aim.left === -ACROSS} onPress={() => move({ left: -1 })} />
            <Step label="Further right" sign="▶" isAtEnd={aim.left === ACROSS} onPress={() => move({ left: 1 })} />
            <p className="min-w-0 flex-1 text-center leading-none" role="status">
              <span className="block text-xl">{acrossWords(aim.left)}</span>
              <span className="block text-xl">{hardWords(aim.hard)}</span>
            </p>
            <Step label="Softer" sign="▼" isAtEnd={aim.hard === 1} onPress={() => move({ hard: -1 })} />
            <Step label="Harder" sign="▲" isAtEnd={aim.hard === HARDEST} onPress={() => move({ hard: 1 })} />
          </div>
          <p className="text-center">{tallyWords(won.length, GOES - landed.length)}</p>
        </div>
        {isOver && <Afterwards lines={[{ who: null, words: tallyWords(won.length, 0) }, wave]} />}
      </div>
    </MatPage>
  )
}

function Step({ label, sign, isAtEnd, onPress }: { label: string, sign: string, isAtEnd: boolean, onPress: () => void }) {
  return <button type="button" aria-label={label} aria-disabled={isAtEnd} data-haptics="none" className="lf-turn" onClick={onPress}>{sign}</button>
}
