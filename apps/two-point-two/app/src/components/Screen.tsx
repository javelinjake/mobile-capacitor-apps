import type { ReactNode } from 'react'
import { MobileShell } from '@ld/mobile-ui'
import { useBackButton } from '@ld/native/react'
import { BackIcon } from './icons'

/** A round white button: Back, Close or Settings. */
export function RoundButton({ label, onPress, children }: { label: string, onPress: () => void, children: ReactNode }) {
  return <button type="button" aria-label={label} className="btn h-12 min-h-0 w-12 shrink-0 rounded-full bg-white p-0 text-tar" onClick={onPress}>{children}</button>
}

/** The name of a screen, with Back beside it. */
export function TitleBar({ title, onBack }: { title: string, onBack: () => void }) {
  return (
    <header className="flex shrink-0 items-center gap-3.5 px-5 pb-3" style={{ paddingTop: 'calc(var(--safe-top) + 1.25rem)' }}>
      <RoundButton label="Back" onPress={onBack}><BackIcon /></RoundButton>
      <h1 className="min-w-0 flex-1 text-[min(1.625rem,6.6vw)]">{title}</h1>
    </header>
  )
}

/** Closes the sheet or dialog on top, if there is one. Each of them already closes on Escape. */
function closeTopSheet(): boolean {
  const sheet = [...document.querySelectorAll('[aria-modal="true"]')].at(-1)
  sheet?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  return sheet !== undefined
}

/**
 * A whole screen, as wide as a phone at most. Android's Back button closes an open sheet first, then does the same as the
 * one at the top. `onBack` is left out only where there is nowhere to go back to, and then the app goes to the background.
 */
export function Screen({ children, onBack, insetBottom = true }: { children: ReactNode, onBack?: () => void, insetBottom?: boolean }) {
  function goBack() {
    if (closeTopSheet())
      return true
    onBack?.()
    return onBack !== undefined
  }
  useBackButton({ onBack: () => void goBack(), onExit: goBack })

  return <MobileShell column background="bg-pit text-tar" insetBottom={insetBottom}>{children}</MobileShell>
}

/** The part of a screen that scrolls. It can be reached by keyboard, because not every one has a button in it to go to. */
export function ScreenBody({ children, className = '' }: { children: ReactNode, className?: string }) {
  return <main tabIndex={0} className={`relative flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden overscroll-contain px-5 pb-4 pt-1 focus-visible:-outline-offset-4 ${className}`}>{children}</main>
}

/** The buttons at the bottom of a screen, which never scroll away. */
export function Actions({ children, className = '' }: { children: ReactNode, className?: string }) {
  return <div className={`flex shrink-0 flex-col gap-3 px-5 pb-4 pt-2 ${className}`}>{children}</div>
}
