import type { SkillId } from '@ld/little-fixing-core'
import type { Wanted } from './wanted'
import type { PageProps } from '@/components/page-props'
import { boxPays, knackOf, madeInWords, momentFor, planItIsFor, plateBack, plateMinutes, platesLaid, plateStarted, pounds, theGoodWay, told, toSettleOn, village, whyNotPlate } from '@ld/little-fixing-core'
import { useState } from 'react'
import { Icon } from '@/components/Icon'
import { Panel } from '@/components/Panel'
import { LaidOut } from '@/components/plate/LaidOut'
import { TO_SETTLE } from '@/components/plate/waits-for'
import { readyAt } from '@/lib/ready-at'
import { severalOf, timesOf } from '@/lib/several'
import { MillWire } from './MillWire'
import { OrderSome } from './OrderSome'
import { titleOf, whyNotPrint } from './wanted'
import { whoWants, whyNotWords } from './words'

/**
 * A box to lay out, or a plate you laid out before: who it is for, everything in it, and what it pays. A box goes on to the
 * plate from here. Somebody who has packed enough of them has a usual way, and one press does it.
 */
export function BoxToPrint({ page: at, shown: { save }, style, play, wanted, onOther, onBench }: PageProps<'printer'> & {
  wanted: Wanted
  onOther: (() => void) | null
  /** A repair on the plate has something to settle first. */
  onBench: (part: string, skill: SkillId, isAsItIs: boolean) => void
}) {
  const { printer } = at
  const { box, plate, items } = wanted
  const [isAsItIs, setAsItIs] = useState(at.isAsItIs === true)
  const reason = whyNotPrint(village, save, at, wanted)
  const kind = save.printers.find(({ id }) => id === printer)?.kind === 'large' ? 'large' : 'small'
  const usual = box && knackOf(save, 'plate') === 'usual' ? theGoodWay(village, save, box, kind) : []
  const isUsual = usual.length > 0 && whyNotPlate(village, save, printer, usual[0]!) === null
  const [toBench] = plate && !reason ? toSettleOn(village, save, plate, printer, isAsItIs) : []

  const layItOut = () => play.open({ kind: 'plate', printer, box: box!.id })
  const printIt = () => toBench ? onBench(toBench.part, toBench.skill, isAsItIs) : play.act(before => plateStarted(village, before, printer, plate!.id))
  function orderSome() {
    play.open({ kind: 'printer', printer, item: wanted.id })
    play.open({ kind: 'ordering' })
  }

  /** The main button, and when what it starts would be ready. */
  const [words, minutes, press] = plate
    ? [toBench ? 'To the bench' : 'Print this plate', plateMinutes(village, save, plate.things, printer), printIt] as const
    : isUsual
      ? ['The usual way', plateMinutes(village, save, usual[0]!.things, printer), () => play.act(before => platesLaid(village, before, usual, printer))] as const
      : ['Lay it out', null, layItOut] as const
  return (
    <Panel
      title={titleOf(village, wanted)}
      beside={onOther ? <button type="button" className="btn btn-outline lf-other min-h-11! shrink-0 px-3 text-base" onClick={onOther}>Something else</button> : null}
      style={style}
      onClose={play.closePage}
      footer={reason
        ? <button type="button" className="btn btn-primary flex-1" onClick={play.closePage}>All right</button>
        : (
            <>
              <button type="button" className="btn btn-outline px-2.5" onClick={play.closePage}>Not now</button>
              <button type="button" className="btn btn-primary lf-go flex-1" onClick={press}>
                <span>{words}</span>
                {minutes === null
                  ? null
                  : (
                      <>
                        {' '}
                        <span className="text-sm">{`Ready at ${readyAt(save, minutes)}`}</span>
                      </>
                    )}
              </button>
            </>
          )}
    >
      <div className="lf-making">
        {box ? <p className="text-clue">{whoWants(village, save, wanted)}</p> : null}
        <p>{box ? `${planItIsFor(box.id) ? '' : `${pounds(boxPays(box))} once it’s posted. `}All in ${box.plastic}, and you’ve ${enough(save.spools[box.plastic], items.length)}.` : `All in ${madeInWords(village, plate!)}. ${told.howLong(plateMinutes(village, save, plate!.things, printer))}, whatever’s on it.`}</p>
        {box && items.length < box.pieces.length ? <p>{`${items.length} of the ${box.pieces.length} still to lay out.`}</p> : null}
        {reason
          ? (
              <>
                <p className="lf-why">{whyNotWords(village, save, at, wanted, reason)}</p>
                {reason === 'no-plastic' ? <OrderSome save={save} at={at} wanted={wanted} onOrder={orderSome} /> : null}
                {box ? <button type="button" className="btn btn-outline min-h-11 self-start px-3 text-base" onClick={layItOut}>Lay it out anyway</button> : null}
              </>
            )
          : null}
        {toBench
          ? (
              <>
                <p className="lf-why">{TO_SETTLE[toBench.skill]}</p>
                {momentFor(toBench.skill) === 'starting' ? null : <button type="button" className="btn btn-outline min-h-11 self-start px-3 text-base" onClick={() => setAsItIs(true)}>Just print it as it is</button>}
              </>
            )
          : null}
        {/* There is not always room beside a plate, and then what is on it goes underneath. */}
        <div className="flex flex-wrap items-center gap-3">
          {plate ? <LaidOut save={save} plate={plate} /> : null}
          <ul aria-label="What is in it" className="grid min-w-0 grow basis-[7em] grid-cols-[repeat(auto-fill,minmax(min(7em,100%),1fr))] gap-x-2 gap-y-1">
            {severalOf(village, items).map(several => (
              <li key={several.item} className="flex min-w-0 items-center gap-1.5">
                <Icon id={several.item} times={2} />
                <span className="min-w-0">{timesOf(several)}</span>
              </li>
            ))}
          </ul>
        </div>
        <MillWire save={save} printer={printer} play={play} />
        {plate ? <button type="button" className="btn btn-outline min-h-11 self-start px-3 text-base" onClick={() => play.act(before => plateBack(before, plate.id), true)}>Take it apart</button> : null}
        {box && isUsual && !reason ? <button type="button" className="btn btn-outline min-h-11 self-start px-3 text-base" onClick={layItOut}>Lay it out myself</button> : null}
      </div>
    </Panel>
  )
}

/** “All in ASA, and you’ve plenty.” It never says how much is short: there is a line of its own for that. */
function enough(left: number, needed: number): string {
  if (left >= needed)
    return left > 2 * needed ? 'plenty' : `${left} prints left`
  return left === 0 ? 'none' : `only ${left} ${left === 1 ? 'print' : 'prints'} left`
}
