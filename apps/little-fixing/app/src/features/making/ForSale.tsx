import type { GearId, PlasticId, Save, WhyNotBuy } from '@ld/little-fixing-core'
import type { ReactNode } from 'react'
import { gearCosts, ownPrinters, pounds, roomForPrinters, spareSpool, spoolCosts, village, WHY_NOT_BUY_WORDS, whyNotGear, whyNotSpool } from '@ld/little-fixing-core'
import { Icon } from '@/components/Icon'

/** What Pat and Dov sell, a row for each thing: what it is good for, what you have already, and the price to press. */

interface Selling {
  save: Save
  onBuy: () => void
  /** Pressed, and there is not enough money. */
  onShort: (name: string) => void
}

export function Spool({ save, plastic, onBuy, onShort }: Selling & { plastic: PlasticId }) {
  const { goodFor } = village.plastics.find(({ id }) => id === plastic)!
  const left = save.spools[plastic]
  const reason = whyNotSpool(village, save, plastic)
  return (
    <Shelf
      icon={`spool-${plastic}`}
      name={plastic}
      goodFor={goodFor}
      have={left === 0 ? 'None left' : `${left} ${left === 1 ? 'print' : 'prints'} left`}
      reason={reason}
    >
      <Price costs={spoolCosts(village, save, plastic)} cash={save.cash} reason={reason} name={`a spool of ${plastic}`} onBuy={onBuy} onShort={() => onShort(`A spool of ${plastic}`)} />
    </Shelf>
  )
}

export function Gear({ save, id, onBuy, onShort }: Selling & { id: GearId }) {
  const { name, goodFor } = village.gear.find(gear => gear.id === id)!
  const reason = whyNotGear(village, save, id)
  // Two or more printers of a kind are no trouble. One of anything else is all there is.
  const isYours = reason === 'got-it' && save.gear.includes(id)
  return (
    <Shelf icon={id} name={name} goodFor={goodFor} have={printersYouHave(save, id)} reason={isYours ? null : reason}>
      {isYours
        ? <p className="text-center text-primary">Yours</p>
        : <Price costs={gearCosts(village, save, id)} cash={save.cash} reason={reason} name={`a ${name.toLowerCase()}`} onBuy={onBuy} onShort={() => onShort(name)} />}
    </Shelf>
  )
}

function printersYouHave(save: Save, id: GearId): string | null {
  if (id !== 'small-printer' && id !== 'large-printer')
    return null
  const count = ownPrinters(save).filter(({ kind }) => `${kind}-printer` === id).length
  const room = id === 'small-printer' ? roomForPrinters(village, save) : 0
  return `You have ${count === 0 ? 'none' : count}${room > 0 ? `, room for ${room}` : ''}`
}

/** Pat has one going spare. It costs nothing, and it is only here when you need it. */
export function Spare({ save, onTake }: { save: Save, onTake: () => void }) {
  const plastic = spareSpool(village, save)
  return (
    <Shelf icon={`spool-${plastic}`} name={`A spool of ${plastic}`} goodFor="Pat has one going spare" have={null} reason={null}>
      <button type="button" className="btn btn-primary lf-price" onClick={onTake}>Take it</button>
    </Shelf>
  )
}

function Shelf({ icon, name, goodFor, have, reason, children }: {
  icon: string
  name: string
  goodFor: string
  have: string | null
  reason: WhyNotBuy | null
  children: ReactNode
}) {
  return (
    <li className="lf-shelf">
      <Icon id={icon} />
      <div>
        <div className="flex flex-wrap items-baseline gap-x-2.5">
          <h3 className="text-lg">{name}</h3>
          {have ? <p className="text-sm text-primary">{have}</p> : null}
        </div>
        <p className="text-sm">{goodFor}</p>
      </div>
      {children}
      {/* Being short of money is said with the price. */}
      {reason && reason !== 'money' ? <p className="lf-shelf-why text-sm text-clue">{WHY_NOT_BUY_WORDS[reason]}</p> : null}
    </li>
  )
}

/** The price is the button, and on a full card the price is nothing. Short of it, the same button says by how much, so nothing under a thumb ever goes away. */
function Price({ costs, cash, reason, name, onBuy, onShort }: {
  costs: number
  cash: number
  reason: WhyNotBuy | null
  name: string
  onBuy: () => void
  onShort: () => void
}) {
  if (reason === 'got-it')
    return null
  if (reason && reason !== 'money')
    return <p className="text-center">{pounds(costs)}</p>
  const isShort = reason === 'money'
  return (
    <button type="button" className={`btn lf-price ${isShort ? 'btn-outline' : 'btn-primary'}`} onClick={isShort ? onShort : onBuy}>
      <span>
        <span className="sr-only">{`${costs === 0 ? 'Take' : 'Buy'} ${name}, `}</span>
        {costs === 0 ? 'Free' : pounds(costs)}
      </span>
      {' '}
      {isShort ? <span className="text-sm">{`${pounds(costs - cash)} short`}</span> : null}
    </button>
  )
}
