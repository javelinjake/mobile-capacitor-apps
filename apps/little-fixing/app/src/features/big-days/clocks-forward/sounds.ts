import type { clocksGame } from '@ld/little-fixing-core'
import type { ClockSound } from '@/lib/sound/small-clocks-forward'

/** What a clock does out loud when you have done something to it. The cuckoo’s are counted out by the page. */

type Toy = clocksGame.Toy

/** What it says that means no. */
const NOES = ['wrong', 'short', 'right', 'long', 'early', 'two-out']

const OWN: Partial<Record<clocksGame.AnyClockId, ClockSound>> = { station: 'clock-flaps', harbour: 'clock-wave' }

export function soundOf({ id, says, isOn }: Toy): ClockSound | null {
  if (isOn)
    return 'clock-on'
  if (id === 'cafe')
    return null
  if (id === 'kitchen' && says !== 'wrong')
    return 'clock-beep'
  return OWN[id] ?? (NOES.includes(says) || says.startsWith('not-') ? 'clock-no' : 'clock-tick')
}
