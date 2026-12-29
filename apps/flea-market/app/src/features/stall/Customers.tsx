import type { CustomerView } from '@ld/flea-market-core'
import type { Target } from './use-drag'
import { nameOf, personById } from '@ld/flea-market-core'
import { PersonPicture } from '@/components/art/PersonPicture'
import { ThingPicture } from '@/components/art/ThingPicture'
import { sayGoes } from './words'

/** When somebody is about to go, it says so in red. */
const NEARLY = 3

interface CustomersProps {
  here: readonly (CustomerView | null)[]
  /** Words under each picture. */
  hasNames: boolean
  neverLeave: boolean
  over: Target | null
  onMeet: (place: number) => void
}

/** The three people at the stall, each with what they want. A green edge means you have got it. */
export function Customers({ here, hasNames, neverLeave, over, onMeet }: CustomersProps) {
  return (
    <ul aria-label="Customers" className="grid shrink-0 grid-cols-3 gap-1.5 px-3 pt-6 short:pt-5">
      {here.map((customer, place) => (
        // The three places at the stall never move, so where somebody stands is what they are.
        // eslint-disable-next-line react/no-array-index-key
        <li key={place} className="h-[7.625rem] rounded-2xl bg-base-100/45 short:h-[6.375rem]">
          {customer
            ? <Customer key={customer.id} customer={customer} place={place} hasNames={hasNames} neverLeaves={neverLeave} isOver={over?.kind === 'customer' && over.place === place && customer.readyAt !== null} onMeet={onMeet} />
            : <span className="only-said">Nobody here</span>}
        </li>
      ))}
    </ul>
  )
}

interface CustomerProps { customer: CustomerView, place: number, hasNames: boolean, neverLeaves: boolean, isOver: boolean, onMeet: (place: number) => void }

function Customer({ customer, place, hasNames, neverLeaves, isOver, onMeet }: CustomerProps) {
  const { who, wants, goesLeft, readyAt, isCross } = customer
  const person = personById(who)
  const isReady = readyAt !== null
  const verb = who === 'twins' ? 'want' : 'wants'
  const staying = neverLeaves ? 'In no hurry' : sayGoes(goesLeft)
  const isGoing = !neverLeaves && goesLeft <= NEARLY

  return (
    <button
      type="button"
      data-customer={place}
      className={`walk-in customer flex h-full w-full flex-col items-center justify-between rounded-2xl bg-base-100 px-1 pb-1.5 pt-1 text-base font-semibold leading-tight ${isReady ? 'customer-ready' : ''} ${isOver ? 'customer-over' : ''}`}
      onClick={() => onMeet(place)}
    >
      <span className="flex min-h-0 w-full flex-1 items-center justify-center">
        <PersonPicture who={who} mood={isCross ? 'cross' : isReady ? 'pleased' : 'calm'} className="h-full max-h-[4.125rem] min-h-0 w-1/2 object-contain" />
        <ThingPicture thing={wants} className={`h-full max-h-[3.75rem] min-h-0 w-1/2 object-contain ${isReady ? 'wiggle' : ''}`} />
      </span>
      <span className="block w-full truncate text-[0.9375rem] text-quiet short:text-sm">
        {hasNames ? <span className="only-said">{`${person.name} ${verb} `}</span> : person.name}
        {hasNames ? nameOf(wants) : <span className="only-said">{` ${verb} ${nameOf(wants).toLowerCase()}`}</span>}
        <span className="only-said">{isReady ? '. You’ve got one. ' : '. '}</span>
      </span>
      <span className={`block text-[1.0625rem] short:text-[0.9375rem] ${isGoing ? 'font-bold text-error' : ''}`}>
        {staying}
        {neverLeaves ? null : <span className="only-said"> before leaving</span>}
      </span>
    </button>
  )
}
