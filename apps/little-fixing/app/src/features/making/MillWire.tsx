import type { Save } from '@ld/little-fixing-core'
import type { PageProps } from '@/components/page-props'
import { hasMillPower, isOnTheMill, ownPrinters, pluggedIn } from '@ld/little-fixing-core'

/**
 * The wire over the hill from Nether Creak. It goes to one of your printers at a time, and each printer's page is where you
 * say so. Nothing here until there is a wire, or on the printer in your bag.
 */
export function MillWire({ save, printer, play }: { save: Save, printer: string, play: PageProps['play'] }) {
  const isYours = ownPrinters(save).some(({ id }) => id === printer)
  if (!hasMillPower(save) || !isYours)
    return null
  // The same place on the page both ways, so a screen reader hears what the button did.
  return (
    <div aria-live="polite">
      {isOnTheMill(save, printer)
        ? <p className="lf-wire">On the mill’s wire. Twice as quick.</p>
        : (
            <button type="button" className="btn btn-outline lf-wire lf-go min-h-11 px-4!" onClick={() => play.act(before => ({ save: pluggedIn(before, printer), says: [] }), true)}>
              <span>Give it the mill’s wire</span>
              {' '}
              <span className="text-sm">{save.wire ? 'Twice as quick, and off the other one' : 'Twice as quick'}</span>
            </button>
          )}
    </div>
  )
}
