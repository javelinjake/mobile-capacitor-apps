import type { eggGame } from '@ld/little-fixing-core'
import type { KeyboardEvent } from 'react'
import type { ArtPoint, ArtSize } from '../BigDayPicture'
import type { BigDayPageProps } from '../page-props'
import { eggGame as game } from '@ld/little-fixing-core'
import { useRef, useState } from 'react'
import { MatPage } from '@/components/MatPage'
import { RoomFor } from '@/components/RoomFor'
import { haptics } from '@/lib/feedback'
import { sound } from '@/lib/sound'
import { eggUrl } from '@/world/art/big-days/egg-hunt/eggs'
import { BigDayPicture } from '../BigDayPicture'
import { useFrames } from '../use-frames'
import { useKeptFocus } from '../use-kept-focus'
import { useSprings } from '../use-springs'
import { cornerIn, createStreetPainter, middleOf } from './street'
import { aboutEgg, ASKED, countWords, eggName, forThisOne, hereAlready, LAST_YEARS, LONGEST, LONGEST_SMALL, pictureWords, placeWords, putWords, READY, sortOf, START, thinksWords, TITLE, whereTheyLook } from './words'

type HiddenEgg = eggGame.HiddenEgg
type EggKind = eggGame.EggKind

/** How near a finger has to come down to somewhere for it to be meant for there. */
const NEAR = 17
const ALL = game.PLACES.map(({ id }) => id)
/** Stopping before all twelve are out, and having one back once they are. */
type Way = 'enough' | 'back'

