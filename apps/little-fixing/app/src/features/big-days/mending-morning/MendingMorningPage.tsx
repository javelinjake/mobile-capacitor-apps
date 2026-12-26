import type { BreakId, PlasticId } from '@ld/little-fixing-core'
import type { KeyboardEvent } from 'react'
import type { ArtSize } from '../BigDayPicture'
import type { BigDayPageProps } from '../page-props'
import type { State } from '@/world/art/big-days/mending-morning/paint'
import type { TablePlan, Ticket } from '@/world/art/big-days/mending-morning/table'
import { halfDone, mendingGame } from '@ld/little-fixing-core'
import { useCallback, useMemo, useRef, useState } from 'react'
import { MatPage } from '@/components/MatPage'
import { RoomFor } from '@/components/RoomFor'
import { haptics } from '@/lib/feedback'
import { sound } from '@/lib/sound'
import { labelOn, lookAt, paintThing } from '@/world/art/big-days/mending-morning/paint'
import { createTablePainter, planTable } from '@/world/art/big-days/mending-morning/table'
import { BigDayPicture } from '../BigDayPicture'
import { stepThrough } from '../step-through'
import { useKeptFocus } from '../use-kept-focus'
import { useSprings } from '../use-springs'
import { BREAK_ROWS, Breaks, PLASTIC_ROWS, Plastics } from './Choices'
import { afterWords, bagWords, brokeWords, clueWords, FRONT_AGAIN, LONGEST, LONGEST_ASKED, nextWords, outWords, pictureWords, readWords, remarkWords, signWords, TITLE, WHAT_BROKE } from './words'

const { asBookmark, fromBookmark, howItWent, isReadRight, mendingMorningFor } = mendingGame

/** Where the glass is put down when nobody is looking through it, from the middle of the thing. The opera glasses are wider. */
const PUT_DOWN = { yours: { x: 54, y: 16 }, lent: { x: 44, y: 12 } }
/** How near the middle of the glass has to come to something for you to have seen it. */
const NEAR = 9
/** How much higher than the finger holding it the glass is, so that there is something to see. */
const OVER_A_FINGER = 12

/** Nothing said yet, what broke it, or that and what to make it in, which settles it. */
interface Read { broke: BreakId | null, plastic: PlasticId | null }
const NOT_YET: Read = { broke: null, plastic: null }
const LOOKS = ['turn', 'look'] as const

/**
 * Mending Morning: eight bags, one after another. Turn the thing over, look at the break through the glass, and say what went
 * wrong and what to make the next one in. There is no clock, and nothing you do here is wrong enough to stop anybody having cake.
 */
