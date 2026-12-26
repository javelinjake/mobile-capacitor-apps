import type { Save, Who } from '@ld/little-fixing-core'
import type { KeyboardEvent } from 'react'
import type { ArtSize } from '../BigDayPicture'
import type { BigDayPageProps } from '../page-props'
import type { RowPlan } from '@/world/art/big-days/long-table/plan'
import { bigDayDice, halfDone, longTableGame, village, whoIsIn } from '@ld/little-fixing-core'
import { useCallback, useMemo, useRef, useState } from 'react'
import { MatPage } from '@/components/MatPage'
import { RoomFor } from '@/components/RoomFor'
import { haptics } from '@/lib/feedback'
import { sound } from '@/lib/sound'
import { knockAt } from '@/lib/sound/small-long-table'
import { planRow, tableAt } from '@/world/art/big-days/long-table/plan'
import { createRowPainter } from '@/world/art/big-days/long-table/row'
import { BigDayPicture } from '../BigDayPicture'
import { useKeptFocus } from '../use-kept-focus'
import { useRow } from './use-row'
import { AS_YOU_LEFT_IT, atTable, LONGEST, LONGEST_REMARK, marbleWords, NO_MORE_HERE, NO_MORE_RINGS, pictureWords, pouredWords, POURING, remarkWords, ringsWords, ROLLING, START, TITLE } from './words'

const { addRing, asBookmark, fromBookmark, gullAt, isLevel, longTableFor, MOST_UNDER_ONE, NO_RINGS, pour, ringsLeft, takeRing, topsOf } = longTableGame

/** Behind the tables, somewhere else every year, besides Mags, who has the jug, and Kit, who is behind the one the flag is on. */
const SEATS: Who[] = ['Noor', 'Dov', 'Joyce', 'Len', 'Sunita', 'Fitz', 'Bex', 'Mrs Lall']

/**
 * The Long Table: eight tables on a quay that slopes, twelve rings to go under them, a marble that knows, and a jug of gravy
 * that will find out. Nothing here is against the clock, and "Close enough" is always there.
 */
