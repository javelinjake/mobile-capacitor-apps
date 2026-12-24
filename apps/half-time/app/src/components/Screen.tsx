import type { ReactNode } from 'react'
import { MobileShell } from '@ld/mobile-ui'
import { useBackButton } from '@ld/native/react'
import { BackIcon } from './icons'

/** A round navy button at the top right: Settings, or Pause. */
export function RoundButton({ label, onPress, children }: { label: string, onPress: () => void, children: ReactNode }) {
  return <button type="button" aria-label={label} className="btn btn-neutral h-12 min-h-0 w-12 shrink-0 rounded-full p-0 wide:h-14 wide:w-14" onClick={onPress}>{children}</button>
}

/** The name of a screen, with Back on the left. */
export function TitleBar({ title, onBack }: { title: string, onBack: () => void }) {
  return (
    <header className="z-10 flex shrink-0 items-center px-3" style={{ paddingTop: 'calc(var(--safe-top) + 0.5rem)' }}>
      <button type="button" className="btn btn-ghost h-12 w-12 shrink-0 p-0" aria-label="Back" onClick={onBack}><BackIcon /></button>
      <h1 className="min-w-0 flex-1 truncate text-center text-[1.375rem] font-extrabold">{title}</h1>
      <div className="w-12 shrink-0" />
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
 * A whole mint screen. What is on it is no wider than a phone, unless `isWide`. Android's Back button closes an open
 * sheet first, then does the same as the one at the top.
 */
export function Screen({ children, onBack, isWide = false, insetBottom = true }: { children: ReactNode, onBack?: () => void, isWide?: boolean, insetBottom?: boolean }) {
  function goBack() {
    if (closeTopSheet())
      return true
    onBack?.()
    // With nowhere to go back to, the app goes to the background.
    return onBack !== undefined
  }
  useBackButton({ onBack: () => void goBack(), onExit: goBack })

  return (
    <MobileShell background="bg-mint" insetBottom={insetBottom}>
      {isWide ? children : <div className="mx-auto flex min-h-0 w-full max-w-[34rem] flex-1 flex-col">{children}</div>}
    </MobileShell>
  )
}

/** The part of a screen that scrolls. */
export function ScreenBody({ children, className = '' }: { children: ReactNode, className?: string }) {
  return <main className={`relative flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-[1.125rem] pb-4 pt-3 ${className}`}>{children}</main>
}

/** What a screen is for, in buttons, under the part that scrolls. */
export function ScreenActions({ children }: { children: ReactNode }) {
  return <div className="z-10 flex shrink-0 flex-col gap-2.5 px-[1.125rem] pb-4 pt-2 short:pb-2.5">{children}</div>
}
