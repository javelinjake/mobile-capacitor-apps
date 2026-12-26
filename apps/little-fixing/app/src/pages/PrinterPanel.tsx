import type { PlasticId } from '@ld/little-fixing-core'
import type { PageProps } from '@/components/page-props'
import type { Look } from '@/features/making/Finishes'
import type { At, Wanted } from '@/features/making/wanted'
import { canHaveAFinish, finishesLeft, FOR_THE_STALL, printCopy, printJob, told, village, whyNotSale } from '@ld/little-fixing-core'
import { useState } from 'react'
import { Panel } from '@/components/Panel'
import { AboutIt, Plastics, SamePlastic } from '@/features/making/Choosing'
import { Finishes } from '@/features/making/Finishes'
import { OrderSome } from '@/features/making/OrderSome'
import { Running } from '@/features/making/Running'
import { minutesFor, mostWanted, nameOf, toPrint, whyNotPrint } from '@/features/making/wanted'
import { WhatToPrint } from '@/features/making/WhatToPrint'
import { itOrThem, nextTo, othersBusy, readyAt, whyNotWords } from '@/features/making/words'
import { usePrefs } from '@/lib/prefs'

/**
 * One printer: what to print on it, and what in. On a workbench it is the travelling one, next to the job. It opens on
 * the thing most wanted, and "Something else" lists the rest.
 */
export function PrinterPanel(props: PageProps<'printer'>) {
  const { page, shown: { save }, style, play } = props
  const at: At = page
  const [chosenId, setChosenId] = useState<string | null>(null)
  const [isLooking, setLooking] = useState(false)
  const things = toPrint(village, save, at)
  const wanted = things.find(({ id }) => id === chosenId) ?? mostWanted(village, save, at, things)
  const job = save.printers.find(({ id }) => id === at.printer)?.job

  if (job || !wanted) {
    return (
      <Panel title={at.bench ? 'The travelling printer' : 'The printer'} style={style} onClose={play.closePage} footer={<AllRight onPress={play.closePage} />}>
        {job
          ? <Running save={save} job={job} />
          : (
              <>
                <p>{told.printerIdle[0]!.words}</p>
                <p>Nobody’s waiting for anything to be printed.</p>
              </>
            )}
      </Panel>
    )
  }
  if (!isLooking)
    return <OneThing key={wanted.id} {...props} wanted={wanted} onOther={things.length > 1 ? () => setLooking(true) : null} />

  const choose = ({ id }: Wanted) => {
    setChosenId(id)
    setLooking(false)
  }
  return (
    <Panel title="What to print" style={style} onClose={play.closePage} footer={<button type="button" className="btn btn-outline flex-1" onClick={() => setLooking(false)}>Back</button>}>
      <WhatToPrint save={save} at={at} things={things} chosen={wanted} onChoose={choose} />
    </Panel>
  )
}

function AllRight({ onPress }: { onPress: () => void }) {
  return <button type="button" className="btn btn-primary flex-1" onClick={onPress}>All right</button>
}

/** The page for one of them. A job has a plastic to choose; a copy to sell is always made in the same one. */
function OneThing({ page: at, shown: { save }, style, play, wanted, onOther }: PageProps<'printer'> & { wanted: Wanted, onOther: (() => void) | null }) {
  const { printer, bench } = at
  const { item, order } = wanted
  const { namesPlastic } = usePrefs()
  const [plastic, setPlastic] = useState<PlasticId | null>(null)
  const isJob = wanted.for === 'job'
  // A copy for the stall can be in something prettier. It is the usual plastic until you say so, unless that has run out.
  const hasALook = wanted.for === 'stall' && canHaveAFinish(village, save, item, FOR_THE_STALL) && finishesLeft(village, save).length > 0
  const [look, setLook] = useState<Look | null>(() => whyNotSale(village, save, printer, item) ? null : 'plain')
  const reason = whyNotPrint(village, save, at, wanted)
  const busy = bench ? null : othersBusy(save, printer)
  const isReady = isJob ? plastic !== null : !hasALook || look !== null

  const print = () => play.act(before => isJob
    ? printJob(village, before, printer, item, plastic!, bench)
    : printCopy(village, before, printer, item, order?.id ?? FOR_THE_STALL, hasALook && look !== 'plain' ? look! : undefined))
  // Shutting the slip comes back to this printer, with the same thing on the page.
  const orderSome = () => {
    play.open({ ...at, item })
    play.open({ kind: 'ordering' })
  }

  return (
    <Panel
      title={nameOf(village, item)}
      style={style}
      onClose={play.closePage}
      footer={reason
        ? <AllRight onPress={play.closePage} />
        : (
            <>
              <button type="button" className="btn btn-outline px-2.5" onClick={play.closePage}>Not now</button>
              <button type="button" className="btn btn-primary lf-go flex-1" disabled={!isReady} onClick={print}>
                <span>{isReady ? `Print ${itOrThem(village, item)}${bench ? ' here' : ''}` : isJob ? 'Pick a plastic' : 'Pick a spool'}</span>
                {' '}
                <span className="text-sm">{`Ready at ${readyAt(save, minutesFor(village, save, at, wanted))}`}</span>
              </button>
            </>
          )}
    >
      <div className="lf-making">
        <AboutIt save={save} at={at} wanted={wanted} onOther={onOther} />
        {reason
          ? (
              <>
                <p className="lf-why">{whyNotWords(village, save, at, wanted, reason)}</p>
                {reason === 'no-plastic' ? <OrderSome save={save} wanted={wanted} onOrder={orderSome} /> : null}
              </>
            )
          : (
              <>
                {isJob
                  ? <Plastics save={save} item={item} chosen={plastic} namesPlastic={namesPlastic} beside={<OrderSome save={save} wanted={wanted} isTile onOrder={orderSome} />} onChoose={setPlastic} />
                  : hasALook
                    ? <Finishes save={save} at={at} item={item} chosen={look} onChoose={setLook} />
                    : <SamePlastic save={save} item={item} />}
                {bench ? <p>{`Slower than the ones at home, but you are standing next to ${nextTo(bench, item)}.`}</p> : null}
                {busy ? <p>{busy}</p> : null}
                {isJob ? null : <OrderSome save={save} wanted={wanted} onOrder={orderSome} />}
              </>
            )}
      </div>
    </Panel>
  )
}
