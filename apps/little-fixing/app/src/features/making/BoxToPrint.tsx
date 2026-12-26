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
  const together = told.howLong(each.reduce((sum, minutes) => sum + minutes, 0))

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
                <span className="text-sm">{`${plates.length > 1 ? 'First one ready' : 'Ready'} at ${readyAt(save, each[0]!)}`}</span>
              </button>
            </>
          )}
    >
      <div className="lf-making">
        {box ? <p className="text-clue">{whoWants(village, save, wanted)}</p> : null}
        <ul aria-label="What is in it" className="grid grid-cols-2 gap-x-3 gap-y-1">
          {severalOf(village, items).map(several => (
            <li key={several.item} className="flex min-w-0 items-center gap-2">
              <Icon id={several.item} />
              <span className="min-w-0">{timesOf(several)}</span>
            </li>
          ))}
        </ul>
        {reason
          ? (
              <>
                <p className="lf-why">{whyNotWords(village, save, at, wanted, reason)}</p>
                {reason === 'no-plastic' ? <OrderSome save={save} at={at} wanted={wanted} onOrder={orderSome} /> : null}
              </>
            )
          : <p>{`All in ${plates[0]!.plastic}. They print together, and it takes as long as the tallest: ${plates.length > 1 ? `${plates.length} plates, ${together} in all` : together}.`}</p>}
        {box ? <p>{`${pounds(boxPays(box))} once it’s posted.`}</p> : null}
      </div>
    </Panel>
  )
}
