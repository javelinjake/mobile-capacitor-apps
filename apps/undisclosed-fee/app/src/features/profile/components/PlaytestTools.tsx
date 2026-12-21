import { SettingsGroup, SettingsRow } from '@ld/mobile-ui'
import { useToast } from '@ld/ui'
import { useQueryClient } from '@tanstack/react-query'
import { gameKeys } from '@/hooks/use-game'

const DAY = 24 * 60 * 60 * 1000

// A constant at build time: a live build drops this branch, so the mock (and the seed answers) never ship.
const loadMock = import.meta.env.VITE_DATA_MODE === 'live'
  ? null
  : () => Promise.all([import('@/lib/game/mock/game.mock'), import('@/lib/game/mock/mock-world')])

/** Mock and playtest builds only: move the clock and make the computer mates play, to see a whole day quickly. */
export function PlaytestTools() {
  const client = useQueryClient()
  const toast = useToast()
  const run = (label: string, action: (mock: typeof import('@/lib/game/mock/game.mock') & typeof import('@/lib/game/mock/mock-world')) => void, clockMoved = false) => {
    void loadMock?.().then(async ([game, world]) => {
      action({ ...game, ...world })
      // Moving the clock ages every copy kept on the device by that much, with no time passing on the phone: they
      // are dropped, as a real day's wait would have them held back (use-game.ts, `useCurrent`).
      if (clockMoved)
        await client.resetQueries({ queryKey: gameKeys.all })
      else
        await client.invalidateQueries({ queryKey: gameKeys.all })
      toast.push(label, 'success')
    })
  }
  if (!loadMock)
    return null
  return (
    <SettingsGroup label="Playtest tools" footer="Offline build only. Computer mates play from the seed questions.">
      <SettingsRow label="Mates play now" onClick={() => run('The mates have played', mock => mock.matesPlayNow())} />
      <SettingsRow label="Add computer mates" description="To every league with fewer than four" onClick={() => run('Mates added', mock => mock.addMates())} />
      <SettingsRow label="Skip to tomorrow" onClick={() => run('A day later', mock => mock.advanceClock(DAY), true)} />
      <SettingsRow label="Skip an hour" onClick={() => run('An hour later', mock => mock.advanceClock(DAY / 24), true)} />
    </SettingsGroup>
  )
}
