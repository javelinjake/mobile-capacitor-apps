import type { wakingGame } from '@ld/little-fixing-core'
import type { KeyboardEvent } from 'react'
import type { ArtSize } from '../BigDayPicture'
import type { BigDayPageProps } from '../page-props'
import type { OrchardPlan, TreeState } from '@/world/art/big-days/waking-the-trees/orchard'
import { wakingGame as game, halfDone, NOISES, QUIET, village, whoIsIn } from '@ld/little-fixing-core'
import { useCallback, useRef, useState } from 'react'
import { MatPage } from '@/components/MatPage'
import { RoomFor } from '@/components/RoomFor'
import { haptics } from '@/lib/feedback'
import { usePrefs } from '@/lib/prefs'
import { sound } from '@/lib/sound'
import { createOrchardPainter, planOrchard } from '@/world/art/big-days/waking-the-trees/orchard'
import { BigDayPicture } from '../BigDayPicture'
import { stepThrough } from '../step-through'
import { useFrames } from '../use-frames'
import { useKeptFocus } from '../use-kept-focus'
import { usePressDown } from '../use-press-down'
import { useSprings } from '../use-springs'
import { Beats, Dots } from './Beats'
import { useTapping } from './use-tapping'
import { BEA_SAYS, bringsWords, fitzSays, liesInWords, LISTEN, LONGEST, pictureWords, soMany, TITLE, treesWords, wakesWords, WHICH } from './words'

type Beat = wakingGame.Beat

/** How long there is snow coming off a tree for. */
const FALLS_FOR = 1.4
const TO_DO = ['again', 'knock'] as const

/**
 * Waking the Trees: Fitz taps a beat, and you tap it back, or say which of three it was. Three trees, and then everybody
 * makes a noise at once. Nothing is lost by hearing it again, and a tree that stays asleep is only having a lie-in.
 */
