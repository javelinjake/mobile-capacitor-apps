import type { bonfireGame } from '@ld/little-fixing-core'
import type { KeyboardEvent } from 'react'
import type { ArtPoint, ArtSize } from '../BigDayPicture'
import type { BigDayPageProps } from '../page-props'
import type { RackPlan } from '@/world/art/big-days/bonfire-night/rack'
import { bonfireGame as game, isDone, setUps, village, yearOf } from '@ld/little-fixing-core'
import { useCallback, useMemo, useRef, useState } from 'react'
import { MatPage } from '@/components/MatPage'
import { haptics } from '@/lib/feedback'
import { sound } from '@/lib/sound'
import { createFire } from '@/world/art/big-days/bonfire-night/fire'
import { createRackPainter, planRack, whatIsAt } from '@/world/art/big-days/bonfire-night/rack'
import { createShow } from '@/world/art/big-days/bonfire-night/show'
import { BigDayPicture } from '../BigDayPicture'
import { stepThrough } from '../step-through'
import { useKeptFocus } from '../use-kept-focus'
import { useSprings } from '../use-springs'
import { TheBox } from './TheBox'
import { asItWent, askerWords, changeOver, CHOICES, dark, DARK_WORDS, emptied, fire, fireWords, full, guyWords, isIn, kitHelps, labelOn, LONGEST, moved, nothingIn, notTheHat, rackWords, ready, skyWords, START, thanksFrom, TITLE, tubeWords, wishAsked } from './words'

type Kind = bonfireGame.Kind

const ID = 'bonfire-night'
const { asBookmark, boxFor, coloursFor, filledIn, fromBookmark, howItWent, isGranted, keeperOfTheHat, KINDS, leftOf, moveTo, nextEmpty, PLACES, putIn, takeOut, wishesFor } = game

/** Setting them out, everybody in their places, number so-and-so going up, all of it over, the guy with his hat on, and the fire. */
type Stage = 'setting' | 'ready' | number | 'dark' | 'guy' | 'fire'

const tubes = (from: number, to: number) => Array.from({ length: to - from }, (_, index) => `tube-${from + index}`)

/**
 * Bonfire Night: put ten fireworks in the order you like, and then light them, one press at a time, over the water. Five
 * people have asked for something, and there is an order with all of it in, but there is no order that is not a good show.
 * Nothing goes off until you say so, and nothing you say has to be quick.
 */
