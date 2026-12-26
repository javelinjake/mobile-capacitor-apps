import { Icon } from '@/components/Icon'
import { haptics } from '@/lib/feedback'

/** One thing the van can bring: what you have of it, what it costs, and how many you would like. */
export function HowMany({ icon, name, have, costs, count, isFull, onChange }: {
  icon: string
  name: string
  have: string
  costs: string
  count: number
  /** There is no room on the slip for another. */
  isFull: boolean
  onChange: (by: 1 | -1) => void
}) {
  return (
    <li className="lf-shelf lf-how-many">
      <Icon id={icon} />
      <div>
        <div className="flex flex-wrap items-baseline gap-x-2.5">
          <h3 className="text-lg">{name}</h3>
          <p className="text-sm text-primary">{have}</p>
        </div>
        <p className="text-sm">{costs}</p>
      </div>
      {/* How many is read out when it changes. The bill under it is not, or every press would say both. */}
      <div className="flex items-center justify-between" role="group" aria-label={name}>
        <Step words={`One fewer ${name}`} sign="−" isOff={count === 0} onPress={() => onChange(-1)} />
        <output className="text-xl" aria-label={`${count} of ${name}`}>{count}</output>
        <Step words={`One more ${name}`} sign="+" isOff={isFull} onPress={() => onChange(1)} />
      </div>
    </li>
  )
}

/** It stays where it is when it is no use, so a thumb or a keyboard on it is never left on nothing. */
function Step({ words, sign, isOff, onPress }: { words: string, sign: string, isOff: boolean, onPress: () => void }) {
  const press = () => {
    haptics.tick()
    onPress()
  }
  return (
    <button type="button" className="btn btn-outline lf-step" aria-label={words} aria-disabled={isOff} onClick={isOff ? undefined : press}>
      <span aria-hidden="true">{sign}</span>
    </button>
  )
}
