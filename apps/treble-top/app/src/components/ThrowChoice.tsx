import { SegmentedControl } from '@ld/mobile-ui'
import { changeSettings, useSettings } from '@/lib/save/game'
import { telemetry } from '@/lib/services/telemetry'

/** Flick or tap. In Settings, and wherever somebody might find out that they can’t do the other one. */
export function ThrowChoice() {
  const { tapToThrow } = useSettings()

  function choose(mode: string) {
    changeSettings({ tapToThrow: mode === 'tap' })
    telemetry.track('throw_mode', { mode: mode === 'tap' ? 'tap' : 'flick' })
  }

  return (
    <SegmentedControl
      label="How to throw"
      options={[{ value: 'flick', label: 'Flick' }, { value: 'tap', label: 'Tap' }]}
      value={tapToThrow ? 'tap' : 'flick'}
      onChange={choose}
    />
  )
}
