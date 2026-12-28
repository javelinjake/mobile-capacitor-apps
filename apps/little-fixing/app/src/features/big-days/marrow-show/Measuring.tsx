import type { Grower, Helper, marrowGame, Save } from '@ld/little-fixing-core'
import type { CSSProperties, KeyboardEvent } from 'react'
import type { ArtSize } from '../BigDayPicture'
import { marrowGame as game, growers, joyceSays, lastYearWords, markWords, measuredWords, startWords } from '@ld/little-fixing-core'
import { useCallback, useRef, useState } from 'react'
import { MatPage } from '@/components/MatPage'
import { haptics } from '@/lib/feedback'
import { sound } from '@/lib/sound'
import { createCloseUpPainter, planCloseUp } from '@/world/art/big-days/marrow-show/close-up'
import { BigDayPicture } from '../BigDayPicture'
import { stepThrough } from '../step-through'
import { useFrames } from '../use-frames'
import { useKeptFocus } from '../use-kept-focus'
import { useCallipers } from './use-callipers'
import { AFTER, ASK_JOYCE, BEFORE, closeUpPicture, JOYCE, LONGEST, MARK_IT, MARKED, MEASURE_IT, MEASURE_NAMES, NEXT_ONE, NOT_YET, QUESTION_MARK, said, THE_ROSETTES, TITLE } from './words'

const { MEASURES } = game
const [MARK, ASK, ROSETTES] = ['mark', 'ask', 'rosettes'] as const
const ROWS = [MEASURES, [MARK, ASK, ROSETTES]]

/**
 * One marrow at a time, close to. The arrows walk along the table, and down is to what is under the picture: the three
 * numbers, and then your pencil. A always has the next sensible thing to do, until the arrows have picked something else.
 */
