import type { PlasticId, SkillId } from '@ld/little-fixing-core'
import type { PageProps } from '@/components/page-props'
import type { At, Wanted } from '@/features/making/wanted'
import { findItem, FOR_THE_STALL, nextToSettle, printCopy, printJob, told, toSettle, uses, village } from '@ld/little-fixing-core'
import { useState } from 'react'
import { Panel } from '@/components/Panel'
import { openBench } from '@/features/bench/open'
import { AboutIt, Plastics, SamePlastic } from '@/features/making/Choosing'
import { Running } from '@/features/making/Running'
import { minutesFor, mostWanted, nameOf, toPrint, whyNotPrint } from '@/features/making/wanted'
import { WhatToPrint } from '@/features/making/WhatToPrint'
import { FIRST, itOrThem, nextTo, othersBusy, readyAt, whyNotWords } from '@/features/making/words'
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
  const { kind = 'small', job } = save.printers.find(({ id }) => id === at.printer) ?? {}

  if (job || !wanted) {
    return (
      <Panel title={at.bench ? 'The travelling printer' : 'The printer'} style={style} onClose={play.closePage} footer={<AllRight onPress={play.closePage} />}>
        {job
          ? <Running save={save} kind={kind} job={job} />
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

/**
 * The page for one of them. A job has a plastic to choose; a copy to sell is always made in the same one. A job with
 * something to settle at the bench first says so, and can always be printed without.
 */
function OneThing({ page: at, shown: { save }, style, play, wanted, onOther }: PageProps<'printer'> & { wanted: Wanted, onOther: (() => void) | null }) {
  const { printer, bench } = at
  const { item, order } = wanted
  const { namesPlastic } = usePrefs()
  const isJob = wanted.for === 'job'
  const isStillThere = at.plastic !== undefined && at.item === item && save.spools[at.plastic] >= uses(findItem(village, item))
  const [plastic, setPlastic] = useState<PlasticId | null>(isStillThere ? at.plastic! : null)
  const [isJustPrinting, setJustPrinting] = useState(false)
  const reason = whyNotPrint(village, save, at, wanted)
  const busy = bench ? null : othersBusy(save, printer)
  const isReady = !isJob || plastic !== null
  const first = isJob && !reason && !isJustPrinting ? nextToSettle(village, save, item, 'before', printer) : null

  /** This page stays under the bench, as you left it, to come back to. */
  function goToTheBench(skill: SkillId, inPlastic?: PlasticId) {
    play.open({ kind: 'printer', printer, bench, item, plastic: plastic ?? undefined })
    openBench(play, { kind: 'bench', part: item, skill, at: { printer, bench, plastic: inPlastic } })
  }

  function print() {
    if (!isJob)
      return play.act(before => printCopy(village, before, printer, item, order?.id ?? FOR_THE_STALL))
    if (toSettle(village, save, item, printer).includes('layer'))
      return goToTheBench('layer', plastic!)
    play.act(before => printJob(village, before, printer, item, plastic!, bench))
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
              {first
                ? <button key="bench" type="button" className="btn btn-primary flex-1" onClick={() => goToTheBench(first)}>To the bench</button>
                : (
                    <button key="print" type="button" className="btn btn-primary lf-go flex-1" disabled={!isReady} onClick={print}>
                      <span>{isReady ? `Print ${itOrThem(village, item)}${bench ? ' here' : ''}` : 'Pick a plastic'}</span>
                      {' '}
                      <span className="text-sm">{`Ready at ${readyAt(save, minutesFor(village, save, at, wanted))}`}</span>
                    </button>
                  )}
            </>
          )}
    >
      <div className="lf-making">
        <AboutIt save={save} at={at} wanted={wanted} onOther={onOther} />
        {reason
          ? <p className="lf-why">{whyNotWords(village, save, at, wanted, reason)}</p>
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
                    ? <Plastics save={save} item={item} chosen={plastic} namesPlastic={namesPlastic} onChoose={setPlastic} />
                    : <SamePlastic save={save} item={item} />}
                  {bench ? <p>{`Slower than the ones at home, but you are standing next to ${nextTo(bench, item)}.`}</p> : null}
                  {busy ? <p>{busy}</p> : null}
                </>
              )}
      </div>
    </Panel>
  )
}
