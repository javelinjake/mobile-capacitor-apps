import type { StageInsets } from '@/lib/race'
import { useState } from 'react'
import { BALANCE } from '@/lib/game/game'
import { BatteryIcon } from '@/lib/icons'

/**
 * A battery that has come loose and rolls across the race: press it before it goes for a bonus. With reduced motion it
 * stays in one place. Its path is set once, so a render never moves it.
 */
export function LooseBattery({ battery, insets, reducedMotion, onCatch }: {
  battery: { serial: number, leftMs: number, from: number }
  insets: StageInsets
  reducedMotion: boolean
  onCatch: (serial: number, clientX: number, clientY: number) => void
}) {
  const { staysMs } = BALANCE.battery
  const [path] = useState(() => ({ delay: battery.leftMs - staysMs, share: 0.15 + 0.55 * battery.from }))
  return (
    <div
      className="pointer-events-none absolute inset-x-0 z-10 h-16"
      style={{ top: `calc(${insets.top}px + (100% - ${insets.top + insets.bottom}px) * ${path.share})` }}
    >
      <div className={reducedMotion ? 'flex justify-center' : 'sb-roll'} style={reducedMotion ? undefined : { animationDuration: `${staysMs}ms`, animationDelay: `${path.delay}ms` }}>
        <button
          type="button"
          data-testid="battery"
          data-haptics="none"
          aria-label="Catch the loose battery for bonus coins"
          className="pointer-events-auto flex size-16 touch-none flex-col items-center justify-center"
          onPointerDown={event => onCatch(battery.serial, event.clientX, event.clientY)}
          onClick={(event) => {
            if (event.detail !== 0)
              return
            const box = event.currentTarget.getBoundingClientRect()
            onCatch(battery.serial, box.left + box.width / 2, box.top)
          }}
        >
          <BatteryIcon />
          <span className="text-sm font-bold leading-none text-primary" aria-hidden="true">Catch!</span>
        </button>
      </div>
    </div>
  )
}
