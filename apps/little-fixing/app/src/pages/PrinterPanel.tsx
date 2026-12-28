import type { PlasticId, SkillId } from '@ld/little-fixing-core'
import type { PageProps } from '@/components/page-props'
import type { Look } from '@/features/making/Finishes'
import type { At, Wanted } from '@/features/making/wanted'
import { canHaveAFinish, findItem, finishesLeft, FOR_THE_STALL, nextToSettle, plateBack, printCopy, printJob, salePlastic, told, toSettle, uses, village, whyNotSale } from '@ld/little-fixing-core'
import { useState } from 'react'
import { Panel } from '@/components/Panel'
import { openBench } from '@/features/bench/open'
import { BoxToPrint } from '@/features/making/BoxToPrint'
import { AboutIt, Plastics, SamePlastic } from '@/features/making/Choosing'
import { Finishes } from '@/features/making/Finishes'
import { MillWire } from '@/features/making/MillWire'
import { OrderSome } from '@/features/making/OrderSome'
import { Running, WhatIsNext } from '@/features/making/Running'
import { needsSome } from '@/features/making/running-out'
import { minutesFor, mostWanted, titleOf, toPrint, toShare, whoItIsFor, whyNotPrint } from '@/features/making/wanted'
import { WhatToPrint } from '@/features/making/WhatToPrint'
import { FIRST, itOrThem, nextTo, othersBusy, whyNotWords } from '@/features/making/words'
import { usePrefs } from '@/lib/prefs'
import { readyAt } from '@/lib/ready-at'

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
  const { kind = 'small', job } = save.printers.find(({ id }) => id === at.printer) ?? {}

  if (job || !wanted) {
    return (
      <Panel title={at.bench ? 'The travelling printer' : 'The printer'} style={style} onClose={play.closePage} footer={<AllRight onPress={play.closePage} />}>
        {job
          ? (
              <>
                <Running save={save} kind={kind} job={job} />
                <MillWire save={save} printer={at.printer} play={play} />
                {at.bench ? null : <WhatIsNext save={save} printer={at.printer} onLayOut={({ id: box }) => play.open({ kind: 'plate', box })} onTakeApart={id => play.act(before => plateBack(before, id), true)} />}
              </>
            )
          : (
              <>
                <p>{told.printerIdle[0]!.words}</p>
                <p>Nobody’s waiting for anything to be printed.</p>
                <MillWire save={save} printer={at.printer} play={play} />
              </>
            )}
      </Panel>
    )
  }
  if (!isLooking) {
    const onOther = things.length > 1 ? () => setLooking(true) : null
    if (wanted.for !== 'box' && wanted.for !== 'plate')
      return <OneThing key={wanted.id} {...props} wanted={wanted} onOther={onOther} />
    const onBench = (part: string, skill: SkillId, isAsItIs: boolean) => {
      play.open({ kind: 'printer', printer: at.printer, item: wanted.id, isAsItIs })
      openBench(play, { kind: 'bench', part, skill, at: { printer: at.printer, plastic: wanted.plate?.plastic, isShared: true } })
    }
    return <BoxToPrint key={wanted.id} {...props} wanted={wanted} onOther={onOther} onBench={onBench} />
  }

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

/**
 * The page for one of them. A job has a plastic to choose; a copy to sell is always made in the same one. A job with
 * something to settle at the bench first says so, and can always be printed without.
 */