export function WakingTheTreesPage({ save, brought, style, isCalm, soFar, done, leave }: BigDayPageProps) {
  const { hasSteadyHands } = usePrefs()
  const [trees] = useState(() => game.treesFor(save))
  const [crowd] = useState(() => whoIsIn(village, save, 'allotments').map(({ who }) => who))
  const [noises] = useState(() => game.noisesFor(save, NOISES.length))
  const [begun] = useState(() => game.fromBookmark(halfDone(save, 'waking-the-trees')?.bookmark).slice(0, trees.length - 1))
  const [index, setIndex] = useState(begun.length)
  const [states, setStates] = useState<TreeState[]>(() => trees.map((_, at) => begun[at] ?? 'asleep'))
  const [struck, setStruck] = useState<Beat[]>([])
  const [hasHeard, setHeard] = useState(false)
  const [knocks, setKnocks] = useState<number[]>([])
  const [picked, setPicked] = useState<string | null>(null)
  /** How many times everybody has made a noise at once, or null until it is time for that. */
  const [noise, setNoise] = useState<number | null>(null)
  const [since, setSince] = useState<number | null>(null)
  const [saying, setSaying] = useState(() => bringsWords(trees[index]!))

  const tree = trees[index]!
  const hasBea = crowd.includes('Bea')
  const isSettled = states[index] !== 'asleep'
  const isLast = index === trees.length - 1
  const awake = states.filter(state => state === 'awake').length
  /** With steady hands it is a matter of saying which beat it was, so nothing is lit until you say. Knocking is still there to choose. */
  const isKnocking = hasSteadyHands ? picked === 'knock' : picked !== 'again' && !picked?.startsWith('beat')

  useKeptFocus()
  const springs = useSprings({ turn: index, fitz: 0, you: 0, bea: 0, all: 0 }, isCalm)
  useFrames(since !== null, seconds => setSince(since! + seconds < FALLS_FOR ? since! + seconds : null))

  const tapping = useTapping((knock) => {
    sound.play('wake-pan')
    springs.put('fitz', 1)
    if (hasBea && (knock === 0 || tree.beat[knock - 1] === 2)) {
      sound.play('wake-drum')
      springs.put('bea', 1)
    }
  }, () => setSaying(hasBea && index === 0 && struck.length === 0 ? BEA_SAYS : fitzSays('yours')))

  function hear(isAgain = struck.length > 0) {
    setHeard(true)
    setKnocks([])
    setPicked(null)
    tapping.start(tree.beat, isAgain)
  }

  function settle(state: TreeState) {
    const after = states.with(index, state)
    const up = after.filter(one => one === 'awake').length
    setStates(after)
    setKnocks([])
    setPicked(null)
    tapping.stop()
    setSaying(state === 'awake' ? wakesWords(tree) : liesInWords(tree))
    sound.play(state === 'awake' ? 'wake-awake' : 'wake-lie-in')
    haptics.tick(state === 'awake' ? 'medium' : 'light')
    if (state === 'awake' && !isCalm)
      setSince(0)
    soFar({ went: game.howItWent(up), place: up }, isLast ? { isOver: true } : { bookmark: game.asBookmark(after.filter(one => one !== 'asleep')) })
  }

  /** Which one you say it was. Null is a noise that was not much like any of them, and nobody holds that against you. */
  function answer(beat: Beat | null) {
    if (beat === tree.beat)
      return settle('awake')
    if (beat === null)
      return setSaying(fitzSays('unsure'))
    if (struck.length + 1 >= game.GOES)
      return settle('lies-in')
    setStruck([...struck, beat])
    setSaying(fitzSays('again'))
    // The one that was just pressed is about to be crossed off, and it would take the keyboard with it.
    document.querySelector<HTMLElement>('#lf-way-knock')?.focus({ preventScroll: true })
    hear(true)
  }

  function knock() {
    if (isSettled)
      return
    if (!hasHeard)
      return hear()
    tapping.stop()
    sound.play(brought ? 'wake-rattle' : 'wake-saucepan')
    haptics.tick('light')
    springs.put('you', 1)
    setPicked(null)
    const now = performance.now() / 1000
    const last = knocks.at(-1)
    const times = last !== undefined && now - last < game.STARTS_AGAIN_AFTER ? [...knocks, now] : [now]
    if (times.length <= tree.beat.length)
      return setKnocks(times)
    setKnocks([])
    answer(game.heardAs(times, tree.choices.filter(choice => !struck.includes(choice))))
  }

  // A beat is in the coming down.
  const onKnock = usePressDown(knock)

  const finish = () => done({ went: game.howItWent(awake), place: awake })

  function next() {
    if (!isLast) {
      setIndex(index + 1)
      setStruck([])
      setHeard(false)
      setSaying(bringsWords(trees[index + 1]!))
      return
    }
    if (awake === 0)
      return finish()
    setNoise(0)
    setSaying(fitzSays('everybody'))
  }

  function everybody() {
    const count = noise! + 1
    setNoise(count)
    if (count > noises.length)
      return setSaying(QUIET)
    setSaying(NOISES[noises[count - 1]!]!)
    sound.play('wake-everybody')
    haptics.tick('medium')
    springs.put('all', 1)
  }

  /** A finger on the tree itself. */
  const point = noise !== null && noise < noises.length ? everybody : knock
  const close = isSettled && isLast ? finish : leave

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (!hasHeard || isSettled)
      return
    const beats = tree.choices.map((beat, choice) => struck.includes(beat) ? null : `beat-${choice}`).filter(id => id !== null)
    const way = stepThrough([beats, TO_DO], picked ?? 'knock', event.key)
    if (!way)
      return
    event.preventDefault()
    setPicked(way)
    haptics.tick('light')
    event.currentTarget.querySelector<HTMLElement>(`#lf-way-${way}`)?.focus()
  }

  const painter = useRef<{ plan: OrchardPlan, paint: ReturnType<typeof createOrchardPainter> } | null>(null)
  const { turn, fitz, you, bea, all } = springs.at
  const paint = useCallback((brush: CanvasRenderingContext2D, { width, height }: ArtSize) => {
    if (painter.current?.plan.width !== width || painter.current.plan.height !== height) {
      const plan = planOrchard(width, height)
      painter.current = { plan, paint: createOrchardPainter(plan, save, trees, crowd) }
    }
    painter.current!.paint(brush, { turn, states, fitz, you, bea, all, isYours: brought !== null, since })
    // The save changes as you go, and nothing in the picture is drawn from what changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn, states, fitz, you, bea, all, brought, since])

  return (
    <MatPage
      title={TITLE}
      picture={(
        <BigDayPicture label={pictureWords(tree, states[index]!, hasHeard ? tree.beat : null, crowd.length)} paint={paint} onLeave={close} onPoint={point}>
          {/* With nothing to see moving, he holds up a slate for as long as he is tapping. */}
          {isCalm && tapping.isOn && <div className="lf-slate"><Dots beat={tree.beat} /></div>}
        </BigDayPicture>
      )}
      saying={saying}
      longest={LONGEST}
      style={style}
      isCalm={isCalm}
      onClose={close}
      onKeyDown={onKeyDown}
      foot={foot()}
    >
      <RoomFor className="lf-asked" longest={WHICH}>
        <p role="status">{!hasHeard || isSettled ? '' : tapping.isOn ? LISTEN : knocks.length > 0 ? soMany(knocks.length, tree.beat.length + 1) : WHICH}</p>
      </RoomFor>
      <div data-arrows className="grid [&>*]:[grid-area:1/1]">
        <div className={hasHeard && !isSettled ? '' : 'invisible'} aria-hidden={!hasHeard || isSettled} inert={!hasHeard || isSettled}>
          <Beats choices={tree.choices} struck={struck} picked={picked} onChoose={answer} />
        </div>
        {(!hasHeard || isSettled) && <p className="self-center text-center">{treesWords(states)}</p>}
      </div>
    </MatPage>
  )

  function foot() {
    if (noise !== null) {
      return noise > noises.length
        ? <button type="button" className="btn btn-primary flex-1" onClick={finish}>Have some toast</button>
        : (
            <>
              <button type="button" className="btn btn-outline flex-1 px-1" onClick={finish}>That’ll do it</button>
              <button type="button" className="btn btn-primary flex-1 px-1" onClick={everybody}>{noise === noises.length ? 'Listen' : 'Make a noise'}</button>
            </>
          )
    }
    if (isSettled)
      return <button type="button" className="btn btn-primary flex-1" onClick={next}>{isLast ? 'That’s all three' : 'On to the next one'}</button>
    if (!hasHeard)
      return <button type="button" className="btn btn-primary flex-1" onClick={() => hear()}>Hear the beat</button>
    return (
      <>
        <button type="button" id="lf-way-again" className="btn btn-outline flex-1 px-1" data-picked={picked === 'again' || undefined} data-main={picked === 'again' || undefined} onClick={() => hear()}>Hear it again</button>
        <button
          type="button"
          id="lf-way-knock"
          className={`btn flex-1 touch-manipulation px-1 ${isKnocking ? 'btn-primary' : 'btn-outline'}`}
          data-picked={picked === 'knock' || undefined}
          {...onKnock}
        >
          Knock
        </button>
      </>
    )
  }
}