export function LongTablePage({ save, brought, style, isCalm, soFar, done, leave }: BigDayPageProps) {
  const [row] = useState(() => longTableFor(save))
  const [here] = useState(() => whoIsIn(village, save, 'harbour').map(({ who }) => who))
  const [guests] = useState(() => seated(save, row.bet, here))
  const [rings, setRings] = useState(() => fromBookmark(halfDone(save, 'long-table')?.bookmark))
  const [at, setAt] = useState(0)
  const [saying, setSaying] = useState(rings === NO_RINGS ? START : AS_YOU_LEFT_IT)
  const [isPoured, setPoured] = useState(false)
  const [isOver, setOver] = useState(false)
  const tops = useMemo(() => topsOf(row, rings), [row, rings])
  const isAllLevel = isLevel(tops)
  const poured = useMemo(() => pour(tops), [tops])
  useKeptFocus()

  const jugAt = isPoured ? poured.at + (poured.isOver ? 0.7 : isAllLevel ? 0.25 : 0.3) : null
  // Once it is level there is nothing in it for him, and he goes off the end of the row.
  const moves = useRow(tops, gullAt(tops) ?? tops.length + 1, jugAt, isCalm, {
    marbleStopped: (from, stopped) => setSaying(marbleWords(from, stopped, isAllLevel, guests)),
    jugStopped: () => arrived(),
  }, isAllLevel)

  function arrived() {
    setOver(true)
    setSaying(pouredWords(poured, isAllLevel, guests, row.bet))
    haptics.tick(isAllLevel ? 'medium' : 'light')
    sound.play(isAllLevel ? 'cheer' : 'gravy-over')
  }

  function go(to: number) {
    if (isPoured || to < 0 || to >= tops.length)
      return
    setAt(to)
    setSaying(atTable(row, rings, to))
    haptics.tick('light')
    sound.play(knockAt(tops[to]!))
  }

  function change(after: longTableGame.RingsUnder, whyNot: string) {
    if (isPoured)
      return
    if (after === rings)
      return setSaying(whyNot)
    setRings(after)
    setSaying(atTable(row, after, at))
    haptics.tick('light')
    sound.play(knockAt(topsOf(row, after)[at]!))
    moves.jolt()
    // Off you go now, and Mags sees to the rest.
    soFar({ went: 'left' }, { bookmark: asBookmark(after) })
  }
  const add = () => change(addRing(rings, at), ringsLeft(rings) === 0 ? NO_MORE_RINGS : NO_MORE_HERE)
  const take = () => change(takeRing(rings, at), atTable(row, rings, at))

  function roll() {
    if (isPoured)
      return
    setSaying(ROLLING)
    sound.play('marble')
    moves.roll(at)
  }

  /** Once it has been poured it has been poured. */
  const how = isAllLevel ? { went: 'gravy' } : { went: 'spilt', place: poured.at + 1, answer: poured.at === row.bet && !poured.isOver ? 'kit' : 'nobody' }
  function pourIt() {
    soFar(how, { isOver: true })
    setPoured(true)
    setSaying(POURING)
    sound.play('gravy-jug')
    if (isCalm)
      arrived()
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    const moveTo = { ArrowLeft: () => go(at - 1), ArrowRight: () => go(at + 1), ArrowUp: add, ArrowDown: take }[event.key]
    if (!moveTo)
      return
    event.preventDefault()
    moveTo()
  }

  const planFor = useRef<{ size: ArtSize, plan: RowPlan, paint: ReturnType<typeof createRowPainter> } | null>(null)
  const { tops: shownTops, jelly, marble, gull, jug, cheering } = moves
  const paint = useCallback((brush: CanvasRenderingContext2D, size: ArtSize) => {
    if (planFor.current?.size.width !== size.width || planFor.current.size.height !== size.height) {
      const plan = planRow(size.width, size.height, row.falls)
      planFor.current = { size, plan, paint: createRowPainter(plan, save, row, guests, brought ? 'yours' : 'dovs') }
    }
    planFor.current!.paint(brush, { tops: shownTops, rings, at, marble, gull, jug: { along: jug, isDown: isOver && !isAllLevel, isOver: isOver && poured.isOver }, jelly, cheering })
    // The save changes as you go, and nothing in the picture is drawn from what changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [row, guests, brought, shownTops, rings, at, marble, gull.along, gull.up, jug, isOver, isAllLevel, poured, jelly, cheering])

  const close = isPoured ? () => done(how) : leave

  return (
    <MatPage
      title={TITLE}
      picture={(
        <BigDayPicture
          label={pictureWords(tops, rings, guests)}
          paint={paint}
          onLeave={close}
          onPoint={({ x }) => {
            const table = planFor.current && tableAt(planFor.current.plan, x)
            if (table !== null)
              go(table)
          }}
        />
      )}
      saying={saying}
      longest={LONGEST}
      style={style}
      isCalm={isCalm}
      onClose={close}
      onKeyDown={onKeyDown}
      foot={isPoured
        ? <button type="button" className="btn btn-primary flex-1" disabled={!isOver} onClick={close}>Sit down and eat</button>
        : (
            <>
              <button type="button" className="btn btn-outline flex-auto px-0.5" onClick={() => done({ went: 'mats' })}>Close enough</button>
              <button type="button" className="btn btn-outline flex-auto px-0.5" onClick={pourIt}>Pour the gravy</button>
            </>
          )}
    >
      <div className={`flex flex-col gap-2 ${isPoured ? 'invisible' : ''}`}>
        <div role="group" aria-label={`Table ${at + 1}`} data-arrows className="flex items-center gap-1.5">
          <Step label="The table to the left" sign="◀" isAtEnd={at === 0} onPress={() => go(at - 1)} />
          <Step label="Take a ring out" sign="−" isAtEnd={rings[at] === 0} onPress={take} />
          <p className="min-w-0 flex-1 text-center leading-none">
            <span className="block text-xl">{ringsWords(rings[at]!)}</span>
            <span className="block text-sm">{`${ringsLeft(rings)} left`}</span>
          </p>
          <Step label="Put a ring under" sign="+" isAtEnd={ringsLeft(rings) === 0 || rings[at] === MOST_UNDER_ONE} onPress={add} />
          <Step label="The table to the right" sign="▶" isAtEnd={at === tops.length - 1} onPress={() => go(at + 1)} />
        </div>
        <button type="button" className="btn btn-primary" data-main={!isPoured || undefined} onClick={roll}>Let the marble go</button>
        <RoomFor className="text-sm" longest={LONGEST_REMARK}><p role="status">{remarkWords(save, row, rings, here)}</p></RoomFor>
      </div>
    </MatPage>
  )
}

function Step({ label, sign, isAtEnd, onPress }: { label: string, sign: string, isAtEnd: boolean, onPress: () => void }) {
  return <button type="button" aria-label={label} aria-disabled={isAtEnd} data-haptics="none" className="lf-turn" onClick={onPress}>{sign}</button>
}

/** Who is behind each. Somebody who has not come is not drawn as if they had: that is somebody down for the day. */
function seated(save: Save, bet: number, here: readonly Who[]): (Who | null)[] {
  const others = bigDayDice(save, 'long-table', 'seats').shuffle(SEATS).filter(who => here.includes(who))
  return Array.from({ length: longTableGame.TABLES_IN_A_ROW }, (_, index) => {
    if (index === 0)
      return 'Mags'
    return index === bet ? 'Kit' : others.shift() ?? null
  })
}
