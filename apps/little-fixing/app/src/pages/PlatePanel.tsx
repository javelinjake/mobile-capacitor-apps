import type { PageProps } from '@/components/page-props'
import { everyBox, findItem, FOR_THE_STALL, looksOn, momentFor, plateMinutes, platesLaid, told, toSettleOn, village, whyNotPlate } from '@ld/little-fixing-core'
import { useEffect, useMemo, useRef, useState } from 'react'
import { MatPage } from '@/components/MatPage'
import { hoursInShort, hoursOnOneLine, namesFor } from '@/components/plate/names'
import { PlateBoard } from '@/components/plate/PlateBoard'
import { TO_SETTLE } from '@/components/plate/waits-for'
import { openBench } from '@/features/bench/open'
import { MoreToAdd } from '@/features/plate/MoreToAdd'
import { PlateTabs } from '@/features/plate/PlateTabs'
import { useSpread } from '@/features/plate/use-spread'
import { leftOf, LONGEST, sayingFor, whyNotStart } from '@/features/plate/words'
import { haptics } from '@/lib/feedback'
import { readyAt } from '@/lib/ready-at'
import { boxName } from '@/lib/several'
import { sound } from '@/lib/sound'
import { useCalm } from '@/lib/use-calm'

/**
 * Laying out plates by hand. A box has several things in it, a printer takes a plateful at once, and the plate takes as
 * long as the tallest thing on it. So it is worth turning things over, and nobody says so: the rail goes up and down with
 * the time on the end of it. Nothing has to be right. Whatever is on a plate prints just as well.
 */
