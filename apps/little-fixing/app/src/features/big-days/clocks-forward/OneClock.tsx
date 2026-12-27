import type { clocksGame } from '@ld/little-fixing-core'
import type { KeyboardEvent } from 'react'
import type { ArtPoint, ArtSize } from '../BigDayPicture'
import type { BigDayPageProps } from '../page-props'
import type { Moving } from '@/world/art/big-days/clocks-forward/parts'
import { clocksGame as game, putOnThisYear } from '@ld/little-fixing-core'
import { useCallback, useState } from 'react'
import { MatPage } from '@/components/MatPage'
import { RoomFor } from '@/components/RoomFor'
import { haptics } from '@/lib/feedback'
import { sound } from '@/lib/sound'
import { middleOf, paintBehind, paintLookers } from '@/world/art/big-days/clocks-forward/behind'
import { CLOSE_UPS } from '@/world/art/big-days/clocks-forward/close-ups'
import { BigDayPicture } from '../BigDayPicture'
import { stepThrough } from '../step-through'
import { useFrames } from '../use-frames'
import { useKeptFocus } from '../use-kept-focus'
import { useSprings } from '../use-springs'
import { finishClocks } from './finish'
import { soundOf } from './sounds'
import { clockSays, clueWords, countWords, JUST_REMEMBERED, LONGEST_CLUE, longestAt, moveWords, pictureWords, TITLE } from './words'

type Toy = clocksGame.Toy

/** Seconds that a clock goes on moving for once it has been touched, and between one “cuckoo” and the next. */
const [MOVES_FOR, CUCKOO_EVERY] = [0.7, 0.62]
const WAVE_FOR = 1.4

/** Where each thing on it that moves is going, by the clock. The four alarm clocks are the only one with four. */
function movingTo({ id, parts, isOn }: Toy): Record<Exclude<Moving, 'jump'>, number> {
  const [first = 0, second = 0, third = 0, fourth = 0] = parts
  const one: Partial<Record<clocksGame.AnyClockId, number>> = {
    cafe: isOn ? 0 : first,
    allotments: isOn ? 1 : 0,
    works: 0,
    arcade: isOn ? 1 : 0,
    harbour: isOn ? game.WAVES : first,
  }
  return { one: one[id] ?? first, two: second, three: third, four: fourth }
}