export function BonfireNightPage({ save, brought, style, isCalm, soFar, done, leave }: BigDayPageProps) {
  // The save changes as you go, and what is in the box does not.
  const [{ box, wishes, keeper, begun }] = useState(() => {
    const { isGoing, year, answer } = save.bigDays[ID] ?? {}
    const things = boxFor(save)
    return { box: things, wishes: wishesFor(save), keeper: keeperOfTheHat(save), begun: fromBookmark(things, isGoing && year === yearOf(save.day) ? answer : '') }
  })
  const [order, setOrder] = useState(begun)
  const [at, setAt] = useState(() => nextEmpty(begun, -1) ?? 0)
  const [picked, setPicked] = useState<string>(() => begun.includes(null) ? nextKind(begun, 'fountain') : 'ready')
  const [asker, setAsker] = useState<number | null>(null)
  const [heard, setHeard] = useState<readonly Kind[]>([])
  const [stage, setStage] = useState<Stage>('setting')
  const [saying, setSaying] = useState(begun.includes(null) ? START : full(wishes, begun))
  useKeptFocus()

  const isSetting = stage === 'setting'
  const final = useMemo(() => filledIn(save, box, order), [save, box, order])
  const colours = useMemo(() => coloursFor(save, final), [save, final])
  const how = { went: howItWent(wishes, final) }

  /** The next kind there is any of, so that somebody who only presses A gets to the end of the box. */
  function nextKind(now: bonfireGame.Order, from: Kind): string {
    const [before, after] = [KINDS.slice(0, KINDS.indexOf(from)), KINDS.slice(KINDS.indexOf(from))]
    return [...after, ...before].find(kind => leftOf(box, now, kind) > 0) ?? 'ready'
  }
  /** What A does next for somebody who has chosen a tube. With all ten out that is among the fireworks still, to change two over. */
  const forTube = (tube: number) => order.includes(null) ? nextKind(order, order[tube] ?? 'fountain') : order[tube]!
  function change(to: bonfireGame.Order) {
    setOrder(to)
    soFar({ went: 'left', answer: asBookmark(to) })
  }

  const springs = useSprings({ drop: 0 }, isCalm)
  /** Where the last one was put, which is the one still on its way down. */
  const [dropped, setDropped] = useState(0)

  function put(kind: Kind) {
    // With none left in the box it is one that is out already, and the two of them change places.
    const isMoved = leftOf(box, order, kind) === 0
    const next = isMoved ? moveTo(order, at, kind) : putIn(box, order, at, kind)
    setPicked(kind)
    setAsker(null)
    if (next === order)
      return setSaying(isIn(kind, at))
    const pleased = wishes.find(wish => isGranted(wish, next) === true && isGranted(wish, order) !== true)
    change(next)
    setHeard([...heard, kind])
    setSaying(!next.includes(null) ? full(wishes, next) : pleased ? thanksFrom(pleased.who) : isMoved ? moved(kind, order.indexOf(kind), at) : heard.includes(kind) ? isIn(kind, at) : labelOn(kind))
    setPicked(nextKind(next, kind))
    setDropped(at)
    setAt(nextEmpty(next, at) ?? at)
    if (!isCalm)
      springs.put('drop', 9)
    haptics.tick('light')
    sound.play('bonfire-put')
  }
  function takeItOut() {
    const next = takeOut(order, at)
    setPicked('out')
    setAsker(null)
    if (next === order)
      return setSaying(nothingIn(at))
    change(next)
    setSaying(emptied(at))
    haptics.tick('light')
    sound.play('bonfire-take')
  }
  /** Says what is in a tube, and that is where the next one goes. */
  function chooseTube(tube: number) {
    const kind = order[tube]
    setAt(tube)
    setAsker(null)
    setSaying(!kind ? nothingIn(tube) : order.includes(null) ? isIn(kind, tube) : changeOver(kind, tube))
    haptics.tick('light')
  }
  function ask(index: number) {
    setAsker(index)
    setSaying(wishAsked(wishes[index]!))
    haptics.tick('light')
    sound.play('page')
  }

  const seen = useMemo(() => ({
    who: setUps[ID]!.comes.filter(({ isAfter }) => !isAfter).map(({ who }) => who),
    hasLight: isDone(village, save, 'lens-gear'),
    hasPier: save.open.includes('pier'),
    // Nothing that you do here changes who has come.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [])
  const [show] = useState(() => createShow(seen, kind => sound.play(`bonfire-${kind}`)))

  function getReady() {
    setStage('ready')
    setAsker(null)
    setSaying(order.includes(null) ? kitHelps() : ready())
    haptics.tick('light')
    sound.play('bonfire-dark')
  }
  function changeIt() {
    setStage('setting')
    setPicked('ready')
    setSaying(order.includes(null) ? START : full(wishes, order))
  }
  function light(place: number) {
    if (place === 0)
      soFar({ ...how, answer: asBookmark(final) })
    setStage(place)
    setSaying(asItWent(save, wishes, final, place))
    show.light({ kind: final[place]!, colour: colours[place]!, place })
    haptics.tick('medium')
  }
  function goDark() {
    setStage('dark')
    setSaying(dark())
    show.goDark()
  }
  const isYours = brought !== null
  function lookAtTheGuy() {
    setStage('guy')
    setSaying(notTheHat(keeper, isYours))
    haptics.tick('light')
    sound.play('page')
  }
  function lightTheFire() {
    setStage('fire')
    setSaying(fire())
    haptics.tick('medium')
    sound.play('bonfire-fire')
  }

  function goAway() {
    if (stage === 'dark' || stage === 'guy' || stage === 'fire' || stage === PLACES - 1)
      return done(how)
    leave()
  }

  const rack = useRef<{ plan: RackPlan, paint: ReturnType<typeof createRackPainter> } | null>(null)
  function point(where: ArtPoint, { width, height }: ArtSize) {
    const what = whatIsAt(planRack(width, height), where)
    if (!what)
      return
    if ('asker' in what)
      return ask(what.asker)
    chooseTube(what.tube)
    setPicked(forTube(what.tube))
  }

  /** Up and down go between the people, the tubes, the box and the button. The light corners go to whichever tube you are on. */
  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (!isSetting)
      return
    const way = stepThrough([wishes.map((_, index) => `ask-${index}`), tubes(0, PLACES / 2), tubes(PLACES / 2, PLACES), ...CHOICES, ['ready']], picked, event.key)
    if (!way)
      return
    event.preventDefault()
    setPicked(way)
    haptics.tick('light')
    document.getElementById(`lf-way-${way}`)?.focus()
    if (way.startsWith('tube-'))
      setAt(Number(way.slice(5)))
    setAsker(way.startsWith('ask-') ? Number(way.slice(4)) : null)
  }
  const wayTo = (id: string) => ({ 'id': `lf-way-${id}`, 'data-main': picked === id || undefined, 'data-picked': picked === id || undefined })
  /** A on a tube is for the next one to go there, so it goes on to the box. */
  function fillTube(tube: number) {
    chooseTube(tube)
    const next = forTube(tube)
    setPicked(next)
    document.getElementById(`lf-way-${next}`)?.focus()
  }

  const paintFire = useMemo(() => stage === 'guy' || stage === 'fire' ? createFire({ ...seen, keeper: isYours ? keeper : 'Fitz', hat: isYours ? 'printed' : 'straw', isLit: stage === 'fire' }) : null, [stage, seen, keeper, isYours])
  const { drop } = springs.at
  const paintRack = useCallback((brush: CanvasRenderingContext2D, { width, height }: ArtSize) => {
    if (rack.current?.plan.width !== width || rack.current.plan.height !== height) {
      const plan = planRack(width, height)
      rack.current = { plan, paint: createRackPainter(plan, seen) }
    }
    rack.current!.paint(brush, { order, wishes, at, asker, drop, dropped })
  }, [order, wishes, at, asker, drop, dropped, seen])
  const paint = useCallback((brush: CanvasRenderingContext2D, size: ArtSize, seconds: number) => {
    if (stage === 'setting')
      return paintRack(brush, size)
    if (paintFire)
      return paintFire(brush, size, seconds, isCalm)
    show.paint(brush, size, seconds, isCalm)
  }, [stage, paintRack, paintFire, show, isCalm])

  return (
    <MatPage
      title={TITLE}
      picture={(
        <BigDayPicture
          label={labelFor()}
          paint={paint}
          isMoving={!isSetting && !isCalm}
          isShow={!isSetting}
          onLeave={goAway}
          onPoint={isSetting ? point : undefined}
        >
          {isSetting && (
            <div className="sr-only">
              {wishes.map((wish, index) => <button key={wish.who} type="button" {...wayTo(`ask-${index}`)} onClick={() => ask(index)}>{askerWords(wish, order)}</button>)}
              {order.map((_, tube) => <button key={tubes(0, PLACES)[tube]} type="button" {...wayTo(`tube-${tube}`)} aria-pressed={at === tube} onClick={() => fillTube(tube)}>{tubeWords(order, tube)}</button>)}
            </div>
          )}
        </BigDayPicture>
      )}
      saying={saying}
      longest={LONGEST}
      style={style}
      isCalm={isCalm}
      onClose={goAway}
      onKeyDown={onKeyDown}
      foot={foot()}
    >
      {isSetting && <TheBox box={box} order={order} wayTo={wayTo} onPut={put} onTakeOut={takeItOut} />}
    </MatPage>
  )

  function labelFor(): string {
    switch (stage) {
      case 'setting': return rackWords(order, wishes)
      case 'ready': return skyWords(null)
      case 'dark': return DARK_WORDS
      case 'guy': return guyWords(isYours)
      case 'fire': return fireWords(keeper, isYours)
      default: return skyWords(final[stage]!)
    }
  }

  function foot() {
    const next = (words: string, go: () => void) => <button type="button" data-haptics="none" className="btn btn-primary flex-1 px-1" onClick={go}>{words}</button>
    switch (stage) {
      case 'setting': return <button type="button" {...wayTo('ready')} className="btn btn-accent flex-1" onClick={getReady}>Ready</button>
      case 'ready': return (
        <>
          <button type="button" className="btn btn-outline flex-auto px-1" onClick={changeIt}>Change it</button>
          <button type="button" data-haptics="none" className="btn btn-primary flex-auto px-1" onClick={() => light(0)}>Here goes</button>
        </>
      )
      case 'dark': return next('And the bonfire', lookAtTheGuy)
      case 'guy': return next('Light it now', lightTheFire)
      case 'fire': return next('Stand by the fire', () => done(how))
      case PLACES - 1: return next('Was that all?', goDark)
      default: return next(stage === PLACES - 2 ? 'Light the last one' : 'Light the next one', () => light(stage + 1))
    }
  }
}