export function PlatePanel({ page, shown: { save }, style, play }: PageProps<'plate'>) {
  const isCalm = useCalm()
  const box = everyBox(save).find(({ id }) => id === page.box) ?? null
  const spreading = useSpread(page, save, box)
  const { spread, plate, layings, says, inSight, fillIt } = spreading
  const [isAdding, setAdding] = useState(false)
  /** Nothing at the bench has to be done, however many things are on the plate. */
  const [isAsItIs, setAsItIs] = useState(page.isAsItIs === true)
  const { plastic, finish } = spread

  // The little tune is for getting there, however you did. It is not for having got there before the page opened.
  const wasNeat = useRef(says.isNeat)
  useEffect(() => {
    if (says.isNeat && !wasNeat.current) {
      sound.play('neat')
      haptics.buzz('success')
    }
    wasNeat.current = says.isNeat
  }, [says.isNeat])

  const things = useMemo(() => {
    const names = namesFor(spread.things.map(({ item }) => findItem(village, item).name))
    // In a finish they are all things to sell, and each looks as it will when it comes out.
    const looks = finish ? looksOn(save, { finish, things: inSight }) : null
    return inSight.map((thing, index) => ({ ...thing, item: looks?.[index] ?? thing.item, name: names[spread.things.indexOf(thing)]! }))
  }, [spread.things, inSight, finish, save])
  // What was dropped in for the stall goes away when it comes off, so it has no place to go back to.
  const places = useMemo(() => spread.things.filter(({ for: whoFor }) => whoFor !== FOR_THE_STALL).map(({ id, block }) => ({ id, block })), [spread.things])
  const takes = (tall: number) => {
    const minutes = plateMinutes(village, save, [{ block: [1, 1, tall] }], page.printer)
    return { inShort: hoursInShort(minutes), aloud: tall === 0 ? 'Nothing on the plate.' : `The plate takes ${told.howLong(minutes)}.` }
  }

  const [first] = layings
  const { printer } = page
  const reason = first && printer ? whyNotPlate(village, save, printer, first) : null
  const [toBench] = first && printer && !reason ? toSettleOn(village, save, first, printer, isAsItIs) : []
  const extras = [...spreading.else.repairs, ...spreading.else.forTheStall]
  const minutes = spreading.minutesFor(plate)
  // Its place stays when there is no more room, or everything else would shuffle along.
  const [hasMore, setHasMore] = useState(extras.length > 0)
  if (extras.length > 0 && !hasMore)
    setHasMore(true)

  function print() {
    if (toBench) {
      // This page stays underneath, as you left it, to come back to.
      play.open({ ...page, spread, isAsItIs })
      return openBench(play, { kind: 'bench', part: toBench.part, skill: toBench.skill, at: { printer: printer!, plastic, isShared: true } })
    }
    // The printer’s page is under this one, and it is finished with as well once something is on.
    if (printer)
      play.closePage()
    play.act(before => platesLaid(village, before, layings, printer))
  }

  if (isAdding) {
    return (
      <MoreToAdd
        save={save}
        plastic={plastic}
        {...spreading.else}
        style={style}
        onBack={() => setAdding(false)}
        onAdd={(thing) => {
          spreading.add(thing)
          setAdding(false)
        }}
        onFill={() => {
          spreading.fillTheGaps()
          setAdding(false)
        }}
      />
    )
  }

  const settles = toBench && says.left === 0 ? toBench.skill : null
  const saying = reason ? whyNotStart(village, save, reason, spread) : settles ? TO_SETTLE[settles] : sayingFor(says)
  // Told that it can be done quicker, you want another go at it. The gaps can be filled from the plus until then.
  const couldBeQuicker = box !== null && says.height > says.best
  // A first layer goes down as it starts, and there is no print without one. The rest of the bench can always be left.
  const canLeaveIt = settles !== null && momentFor(settles) !== 'starting'
  const [shortcut, pressShortcut] = says.left > 0
    ? ['Fill it for me', fillIt] as const
    : canLeaveIt
      ? ['Print it as it is', () => setAsItIs(true)] as const
      : spreading.else.forTheStall.length > 0 && !couldBeQuicker ? ['Fill the gaps', spreading.fillTheGaps] as const : ['Start again', spreading.startAgain] as const
  const hasTabs = spread.plates > 1 || (spreading.canHaveAnother && !says.hasRoom)
  return (
    <MatPage
      title={box ? boxName(box) : 'Your own plate'}
      beside={(
        <p className="shrink-0 text-2xl leading-none text-primary">
          <span aria-hidden="true" data-testid="takes">{minutes ? hoursOnOneLine(minutes) : 'Empty'}</span>
          <span className="sr-only">{minutes ? told.howLong(minutes) : 'Empty'}</span>
        </p>
      )}
      picture={(
        <PlateBoard
          // Each plate is a picture of its own, so nothing slides from one to another.
          key={plate}
          size={spread.size}
          madeIn={finish ?? plastic}
          things={things}
          places={places}
          takes={takes}
          isNeat={says.isNeat}
          isCalm={isCalm}
          onPut={(thing, { x, y }) => spreading.move({ do: 'put', thing, plate, x, y })}
          onTurn={thing => spreading.move({ do: 'turn', thing })}
          onLift={thing => spreading.move({ do: 'lift', thing })}
          hasMore={hasMore}
          onMore={extras.length > 0 ? () => setAdding(true) : undefined}
        />
      )}
      saying={saying}
      longest={LONGEST}
      style={style}
      isCalm={isCalm}
      onClose={play.closePage}
      foot={(
        <>
          {/* Close to their words, so that the largest are still on one line each on the smallest phone. */}
          <button type="button" className="btn btn-outline px-1.5" onClick={play.closePage}>Not now</button>
          <button type="button" className="btn btn-primary lf-go flex-1 px-0.5" disabled={!first} onClick={print}>
            <span>{toBench ? 'To the bench' : !printer || reason ? 'Leave it ready' : layings.length > 1 ? 'Print the first' : 'Print it'}</span>
            {' '}
            <span className="text-sm">{!first ? 'Nothing on yet' : printer && !reason ? `Ready at ${readyAt(save, plateMinutes(village, save, first.things, printer))}` : 'To print later'}</span>
          </button>
        </>
      )}
    >
      <div className="lf-plate-row">
        {hasTabs ? <PlateTabs spreading={spreading} /> : <p className="text-sm">{leftOf(village, save, spread)}</p>}
        <button type="button" className="btn btn-outline min-h-12 px-1 text-base" disabled={says.on === 0 && says.left === 0} onClick={pressShortcut}>{shortcut}</button>
      </div>
    </MatPage>
  )
}
