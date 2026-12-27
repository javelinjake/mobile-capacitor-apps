import type { Box, Page, Save, Spread, SpreadMove, ToLay } from '@ld/little-fixing-core'
import type { Laying } from './words'
import { canHaveAnother, isPackedNeatly, isRepairOn, knackOf, layingsOf, leftOver, plateMinutes, quickest, roomFor, rowsTaken, spreadBox, spreadMoved, spreadOut, thingsOn, totalHeight, village, waysRound, whatElse, withGapsFilled, withOneMore } from '@ld/little-fixing-core'
import { useMemo, useState } from 'react'

export type PlatePage = Extract<Page, { kind: 'plate' }>

/** What the page opens on: how you left it, a box, or the one thing that a plate of your own begins with. */
function beginWith(save: Save, { printer, spread, start }: PlatePage, box: Box | null): Spread {
  if (spread)
    return spread
  const kind = save.printers.find(({ id }) => id === printer)?.kind === 'large' || (!printer && box?.isLarge) ? 'large' : 'small'
  if (box)
    return spreadBox(village, save, kind, box)
  const { plastic, finish, thing } = start!
  return withOneMore(spreadOut(village, save, kind, plastic, [], finish), 0, thing)
}

/**
 * Plates that are being laid out: what is on each, which one you are looking at, and everything the page says about them.
 * Nothing here is in the save until it is handed in.
 */
export function useSpread(page: PlatePage, save: Save, box: Box | null) {
  const [spread, setSpread] = useState(() => beginWith(save, page, box))
  const [plate, setPlate] = useState(0)
  /** What became of the last tap, when that wants a word. */
  const [tapped, setTapped] = useState<'popped' | 'gone' | 'cube' | null>(null)
  // It is a lot of goes at packing it, and always comes to the same, unless there is a repair on as well.
  const [bestByItself] = useState(() => box ? quickest(village, save, spread, box) : 0)
  const knack = knackOf(save, 'plate')

  const facts = useMemo(() => {
    const layings = layingsOf(spread)
    const left = leftOver(spread)
    const on = thingsOn(spread, plate)
    const rows = rowsTaken(spread.size, on)
    const height = totalHeight(layings.map(({ things }) => things))
    const others = whatElse(village, save, spread, plate)
    const best = box && spread.things.some(isRepairOn) ? quickest(village, save, spread, box) : bestByItself
    const count = layings.reduce((sum, { things }) => sum + things.length, 0)
    const minutesOf = (squares: number) => plateMinutes(village, save, [{ block: [1, 1, squares] }], page.printer)
    const says: Laying = {
      knack,
      box,
      left: left.length,
      hasRoom: left.some(({ block }) => waysRound(block).some(way => roomFor(rows, way))),
      on: count,
      height,
      best,
      minutes: minutesOf(height),
      bestMinutes: minutesOf(best),
      isNeat: isPackedNeatly(village, save, layings),
      isFlat: spread.things.every(({ now }) => now[2] === Math.min(...now)),
      isAlone: !box && count === 1 && others.repairs.length + others.forTheStall.length > 0,
      hasPopped: tapped === 'popped',
      hasGone: tapped === 'gone',
      isCube: tapped === 'cube',
    }
    return { layings, says, minutesOf, else: others }
  }, [spread, plate, save, page.printer, box, bestByItself, knack, tapped])

  /** What came of turning one of them over, when that wants a word. */
  function turned(after: Spread, thing: number) {
    if (after === spread)
      return 'cube'
    const [was, is] = [spread, after].map(({ things }) => things.find(({ id }) => id === thing))
    return !is ? 'gone' : was?.at && !is.at ? 'popped' : null
  }

  function move(next: SpreadMove) {
    const after = spreadMoved(spread, next)
    setTapped(next.do === 'turn' ? turned(after, next.thing) : null)
    setSpread(after)
    return after
  }

  return {
    spread,
    plate,
    ...facts,
    /** What can be seen: everything beside the plates, and what is on this one. */
    inSight: spread.things.filter(({ at }) => !at || at.plate === plate),
    /** The minutes for one of the plates. */
    minutesFor: (number: number) => plateMinutes(village, save, thingsOn(spread, number), page.printer),
    canHaveAnother: canHaveAnother(spread),
    move,
    look: (number: number) => {
      setTapped(null)
      setPlate(number)
    },
    another: () => setPlate(move({ do: 'another' }).plates - 1),
    fillIt: () => move({ do: 'fill', plate }),
    startAgain: () => {
      move({ do: 'clear' })
      setPlate(0)
    },
    add: (thing: ToLay) => {
      setTapped(null)
      setSpread(withOneMore(spread, plate, thing))
    },
    fillTheGaps: () => {
      setTapped(null)
      setSpread(withGapsFilled(village, save, spread, plate))
    },
  }
}

export type Spreading = ReturnType<typeof useSpread>
