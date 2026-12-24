import type { ReactNode } from 'react'
import { MobileShell } from '@ld/mobile-ui'
import { useBackButton } from '@ld/native/react'
import { BackIcon } from './icons'

/** The names at the top of a screen, with Back on the left and room for one button on the right. */
export function TitleBar({ title, subtitle, onBack, end }: { title: string, subtitle?: string, onBack: () => void, end?: ReactNode }) {
  return (
    <header className="z-10 flex shrink-0 items-center px-2.5 text-tablecloth" style={{ paddingTop: 'calc(var(--safe-top) + 0.5rem)' }}>
      <button type="button" className="btn btn-ghost btn-square h-12 w-12 shrink-0 p-0" aria-label="Back" onClick={onBack}><BackIcon /></button>
      <div className="min-w-0 flex-1 text-center">
        <h1 className="ld-display truncate text-[1.5rem] leading-[1.15]">{title}</h1>
        {subtitle ? <p className="truncate text-[0.9375rem] font-normal text-mint">{subtitle}</p> : null}
      </div>
      <div className="flex h-12 w-12 shrink-0 items-center justify-center">{end}</div>
    </header>
  )
}

/** Closes the sheet or dialog on top, if there is one. Each of them already closes on Escape. */
function closeTopSheet(): boolean {
  const sheet = [...document.querySelectorAll('[aria-modal="true"]')].at(-1)
  sheet?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  return sheet !== undefined
}

/** A whole green screen. Android's Back button closes an open sheet first, then does the same as the one at the top. */
export function Screen({ children, onBack }: { children: ReactNode, onBack?: () => void }) {
  function goBack() {
    if (closeTopSheet())
      return true
    onBack?.()
    // With nowhere to go back to, the app goes to the background.
    return onBack !== undefined
  }
  useBackButton({ onBack: () => void goBack(), onExit: goBack })

  return <MobileShell column background="bg-marquee">{children}</MobileShell>
}

/** The part of a green screen that scrolls. */
export function ScreenBody({ children, className = '' }: { children: ReactNode, className?: string }) {
  return <main className={`relative flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-[1.125rem] pb-5 pt-3 text-tablecloth ${className}`}>{children}</main>
}
