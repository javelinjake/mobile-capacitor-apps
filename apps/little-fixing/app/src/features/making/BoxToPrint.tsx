import type { Wanted } from './wanted'
import type { PageProps } from '@/components/page-props'
import { boxPays, plateMinutes, platesLaid, plateStarted, pounds, told, village } from '@ld/little-fixing-core'
import { Icon } from '@/components/Icon'
import { Panel } from '@/components/Panel'
import { readyAt } from '@/lib/ready-at'
import { severalOf, timesOf } from '@/lib/several'
import { OrderSome } from './OrderSome'
import { platesOf, titleOf, whyNotPrint } from './wanted'
import { whoWants, whyNotWords } from './words'

/** "2 plates, 6 hours each." A plate is a new word to anybody who has never seen a printer, so it says what one is. */
function platesWords(each: number[]): string {
  const total = each.reduce((sum, minutes) => sum + minutes, 0)
  const isEven = each.every(minutes => minutes === each[0])
  const long = each.length === 1 ? told.howLong(total) : isEven ? `${told.howLong(each[0]!)} each` : `${told.howLong(total)} in all`
  return `The printer makes a plateful at once. ${each.length === 1 ? 'One plate' : `${each.length} plates`}, ${long}.`
}

/**
 * A box somebody has ordered, or a plate you laid out before: everything in it, and one button that puts it on. "Fill it
 * for me" is the whole of it for now, so a page where you lay the plate out yourself only has to take the place of this one.
 */
export function BoxToPrint({ page: at, shown: { save }, style, play, wanted, onOther }: PageProps<'printer'> & { wanted: Wanted, onOther: (() => void) | null }) {
  const { printer } = at
  const { box, plate, items } = wanted
  const plates = platesOf(village, save, at, wanted)
  const reason = whyNotPrint(village, save, at, wanted)
  const each = plates.map(({ things }) => plateMinutes(village, save, things))

  function print() {
    play.act(before => plate ? plateStarted(village, before, printer, plate.id) : platesLaid(village, before, plates, printer))
  }

  function orderSome() {
    play.open({ kind: 'printer', printer, item: wanted.id })
    play.open({ kind: 'ordering' })
  }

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
              <button type="button" className="btn btn-primary lf-go flex-1" onClick={print}>
                <span>{plate ? 'Print this plate' : 'Fill it for me'}</span>
                {' '}
                <span className="text-sm">{`${plates.length > 1 ? 'First' : 'Ready'} at ${readyAt(save, each[0]!)}`}</span>
              </button>
            </>
          )}
    >
      <div className="lf-making">
        {box ? <p className="text-clue">{whoWants(village, save, wanted)}</p> : null}
        <p>{`${box ? `${pounds(boxPays(box))} once it’s posted. ` : ''}All in ${(box ?? plate!).plastic}.`}</p>
        {box && items.length < box.pieces.length ? <p>{`${items.length} of the ${box.pieces.length} still to print.`}</p> : null}
        {reason
          ? (
              <>
                <p className="lf-why">{whyNotWords(village, save, at, wanted, reason)}</p>
                {reason === 'no-plastic' ? <OrderSome save={save} at={at} wanted={wanted} onOrder={orderSome} /> : null}
              </>
            )
          : <p>{platesWords(each)}</p>}
        <ul aria-label="What is in it" className="grid grid-cols-[repeat(auto-fill,minmax(7em,1fr))] gap-x-2 gap-y-1">
          {severalOf(village, items).map(several => (
            <li key={several.item} className="flex min-w-0 items-center gap-1.5">
              <Icon id={several.item} times={2} />
              <span className="min-w-0">{timesOf(several)}</span>
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  )
}