export function Measuring({ save, show, notebook, at, lastYear, hasLongJaws, style, isCalm, walk, write, toTheRosettes, leave }: {
  save: Save
  show: marrowGame.Show
  notebook: marrowGame.Notebook
  at: number
  lastYear: ReturnType<typeof game.remembered>
  hasLongJaws: boolean
  style: CSSProperties
  isCalm: boolean
  walk: (at: number) => void
  write: (notebook: marrowGame.Notebook) => void
  toTheRosettes: () => void
  leave: () => void
}) {
  const { done, marked } = notebook
  const { who, sizes } = show[at]!
  const has = done[at]!
  const left = MEASURES.filter(measure => !has.includes(measure))
  const isMarked = marked.includes(at)
  const [saying, setSaying] = useState(() => said(firstWords(show, notebook, lastYear)))
  const [asked, setAsked] = useState(0)
  const [picked, setPicked] = useState<string | null>(null)
  const [clock, setClock] = useState(0)
  useKeptFocus()
  useFrames(!isCalm, seconds => setClock(clock + seconds))

  const known = useRef(notebook)
  const callipers = useCallipers(isCalm, (measure, isLast) => {
    const before = known.current
    const has = before.done[at]!
    known.current = { ...before, done: has.includes(measure) ? before.done : before.done.with(at, [...has, measure]) }
    write(known.current)
    const isAll = known.current.done[at]!.length === MEASURES.length
    // She has just done the sum, so the next thing to ask her is something else.
    if (isLast && isAll)
      setAsked(1)
    if (isLast)
      setSaying(said(isAll && !has.includes(measure) ? joyceSays.sums(game.oughtToBe(sizes)) : measuredWords[measure](sizes[measure])))
  })
  const { on, isBusy } = callipers

  function go(to: number) {
    if (to < 0 || to >= show.length)
      return
    callipers.putAway()
    setAsked(0)
    walk(to)
    setSaying(said(growers[show[to]!.who as Grower].says))
    haptics.tick('light')
    sound.play('marrow-step')
  }

  function mark() {
    known.current = { ...known.current, marked: isMarked ? marked.filter(one => one !== at) : [...marked, at].toSorted((one, other) => one - other) }
    write(known.current)
    setSaying(said(isMarked ? markWords.off : markWords.on))
    haptics.tick('light')
    sound.play('marrow-pencil')
  }

  function ask() {
    // She will do the sum again, for one you have all of, and it is the first thing she thinks you came for.
    const has = left.length === 0 ? [joyceSays.sums(game.oughtToBe(sizes)), ...JOYCE] : JOYCE
    setSaying(said(has[asked % has.length]!))
    setAsked(asked + 1)
    haptics.tick('light')
  }

  /** The next one along with a number missing, or nowhere. */
  const next = show.map((_, along) => (at + 1 + along) % show.length).find(along => done[along]!.length < MEASURES.length)
  function onward() {
    if (left.length > 0)
      return isBusy ? undefined : callipers.start(left)
    return next === undefined ? toTheRosettes() : go(next)
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (!event.key.startsWith('Arrow'))
      return
    event.preventDefault()
    const along = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
    if (picked === null && along)
      return go(at + along)
    // Up off the top row is back to walking along the table.
    const isOff = event.key === 'ArrowUp' && (picked === null || (MEASURES as readonly string[]).includes(picked))
    const way = isOff ? null : stepThrough(ROWS, picked, event.key) ?? picked
    setPicked(way)
    const box = event.currentTarget
    const button = way && box.querySelector<HTMLElement>(`[data-way="${way}"]`)
    ;(button || box).focus({ preventScroll: true })
  }

  const painter = useRef<{ size: ArtSize, paint: ReturnType<typeof createCloseUpPainter> } | null>(null)
  const paint = useCallback((brush: CanvasRenderingContext2D, size: ArtSize) => {
    if (painter.current?.size.width !== size.width || painter.current.size.height !== size.height)
      painter.current = { size, paint: createCloseUpPainter(planCloseUp(size.width, size.height), save, hasLongJaws) }
    painter.current!.paint(brush, { show, at, on, isDone: done.map(one => one.length === MEASURES.length), marked, clock })
    // The save changes as you go, and nothing in the picture is drawn from what changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, at, on?.measure, on?.shut, done, marked, clock, hasLongJaws])

  const way = (id: string) => ({ 'data-way': id, 'data-main': picked === id || undefined, 'data-picked': picked === id || undefined })
  return (
    <MatPage
      title={TITLE}
      picture={<BigDayPicture label={closeUpPicture(show, at, has, isMarked)} paint={paint} onLeave={leave} />}
      saying={saying}
      longest={LONGEST}
      style={style}
      isCalm={isCalm}
      onClose={leave}
      onKeyDown={onKeyDown}
      foot={(
        <>
          <button type="button" aria-label={BEFORE} aria-disabled={at === 0 || undefined} className="lf-turn" data-haptics="none" onClick={() => go(at - 1)}>◀</button>
          <button type="button" className={`btn ${picked === null ? 'btn-primary' : 'btn-outline'} flex-1 px-1`} data-haptics="none" onClick={onward}>
            {left.length > 0 ? MEASURE_IT : next === undefined ? THE_ROSETTES : NEXT_ONE}
          </button>
          <button type="button" aria-label={AFTER} aria-disabled={at === show.length - 1 || undefined} className="lf-turn" data-haptics="none" onClick={() => go(at + 1)}>▶</button>
        </>
      )}
    >
      <div data-arrows className="lf-ways lf-ways-three">
        {MEASURES.map(measure => (
          <button key={measure} type="button" className={`lf-way ${on?.measure === measure ? 'lf-chosen' : ''}`} data-haptics="none" {...way(measure)} onClick={() => callipers.start([measure])}>
            <span className="text-sm leading-[1rem]">{MEASURE_NAMES[measure]}</span>
            <span>{has.includes(measure) ? sizes[measure] : NOT_YET}</span>
          </button>
        ))}
        <button type="button" aria-pressed={isMarked} aria-label={`${isMarked ? MARKED : MARK_IT}. ${QUESTION_MARK} by ${who}’s`} className={`lf-way ${isMarked ? 'lf-chosen' : ''}`} data-haptics="none" {...way(MARK)} onClick={mark}>
          <span>?</span>
          <span className="text-sm leading-[1rem]">{isMarked ? MARKED : MARK_IT}</span>
        </button>
        <button type="button" className="lf-way text-sm" {...way(ASK)} onClick={ask}>{ASK_JOYCE}</button>
        <button type="button" className="lf-way text-sm" {...way(ROSETTES)} onClick={toTheRosettes}>{THE_ROSETTES}</button>
      </div>
    </MatPage>
  )
}

/** Whoever you found out last year, and has another one on the table, gets to you first. Any other time it is only a very ordinary sky. */
function firstWords(show: marrowGame.Show, { done }: marrowGame.Notebook, lastYear: ReturnType<typeof game.remembered>) {
  const helper = lastYear?.who.find(who => show.some(marrow => marrow.who === who))
  return helper && done.every(one => one.length === 0) ? lastYearWords[helper as Helper][lastYear!.said ? 'said' : 'quiet'] : startWords
}