export function MendingMorningPage({ save, brought, style, isCalm, soFar, done, leave }: BigDayPageProps) {
  const [queue] = useState(() => mendingMorningFor(save))
  const [before] = useState(() => fromBookmark(halfDone(save, 'mending-morning')?.bookmark))
  const [index, setIndex] = useState(before.length)
  const [tickets, setTickets] = useState<Ticket[]>(() => queue.map((_, at) => before[at] ?? null))
  const [isShut, setShut] = useState(true)
  const [side, setSide] = useState<'front' | 'back'>('front')
  const down = PUT_DOWN[brought ? 'yours' : 'lent']
  const [glass, setGlass] = useState(down)
  const [read, setRead] = useState(NOT_YET)
  const [hasHeard, setHeard] = useState(false)
  const [picked, setPicked] = useState<string | null>(null)
  const [saying, setSaying] = useState(() => bagWords(queue[index]!, index, queue.length))

  const thing = queue[index]!
  const { broke, plastic } = read
  const isSettled = plastic !== null
  const isRight = broke !== null && plastic !== null && isReadRight(thing, { broke, plastic })
  const state: State = !isSettled ? 'broken' : isRight ? 'mended' : 'taped'
  const right = tickets.filter(ticket => ticket === 'right').length
  const taped = tickets.filter(ticket => ticket === 'taped').length
  const broken = lookAt(thing)
  const spot = { x: side === 'front' ? broken.x : -broken.x, y: broken.y }

  useKeptFocus()
  const springs = useSprings({ turn: index, over: side === 'back' ? 1 : 0, up: 0, glassX: glass.x, glassY: glass.y, hop: 0 }, isCalm)

  function open() {
    setShut(false)
    setSaying(outWords(thing))
    setPicked('turn')
    springs.put('up', 16)
    haptics.tick('light')
    sound.play('mend-bag')
  }

  function hear() {
    setHeard(true)
    setSaying(clueWords(thing))
  }

  function turnOver() {
    const other = side === 'front' ? 'back' : 'front'
    setSide(other)
    setGlass(down)
    haptics.tick('light')
    sound.play('mend-turn')
    setPicked('look')
    if (other === 'back')
      hear()
    else
      setSaying(FRONT_AGAIN)
  }

  function see() {
    setSaying(signWords(thing))
    sound.play('mend-glass')
  }

  function lookCloser() {
    setGlass(spot)
    setPicked('turn')
    see()
  }

  /** The glass goes wherever your finger does, and what you see through it is there to be read. */
  function drag({ x, y }: { x: number, y: number }, size: ArtSize) {
    if (isShut)
      return
    const { middle } = planTable(size.width, size.height)
    const to = { x: Math.round(x - middle.x), y: Math.round(y - middle.y - OVER_A_FINGER) }
    const isNear = (at: { x: number, y: number }, from: { x: number, y: number }) => Math.hypot(at.x - from.x, at.y - from.y) < NEAR
    setGlass(to)
    if (isSettled)
      return
    if (isNear(spot, to) && !isNear(spot, glass))
      see()
    else if (side === 'back' && isNear(labelOn(thing.id), to) && !isNear(labelOn(thing.id), glass))
      hear()
  }

  function sayBroke(id: BreakId) {
    setRead({ broke: id, plastic: null })
    setPicked('turn')
    setSaying(brokeWords(thing, hasHeard))
    sound.play('mend-glass')
  }

  function sayPlastic(id: PlasticId) {
    const reading = { broke: broke!, plastic: id }
    const isRead = isReadRight(thing, reading)
    const after = tickets.map((ticket, at) => at === index ? isRead ? 'right' : 'taped' : ticket)
    setRead(reading)
    setTickets(after)
    setSide('front')
    setGlass(down)
    setSaying(afterWords(thing, isRead))
    haptics.tick(isRead ? 'medium' : 'light')
    sound.play(isRead ? 'mend-right' : 'mend-tape')
    if (!isCalm)
      springs.push('hop', isRead ? 90 : 40)
    soFar(cameTo(after), index === queue.length - 1 ? { isOver: true } : { bookmark: asBookmark(after.filter(ticket => ticket !== null)) })
  }

  function next() {
    if (index === queue.length - 1)
      return done(cameTo(tickets))
    setIndex(index + 1)
    setShut(true)
    setRead(NOT_YET)
    setHeard(false)
    setPicked(null)
    setSaying(bagWords(queue[index + 1]!, index + 1, queue.length))
    if (!isCalm)
      springs.put('up', 20)
  }

  /** The handheld’s arrows, and a keyboard’s. The ways to look are the last row. */
  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (isShut || isSettled)
      return
    const way = stepThrough([...(broke === null ? BREAK_ROWS : PLASTIC_ROWS), LOOKS], picked, event.key)
    if (!way)
      return
    event.preventDefault()
    setPicked(way)
    haptics.tick('light')
    event.currentTarget.querySelector<HTMLElement>(`#lf-way-${way}`)?.focus()
  }

  const front = useMemo(() => paintThing(thing.id, thing.broke, state, 'front'), [thing, state])
  const back = useMemo(() => paintThing(thing.id, thing.broke, state, 'back'), [thing, state])
  const painter = useRef<{ plan: TablePlan, paint: ReturnType<typeof createTablePainter> } | null>(null)
  const { turn, over, up, glassX, glassY, hop } = springs.at
  const paint = useCallback((brush: CanvasRenderingContext2D, { width, height }: ArtSize) => {
    if (painter.current?.plan.width !== width || painter.current.plan.height !== height) {
      const plan = planTable(width, height)
      painter.current = { plan, paint: createTablePainter(plan, save) }
    }
    painter.current!.paint(brush, { queue, turn, tickets, isShut, front, back, over, up, glass: { x: glassX, y: glassY }, isYours: brought !== null, hop, isMended: state === 'mended' })
    // The save changes as you go, and nothing in the picture is drawn from what changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queue, turn, tickets, isShut, front, back, over, up, glassX, glassY, brought, hop, state])

  const close = isSettled && index === queue.length - 1 ? next : leave

  return (
    <MatPage
      title={TITLE}
      picture={(
        <BigDayPicture
          label={pictureWords(thing, { isShut, side, isMended: state === 'mended', isTaped: state === 'taped', mended: right, taped, left: queue.length - right - taped })}
          paint={paint}
          onLeave={close}
          onPoint={isShut ? open : drag}
          onDrag={drag}
        />
      )}
      saying={saying}
      longest={LONGEST}
      style={style}
      isCalm={isCalm}
      onClose={close}
      onKeyDown={onKeyDown}
      foot={isShut
        ? <button type="button" className="btn btn-primary flex-1" onClick={open}>Open the bag</button>
        : isSettled
          ? <button type="button" className="btn btn-primary flex-1" onClick={next}>{index === queue.length - 1 ? 'That’s all of them' : 'Next, please'}</button>
          : (
              <>
                <button type="button" id="lf-way-turn" className="btn btn-outline flex-1 px-1" data-main={picked === 'turn' || undefined} data-picked={picked === 'turn' || undefined} onClick={turnOver}>Turn it over</button>
                <button type="button" id="lf-way-look" className="btn btn-outline flex-1 px-1" data-main={picked === 'look' || undefined} data-picked={picked === 'look' || undefined} onClick={lookCloser}>Look closer</button>
              </>
            )}
    >
      <RoomFor className="lf-asked" longest={LONGEST_ASKED}><p role="status">{isShut ? '' : isSettled ? remarkWords(save, tickets, index) : broke === null ? WHAT_BROKE : nextWords(thing, broke)}</p></RoomFor>
      <div data-arrows className="grid [&>*]:[grid-area:1/1]">
        {/* Kept there to hold the room open, so that the picture never changes size. */}
        <div className="invisible" aria-hidden="true" inert><Plastics isOnlyRoom picked={null} onChoose={() => {}} /></div>
        {!isShut && broke === null && <Breaks picked={picked as BreakId | null} onChoose={sayBroke} />}
        {broke !== null && !isSettled && <Plastics picked={picked as PlasticId | null} onChoose={sayPlastic} />}
        {(isShut || isSettled) && (
          <div className="flex flex-col justify-center gap-1 text-center">
            {broke !== null && plastic !== null && <p className="text-xl">{readWords(thing, { broke, plastic })}</p>}
            <p>{`${right} mended, ${taped} taped, ${queue.length - right - taped} to go`}</p>
          </div>
        )}
      </div>
    </MatPage>
  )
}

/** How it would have gone if everybody went home now. */
function cameTo(tickets: readonly Ticket[]) {
  const right = tickets.filter(ticket => ticket === 'right').length
  return { went: howItWent(right), place: right }
}
