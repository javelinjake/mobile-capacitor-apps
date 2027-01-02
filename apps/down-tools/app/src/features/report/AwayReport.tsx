import type { AwayReport as Report } from '@ld/down-tools-core'
import { BALANCE, depthAt } from '@ld/down-tools-core'
import { formatNumber } from '@ld/utils/number/format-number'
import { CentrePanel, Figures } from '@/lib/CentrePanel'
import { duration, metres, money } from '@/lib/game/display'
import { Picture } from '@/lib/pictures'

/** Finds shown by picture; past these, how many more there were. */
const SHOWN = 10

/**
 * What they dug while the player was away. Already paid: the money is in hand before this shows, and one tap puts it
 * away. Kept in the save until then, so an app closed before reading it shows it once more.
 */
export function AwayReport({ report, crewed, onDismiss }: { report: Report, crewed: boolean, onDismiss: () => void }) {
  const kinds = [...new Set(report.finds)]
  const down = Math.max(0, depthAt(BALANCE, report.to) - depthAt(BALANCE, report.from))
  return (
    <CentrePanel
      id="away"
      title={crewed ? 'They kept digging' : 'You kept digging'}
      actions={<button type="button" data-press data-testid="away-done" className="dt-key min-h-14 text-xl font-extrabold" onClick={onDismiss}>Back to work</button>}
    >
      <p className="text-lg leading-snug text-base-content/85">{`You were away for ${duration(report.ms)}.`}</p>
      <Figures
        figures={[
          ['Came in', money(report.earned)],
          ['Further down', metres(down)],
          ...(report.finds.length > 0 ? [['Things found', formatNumber(report.finds.length)] as const] : []),
          ...(report.daves > 0 ? [['Overtook Dave', report.daves === 1 ? 'Once' : `${formatNumber(report.daves)} times`] as const] : []),
        ]}
      />
      {kinds.length > 0
        ? (
            <div className="flex flex-wrap items-center gap-1">
              {kinds.slice(0, SHOWN).map(find => <Picture key={find} name={`find_${find}`} className="size-12" />)}
              {kinds.length > SHOWN ? <span className="dt-num px-1 text-lg font-bold">{`and ${formatNumber(kinds.length - SHOWN)} more`}</span> : null}
            </div>
          )
        : null}
    </CentrePanel>
  )
}
