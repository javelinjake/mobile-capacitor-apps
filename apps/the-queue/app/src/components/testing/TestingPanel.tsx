import { SettingsRow } from '@ld/mobile-ui'
import { PLACES } from '@ld/the-queue-core'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { game } from '@/lib/game/game'
import { HOME } from '@/lib/places'
import { atPlace, withMoney } from './testing'

const SPEEDS = [1, 60, 600]
const HOUR = 60 * 60

/** For trying the game out: speed time up, go anywhere, get rich, or be away overnight. Never in a release build. */
export default function TestingPanel() {
  const navigate = useNavigate()
  const [speed, setSpeed] = useState(() => game.getSpeed())
  const toQueue = () => void navigate(HOME)

  return (
    <section data-testing aria-label="Testing" className="rounded-box bg-white px-4 py-3">
      <h2 className="text-lg font-bold">Testing</h2>
      <p className="text-[0.9375rem]">Only in test builds. Time goes back to normal when the app’s closed.</p>
      <div role="group" aria-label="How fast time goes" className="grid grid-cols-3 gap-2 py-3">
        {SPEEDS.map(times => (
          <button
            key={times}
            type="button"
            aria-pressed={speed === times}
            className={`btn min-h-12 ${speed === times ? 'btn-primary' : 'btn-accent'}`}
            onClick={() => {
              game.setSpeed(times)
              setSpeed(times)
            }}
          >
            {`× ${times}`}
          </button>
        ))}
      </div>
      <div role="group" aria-label="Jump to a place" className="flex flex-col gap-2 pb-2">
        {PLACES.map(({ name }, place) => (
          <button
            key={name}
            type="button"
            className="btn btn-accent min-h-12"
            onClick={() => {
              game.replace(save => atPlace(save, place))
              toQueue()
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <ul className="-mx-4 divide-y divide-ink/20">
        <SettingsRow label="Add money" description="A hundred times what’s in the tin" onClick={() => game.replace(withMoney)} />
        <SettingsRow
          label="Pretend to be away eight hours"
          onClick={() => {
            game.pretendAway(8 * HOUR)
            toQueue()
          }}
        />
        <SettingsRow label="Pay for the rest" onClick={() => game.setPaid()} />
        <SettingsRow label="Hand the purchase back" onClick={() => game.replace(save => ({ ...save, paid: false, offered: false }))} />
        <SettingsRow
          label="Start from the very beginning"
          destructive
          onClick={() => {
            void game.reset()
            toQueue()
          }}
        />
      </ul>
    </section>
  )
}