function OneThing({ page: at, shown: { save }, style, play, wanted, onOther }: PageProps<'printer'> & { wanted: Wanted, onOther: (() => void) | null }) {
  const { printer, bench } = at
  const { item } = wanted
  const { namesPlastic } = usePrefs()
  const isJob = wanted.for === 'job'
  const isStillThere = at.plastic !== undefined && at.item === item && save.spools[at.plastic] >= uses(findItem(village, item))
  const [plastic, setPlastic] = useState<PlasticId | null>(isStillThere ? at.plastic! : null)
  const [isJustPrinting, setJustPrinting] = useState(at.item === item && at.isAsItIs === true)
  // A copy for the stall can be in something prettier. It is the usual plastic until you say so, unless that has run out.
  const hasALook = wanted.for === 'stall' && canHaveAFinish(village, save, item, FOR_THE_STALL) && finishesLeft(village, save).length > 0
  const [look, setLook] = useState<Look | null>(() => whyNotSale(village, save, printer, item) ? null : 'plain')
  const reason = whyNotPrint(village, save, at, wanted)
  const busy = bench ? null : othersBusy(save, printer)
  const isReady = isJob ? plastic !== null : !hasALook || look !== null
  const first = isJob && !reason && !isJustPrinting ? nextToSettle(village, save, item, 'before', printer) : null

  /** This page stays underneath, as you left it, to come back to from the bench or from the slip for the van. */
  const stayHere = () => play.open({ kind: 'printer', printer, bench, item, plastic: plastic ?? undefined, isAsItIs: isJustPrinting })

  function goToTheBench(skill: SkillId, inPlastic?: PlasticId) {
    stayHere()
    openBench(play, { kind: 'bench', part: item, skill, at: { printer, bench, plastic: inPlastic } })
  }

  function orderSome() {
    stayHere()
    play.open({ kind: 'ordering' })
  }

  // Something to sell can have a whole plate of the same finish, and nothing else goes on with those.
  const finish = hasALook && look !== null && look !== 'plain' ? look : undefined
  const sharedIn = isJob ? plastic : look !== null ? salePlastic(village, save, item) : null
  const thing = sharedIn && toShare(village, save, at, wanted, sharedIn)
  const share = thing
    ? (
        <button
          type="button"
          className={`btn btn-outline lf-go ${isJob || hasALook ? 'lf-order-some' : 'self-start px-4!'}`}
          onClick={() => {
            stayHere()
            play.open({ kind: 'plate', printer, start: { plastic: sharedIn, finish, thing }, isAsItIs: isJustPrinting })
          }}
        >
          <span>{isJob ? 'Share a plate' : 'Fill a plate'}</span>
          {' '}
          <span className="text-sm">{isJob ? 'with something else' : 'with things to sell'}</span>
        </button>
      )
    : null
  // A way to order some matters more than a way to share, and there is only the one place for either.
  const tile = share && !needsSome(save, at, wanted) ? share : <OrderSome save={save} at={at} wanted={wanted} isTile onOrder={orderSome} />

  function print() {
    if (!isJob)
      return play.act(before => printCopy(village, before, printer, item, whoItIsFor(wanted), finish))
    if (toSettle(village, save, item, printer).includes('layer'))
      return goToTheBench('layer', plastic!)
    play.act(before => printJob(village, before, printer, item, plastic!, bench))
  }

  return (
    <Panel
      title={titleOf(village, wanted)}
      beside={onOther ? <button type="button" className="btn btn-outline lf-other min-h-11! shrink-0 px-3 text-base" onClick={onOther}>Something else</button> : null}
      style={style}
      onClose={play.closePage}
      footer={reason
        ? <AllRight onPress={play.closePage} />
        : (
            <>
              <button type="button" className="btn btn-outline px-2.5" onClick={play.closePage}>Not now</button>
              {first
                ? <button key="bench" type="button" className="btn btn-primary flex-1" onClick={() => goToTheBench(first)}>To the bench</button>
                : (
                    <button key="print" type="button" className="btn btn-primary lf-go flex-1" disabled={!isReady} onClick={print}>
                      <span>{isReady ? `Print ${itOrThem(village, item)}${bench ? ' here' : ''}` : isJob ? 'Pick a plastic' : 'Pick a spool'}</span>
                      {' '}
                      <span className="text-sm">{`Ready at ${readyAt(save, minutesFor(village, save, at, wanted))}`}</span>
                    </button>
                  )}
            </>
          )}
    >
      <div className="lf-making">
        <AboutIt save={save} at={at} wanted={wanted} />
        {reason
          ? (
              <>
                <p className="lf-why">{whyNotWords(village, save, at, wanted, reason)}</p>
                {reason === 'no-plastic' ? <OrderSome save={save} at={at} wanted={wanted} onOrder={orderSome} /> : null}
              </>
            )
          : first
            ? (
                <>
                  <p className="lf-why">{`Before it prints, there’s ${FIRST[first]}.`}</p>
                  <button type="button" className="btn btn-outline min-h-11 self-start px-3 text-base" onClick={() => setJustPrinting(true)}>Just print it as it is</button>
                </>
              )
            : (
                <>
                  {isJob
                    ? <Plastics save={save} item={item} chosen={plastic} namesPlastic={namesPlastic} beside={tile} onChoose={setPlastic} />
                    : hasALook
                      ? <Finishes save={save} at={at} item={item} chosen={look} beside={tile} onChoose={setLook} />
                      : (
                          <>
                            <SamePlastic save={save} item={item} />
                            {share}
                          </>
                        )}
                  {bench ? <p>{`Slower than the ones at home, but you are standing next to ${nextTo(bench, item)}.`}</p> : null}
                  {busy ? <p>{busy}</p> : null}
                </>
              )}
        <MillWire save={save} printer={printer} play={play} />
      </div>
    </Panel>
  )
}