/** One clock, close to. A few buttons, nothing in a hurry, and a wrong one only ever gets a laugh. */
export function OneClock({ id, ...props }: BigDayPageProps & { id: clocksGame.AnyClockId }) {
  const { save, brought, style, isCalm, soFar, leave } = props
  const [minute] = useState(save.minute)
  const [toy, setToy] = useState<Toy>(() => game.startToy(save, id))
  const [picked, setPicked] = useState<string | null>(null)
  /** Seconds since it was last touched, for as long as anything is still moving because of it. */
  const [since, setSince] = useState<number | null>(null)
  const finish = () => finishClocks(props)

  const put = putOnThisYear(save)
  const cuckoos = id === 'cafe' && toy.says === 'stops' ? game.cuckoosAt(minute) : 0
  const lasts = cuckoos > 0 ? cuckoos * CUCKOO_EVERY : id === 'harbour' ? WAVE_FOR : MOVES_FOR
  const { moves, isOn } = toy
  const only = moves.length === 1 ? moves[0]! : null
  const main = moves.includes(picked ?? '') ? picked : moves[0]
  const isAll = isOn && game.stillToFind(save, put).length === 0

  useKeptFocus()
  const springs = useSprings(movingTo(toy), isCalm)
  useFrames(since !== null, (seconds) => {
    const [before, after] = [since!, since! + seconds]
    if (cuckoos > 0 && Math.floor(before / CUCKOO_EVERY) < Math.floor(after / CUCKOO_EVERY) && after < lasts)
      sound.play('clock-cuckoo')
    setSince(after < lasts ? after : null)
  })

  function press(move: string) {
    const after = game.pressed(toy, move)
    if (after === toy)
      return
    setToy(after)
    setPicked(null)
    setSince(isCalm ? null : 0)
    const heard = after.says === 'stops' ? 'clock-cuckoo' : soundOf(after)
    if (heard)
      sound.play(heard)
    haptics.tick(after.isOn ? 'medium' : 'light')
    // One that has been put wrong is put back for you, and you see it go.
    if (after.says === 'early' || after.says === 'two-out')
      springs.put('one', after.says === 'early' ? 1 : -1)
    if (after.isOn) {
      const how = game.withOneOn(save, id)
      const put = how.answer?.split(',') ?? []
      // The one down the line is not on the list, so nothing is over while there is still that.
      soFar(how, game.stillToFind(save, put).length === 0 && !game.hasOneOver(save, put) ? { isOver: true } : {})
    }
  }

  /** Only what is short enough to go three across on the smallest phone in large words. A snowflake is not. */
  const isThreeAcross = id === 'post-office'

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    const across = isThreeAcross ? 3 : 2
    const rows = [moves.slice(0, across), moves.slice(across)].filter(row => row.length > 0)
    const way = only || isOn ? null : stepThrough(rows, picked ?? moves[0]!, event.key)
    if (!way)
      return
    event.preventDefault()
    setPicked(way)
    haptics.tick('light')
    event.currentTarget.querySelector<HTMLElement>(`#lf-way-${way}`)?.focus()
  }

  /** A finger on the clock itself. */
  function point({ x, y }: ArtPoint, size: ArtSize) {
    const middle = middleOf(id, size)
    const spots = CLOSE_UPS[id].spots?.(toy) ?? []
    const spot = spots.find(one => x >= middle.x + one.x && x < middle.x + one.x + one.width && y >= middle.y + one.y && y < middle.y + one.y + one.height)
    if (spot ?? only)
      press(spot?.move ?? only!)
  }

  const { one, two, three, four } = springs.at
  const left = since === null ? 0 : 1 - since / lasts
  const jump = cuckoos > 0 ? since !== null && since % CUCKOO_EVERY < CUCKOO_EVERY * 0.6 ? 1 : 0 : id === 'harbour' ? Math.sin(left * Math.PI) : left
  const paint = useCallback((brush: CanvasRenderingContext2D, size: ArtSize) => {
    const { x, y } = middleOf(id, size)
    paintBehind(brush, id, size.width, size.height)
    CLOSE_UPS[id].paint(brush, x, y, { toy, minute, at: { one, two, three, four, jump }, isYours: brought !== null })
    paintLookers(brush, id, size.width, size.height, { hop: toy.isOn ? Math.abs(Math.sin(jump * Math.PI * 2)) : 0, wave: toy.isOn ? 0 : jump })
  }, [id, toy, minute, one, two, three, four, jump, brought])

  const close = isAll && !game.hasOneOver(save, put) ? finish : leave
  const clue = isOn ? clueWords(save, put) : null

  return (
    <MatPage
      title={TITLE}
      picture={<BigDayPicture label={pictureWords(toy, minute)} paint={paint} onLeave={close} onPoint={point} />}
      saying={clockSays(toy, minute)}
      longest={longestAt(toy, minute)}
      style={style}
      isCalm={isCalm}
      onClose={close}
      onKeyDown={onKeyDown}
      foot={foot()}
    >
      {!isOn && !only
        ? (
            <div data-arrows className={`lf-ways ${isThreeAcross ? 'lf-ways-three' : ''} min-h-24 content-start`}>
              {moves.map(move => (
                <button
                  key={move}
                  id={`lf-way-${move}`}
                  type="button"
                  className="lf-way justify-center text-center last:odd:col-span-full in-[.lf-ways-three]:last:odd:col-span-1"
                  data-main={move === main || undefined}
                  data-picked={move === picked || undefined}
                  aria-pressed={id === 'flats' ? toy.parts[moves.indexOf(move)] === 1 : undefined}
                  onClick={() => press(move)}
                >
                  {moveWords(toy, move, minute)}
                </button>
              ))}
            </div>
          )
        : (
            <RoomFor className="lf-asked min-h-24" longest={`${countWords(save, [])} ${JUST_REMEMBERED} ${LONGEST_CLUE}`}>
              <p>{`${countWords(save, put)} ${clue ? `${JUST_REMEMBERED} ${clue}` : ''}`}</p>
            </RoomFor>
          )}
    </MatPage>
  )

  function foot() {
    if (isAll && !clue)
      return <button type="button" className="btn btn-primary flex-1" onClick={finish}>That’s all of them</button>
    if (isAll) {
      return (
        <>
          <button type="button" className="btn btn-outline flex-1 px-1" onClick={finish}>That’ll do</button>
          <button type="button" className="btn btn-primary flex-1 px-1" onClick={leave}>One more</button>
        </>
      )
    }
    if (isOn)
      return <button type="button" className="btn btn-primary flex-1" onClick={leave}>On to the next one</button>
    if (only)
      return <button type="button" className="btn btn-primary flex-1" onClick={() => press(only)}>{moveWords(toy, only, minute)}</button>
    return <button type="button" className="btn btn-outline flex-1" onClick={leave}>Leave it for now</button>
  }
}
