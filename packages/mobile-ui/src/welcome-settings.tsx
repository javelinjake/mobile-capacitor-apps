import type { ReactNode } from 'react'
import { useId } from 'react'
import { ScreenContent, ScreenFooter } from './shell'

/**
 * A first-run screen of choices, before the app starts (before a game's "found your club", say): a few switches the
 * app passes in as rows (`SwitchRow`, or the app's own), every one already on the recommended setting, so Continue is
 * the only tap needed. It fills the screen under the header, with Continue in a footer that never scrolls. Show it
 * once (the app keeps a `createSeenFlag` from the native package), only choices that are also in Settings, and leave
 * out what the phone already decides (reduced motion). An app can turn it off (`welcome: false` in its app config).
 * docs/mobile-ux.md, "First choices".
 */
export function WelcomeSettings({
  title,
  intro,
  children,
  onDone,
  doneLabel = 'Continue',
  note = 'You can change these any time in Settings.',
  listClassName = 'flex flex-col divide-y divide-base-300 overflow-hidden rounded-box bg-base-200',
}: {
  /** The screen's heading: "Before you start". */
  title: string
  /** A line under it, if any. */
  intro?: ReactNode
  /** The rows: one switch or choice each. */
  children: ReactNode
  onDone: () => void
  doneLabel?: string
  /** Said under the rows. */
  note?: ReactNode
  /** The panel the rows sit in, for an app whose Settings rows have a look of their own. */
  listClassName?: string
}) {
  const headingId = useId()
  return (
    <>
      <ScreenContent>
        <section aria-labelledby={headingId} className="flex flex-col gap-4 py-2">
          <div className="flex flex-col gap-1">
            <h2 id={headingId} className="ld-display text-3xl">{title}</h2>
            {intro ? <p className="text-base-content/70">{intro}</p> : null}
          </div>
          <ul className={listClassName}>{children}</ul>
          {note ? <p className="px-1 text-sm text-base-content/70">{note}</p> : null}
        </section>
      </ScreenContent>
      <ScreenFooter>
        <button type="button" className="btn btn-primary ld-display min-h-14 w-full text-2xl" onClick={onDone}>{doneLabel}</button>
      </ScreenFooter>
    </>
  )
}
