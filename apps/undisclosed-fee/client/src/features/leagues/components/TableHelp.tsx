import { formatFee } from '@ld/undisclosed-fee-core'
import { gameConfig } from '../../../config/client'

/** How the table on show works: read once, so it sits behind the (i) at the head of the table, not under it. */
export function TableHelp({ view, canOpen }: { view: 'today' | 'week', canOpen: boolean }) {
  const lines = view === 'today'
    ? [
        'Lowest spend wins the day.',
        'Level on spend? Fewer panic buys wins, then the faster time.',
        canOpen ? 'Tap a player to see their five.' : 'Play today\'s five, then tap a player to see theirs.',
        'One nudge a day for each mate who is yet to play.',
      ]
    : [
        'Monday to Sunday. Lowest spend over the week wins.',
        `A missed day counts as ${formatFee(gameConfig().missedDayFee)}, so skipping never beats playing.`,
        'Today counts once you have finished it.',
        'The week resets on Sunday night.',
      ]
  return (
    <ul className="flex flex-col gap-3 text-lg leading-snug">
      {lines.map(line => <li key={line}>{line}</li>)}
    </ul>
  )
}
