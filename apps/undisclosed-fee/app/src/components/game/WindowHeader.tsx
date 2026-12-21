import type { ReactNode } from 'react'
import { AppBar } from '@ld/mobile-ui'
import { Countdown } from '@ld/ui'
import { useNavigate } from 'react-router'

/**
 * Every screen's header: the yellow banner with the screen's name, and on the right the live countdown to midnight
 * ("Window shuts"), the screen's own `actions` (an icon button or two: share), or else the wordmark.
 *
 * At the left, Back when the screen has one, then Home (to Today) on every screen but the tab screens (Today,
 * Leagues, Past days, Profile: the tab bar is already the way home) and a question being answered (`home={false}`):
 * a few screens deep, Back alone is how players got lost (docs/mobile-ux.md).
 */
export function WindowHeader({ title, closesAt, now, onBack, onClosed, actions, home = true }: { title: string, closesAt?: number, now?: number, onBack?: () => void, onClosed?: () => void, actions?: ReactNode, home?: boolean }) {
  const navigate = useNavigate()
  return (
    <AppBar
      variant="banner"
      title={title}
      onBack={onBack}
      onHome={home ? () => navigate('/today') : undefined}
      sub={closesAt ? 'Window shuts' : undefined}
      end={closesAt
        ? <Countdown to={closesAt} now={now} onDone={onClosed} className="text-2xl font-semibold leading-none text-primary" />
        : actions
          ? <div className="-mr-2 flex items-center">{actions}</div>
          // The wordmark is decoration: with Home at the left the title needs its room more.
          : home
            ? undefined
            : (
                <span className="ld-label text-right text-xs leading-tight text-base-content/70">
                  Undisclosed
                  <br />
                  Fee
                </span>
              )}
    />
  )
}