/** The first half: twelve eggs, thirty places, and three people with their backs to you. */
export function Hiding({ save, brought, style, isCalm, soFar, leave, old, begun, letThemLook }: BigDayPageProps & {
  /** In already, and then all three of them have told you where they would look. */
  begun: readonly HiddenEgg[]
  old: HiddenEgg | null
  letThemLook: (hidden: readonly HiddenEgg[]) => void
}) {
  const [box] = useState(() => game.boxOf(brought))
  const [seekers] = useState(() => game.seekersFor(save))
  const kinds = game.KINDS.filter(kind => box[kind])
  /** How many of the three have told you what they think. Nothing is hidden until all of them have. */
  const [heard, setHeard] = useState(begun.length > 0 ? seekers.length + 1 : 0)
  const [hidden, setHidden] = useState(begun)
  const [here, setHere] = useState(ALL[0]!)
  const [picked, setPicked] = useState<EggKind>(kinds[0]!)
  /** Said once, about whatever has just been done. Going anywhere puts the words for the place back. */
  const [said, setSaid] = useState<string | null>(null)
  /** The arrows have come to one of the two small buttons past the eggs. Doing anything else is leaving it. */
  const [way, setWay] = useState<Way | null>(null)
  const clock = useRef(0)
  const [, setFrame] = useState(0)

  const isListening = heard <= seekers.length
  const leftOf = (kind: EggKind, among = hidden) => (box[kind] ?? 0) - among.filter(egg => egg.kind === kind).length
  const inHand = leftOf(picked) > 0 ? picked : kinds.find(kind => leftOf(kind) > 0) ?? null
  const egg = hidden.find(({ place }) => place === here)
  const isOlds = old?.place === here
  const free = ALL.filter(id => id !== old?.place && !hidden.some(({ place }) => place === id))

  const isEnough = hidden.length > 0 && hidden.length < game.EGGS
  // With all twelve out the big button is for letting them look, and somebody may still have thought of somewhere better.
  const isBack = !inHand && Boolean(egg)
  const ways: Way[] = [...isEnough ? ['enough' as const] : [], ...isBack ? ['back' as const] : []]
  const wayTo = (id: Way) => ({ 'id': `lf-way-${id}`, 'data-main': way === id || undefined, 'data-picked': way === id || undefined })

  useKeptFocus()
  const { room } = game.placeOf(here)
  const springs = useSprings(middleOf(here), isCalm)
  // The egg in your hand comes and goes a little, so that nobody thinks it is there already.
  useFrames(!isCalm && !isListening, (seconds) => {
    clock.current += seconds
    setFrame(frame => frame + 1)
  })

  function go(to: string) {
    if (game.placeOf(to).room !== room) {
      springs.put('x', middleOf(to).x)
      springs.put('y', middleOf(to).y)
    }
    setHere(to)
    setSaid(null)
    setWay(null)
    sound.play('egg-step')
    haptics.tick('light')
  }
  const step = (by: 1 | -1) => go(ALL.at((ALL.indexOf(here) + by) % ALL.length)!)
  /** The next one along with nothing in it. */
  const goOn = () => go(ALL.slice(ALL.indexOf(here) + 1).concat(ALL).find(id => free.includes(id))!)

  function put(next: readonly HiddenEgg[]) {
    setHidden(next)
    setWay(null)
    soFar(game.howItWent(game.hunt(save, next, old)), { bookmark: game.asBookmark(next, old) })
  }

  function hide() {
    if (!inHand)
      return
    const next = [...hidden, { place: here, kind: inHand }]
    put(next)
    setSaid(putWords(here))
    sound.play(inHand === 'bouncy' ? 'egg-bounce' : 'egg-hide')
    haptics.tick('medium')
  }

  function takeBack() {
    setPicked(egg!.kind)
    put(hidden.filter(({ place }) => place !== here))
    setSaid(null)
    sound.play('egg-back')
    haptics.tick('light')
  }

  function pick(kind: EggKind) {
    setPicked(kind)
    setWay(null)
    setSaid(aboutEgg(kind))
    sound.play('egg-step')
    haptics.tick('light')
  }

  /** A finger on the street: to somewhere else, or, where you are already, to put one there. */
  function point({ x, y }: ArtPoint, size: ArtSize) {
    if (isListening)
      return
    const corner = cornerIn(room, springs.at, size)
    const [nearest] = game.PLACES.filter(place => place.room === room)
      .map(({ id }) => ({ id, away: Math.hypot(middleOf(id).x - corner.x - x, middleOf(id).y - corner.y - y) }))
      .toSorted((one, other) => one.away - other.away)
    if (nearest!.away > NEAR)
      return
    if (nearest!.id !== here)
      return go(nearest!.id)
    if (!egg && !isOlds)
      hide()
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (isListening || !event.key.startsWith('Arrow'))
      return
    event.preventDefault()
    const focus = (id: Way | 'main') => event.currentTarget.querySelector<HTMLElement>(`#lf-way-${id}`)?.focus()
    // Going on from a small button takes the keyboard off it, or Enter would still press it.
    if (way)
      focus('main')
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight')
      return step(event.key === 'ArrowLeft' ? -1 : 1)
    // The eggs there are any of, and then whichever of the small buttons is there.
    const some = [...kinds.filter(kind => leftOf(kind) > 0), ...ways]
    const from = some.indexOf(way ?? inHand!)
    const next = some.at(event.key === 'ArrowUp' ? Math.max(from, 0) - 1 : (from + 1) % some.length)
    if (!next || next === (way ?? inHand))
      return
    if (next !== 'enough' && next !== 'back')
      return pick(next)
    setWay(next)
    haptics.tick('light')
    focus(next)
  }

  const painter = useRef<ReturnType<typeof createStreetPainter> | null>(null)
  const { x, y } = springs.at
  const paint = (brush: CanvasRenderingContext2D, size: ArtSize) => {
    painter.current ??= createStreetPainter(save)
    painter.current(brush, size, {
      // Until you have heard all three, the picture is of the three of them.
      room: isListening ? 'street' : room,
      at: isListening ? { x: 200, y: 262 } : { x, y },
      eggs: old ? [...hidden, old] : hidden,
      here: isListening ? null : here,
      inHand,
      free: isListening ? [] : free,
      looking: null,
      won: null,
    }, { now: clock.current, isCalm })
  }

  const speaking = seekers[heard - 1]
  const saying = isListening
    ? heard === 0 ? START : thinksWords(speaking!)
    : said ?? (isOlds ? LAST_YEARS : egg ? hereAlready(egg) : inHand ? placeWords({ place: here, kind: inHand }) : READY)
  const isPut = Boolean(egg && said)

  return (
    <MatPage
      title={TITLE}
      picture={(
        <BigDayPicture
          label={isListening ? 'The high street, by the railings. Marta’s in charge of a rug and a basket of eggs, and three people have their backs to you.' : pictureWords(here, isOlds ? LAST_YEARS : egg ? hereAlready(egg) : null, hidden.length)}
          paint={paint}
          onLeave={leave}
          onPoint={point}
        />
      )}
      saying={saying}
      longest={LONGEST}
      style={style}
      isCalm={isCalm}
      onClose={leave}
      onKeyDown={onKeyDown}
      foot={foot()}
    >
      <RoomFor className="lf-asked" longest={LONGEST_SMALL}><p>{isListening ? heard === 0 ? '' : ASKED.replace('Marta: ', '') : isOlds || egg ? whereTheyLook(seekers) : inHand && said === aboutEgg(inHand) ? forThisOne({ place: here, kind: inHand }, seekers) : sortOf(here, seekers)}</p></RoomFor>
      {!isListening && (
        <div data-arrows className="lf-eggs">
          {kinds.map(kind => (
            <button
              key={kind}
              type="button"
              className="lf-way"
              aria-label={`${eggName(kind)}, ${leftOf(kind)} left`}
              aria-pressed={kind === inHand}
              data-picked={(kind === inHand && !way) || undefined}
              disabled={leftOf(kind) === 0}
              onClick={() => pick(kind)}
            >
              <img src={eggUrl(kind)} alt="" width={21} height={24} />
              {leftOf(kind)}
            </button>
          ))}
          {isEnough && <button type="button" {...wayTo('enough')} className="lf-way" onClick={() => letThemLook(hidden)}>That’ll do</button>}
          {isBack && <button type="button" {...wayTo('back')} className="lf-way" onClick={takeBack}>Take it back</button>}
        </div>
      )}
      {!isListening && <p className="text-center">{countWords(hidden.length)}</p>}
    </MatPage>
  )

  function foot() {
    if (isListening)
      return <button type="button" className="btn btn-primary flex-1" onClick={() => setHeard(heard + 1)}>{heard === 0 ? 'Who’s looking?' : heard < seekers.length ? 'And the next one?' : 'Start hiding'}</button>
    return (
      <>
        <button type="button" className="btn btn-outline px-3" aria-label="The place before" onClick={() => step(-1)}>◀</button>
        {main()}
        <button type="button" className="btn btn-outline px-3" aria-label="The next place" onClick={() => step(1)}>▶</button>
      </>
    )
  }

  function main() {
    const [words, press] = !inHand
      ? ['Let them look', () => letThemLook(hidden)] as const
      : isPut || isOlds ? ['And another', goOn] as const : egg ? ['Take it back', takeBack] as const : ['Hide one here', hide] as const
    return <button type="button" id="lf-way-main" className={`btn flex-1 px-1 ${way ? 'btn-outline' : 'btn-primary'}`} onClick={press}>{words}</button>
  }
}
