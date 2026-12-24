import type { ReactNode } from 'react'
import { MobileShell } from '@ld/mobile-ui'
import { useBackButton } from '@ld/native/react'
import { BackIcon } from './icons'

/** Closes the sheet or dialog on top, if there is one. Each of them already closes on Escape. */
function closeTopSheet(): boolean {
  const sheet = [...document.querySelectorAll('[aria-modal="true"]')].at(-1)
  sheet?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  return sheet !== undefined
}

/**
 * A whole navy screen, a phone wide on anything bigger. Android's Back button closes an open sheet first, then does the
 * same as the one at the top. With no `onBack` the app goes to the background.
 */
export function Screen({ children, onBack, insetBottom = true }: { children: ReactNode, onBack?: () => void, insetBottom?: boolean }) {
  function goBack() {
    if (closeTopSheet())
      return true
    onBack?.()
    return onBack !== undefined
  }
  useBackButton({ onBack: () => void goBack(), onExit: goBack })
  return <MobileShell column background="bg-tarmac" insetBottom={insetBottom}>{children}</MobileShell>
}

/** The name of a screen, with Back on the left. */
export function TitleBar({ title, onBack, end }: { title: string, onBack: () => void, end?: ReactNode }) {
  return (
    <header className="flex min-h-19 shrink-0 items-center gap-0.5 pl-1.5 pr-4.5 short:min-h-16" style={{ paddingTop: 'var(--safe-top)' }}>
      <BackButton onBack={onBack} />
      <h1 className="min-w-0 flex-1 truncate font-race text-[2.375rem] font-extrabold leading-tight">{title}</h1>
      {end}
    </header>
  )
}

export function BackButton({ onBack }: { onBack: () => void }) {
  return <button type="button" aria-label="Back" className="btn btn-ghost size-12 shrink-0 border-0 p-0 text-inherit" onClick={onBack}><BackIcon /></button>
}

/** The part of a screen that scrolls. */
export function ScreenBody({ children, className = '' }: { children: ReactNode, className?: string }) {
  return <main className={`relative flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-4.5 pb-5 ${className}`}>{children}</main>
}

/** What a screen is for, in buttons, under the part that scrolls. */
export function ScreenActions({ children, className = '' }: { children: ReactNode, className?: string }) {
  return <div className={`z-10 flex shrink-0 flex-col gap-2 px-4.5 pb-4.5 pt-2 short:pb-2.5 ${className}`}>{children}</div>
}
