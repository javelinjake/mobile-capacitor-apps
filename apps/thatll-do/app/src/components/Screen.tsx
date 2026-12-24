import type { ReactNode } from 'react'
import { MobileShell } from '@ld/mobile-ui'
import { useBackButton } from '@ld/native/react'
import { BackIcon } from './icons'

/** A round white button at the top of a screen: Back, Pause, Settings. */
export function RoundButton({ label, onPress, children }: { label: string, onPress: () => void, children: ReactNode }) {
  return <button type="button" aria-label={label} className="btn h-12 min-h-0 w-12 shrink-0 rounded-full border-0 bg-base-100 p-0 text-ink" onClick={onPress}>{children}</button>
}

export const BackButton = ({ onBack }: { onBack: () => void }) => <RoundButton label="Back" onPress={onBack}><BackIcon /></RoundButton>

/** The name of a screen, with Back on the left. */
export function TitleBar({ title, onBack, children }: { title: string, onBack: () => void, children?: ReactNode }) {
  return (
    <header className="z-10 flex shrink-0 items-center gap-3 px-3.5 pb-2" style={{ paddingTop: 'calc(var(--safe-top) + 0.875rem)' }}>
      <BackButton onBack={onBack} />
      <h1 className="min-w-0 flex-1 truncate text-[1.875rem] font-extrabold leading-tight">{title}</h1>
      {children}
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
 * A whole screen. What is on it is no wider than a phone, unless `isWide`. Android's Back button closes an open sheet
 * first, then does the same as the one at the top.
 */
export function Screen({ children, onBack, behind, isWide = false, insetBottom = true, background = 'bg-meadow' }: {
  children: ReactNode
  onBack?: () => void
  /** A picture behind everything, right to the edges. */
  behind?: ReactNode
  isWide?: boolean
  insetBottom?: boolean
  background?: string
}) {
  function goBack() {
    if (closeTopSheet())
      return true
    onBack?.()
    // With nowhere to go back to, the app goes to the background.
    return onBack !== undefined
  }
  useBackButton({ onBack: () => void goBack(), onExit: goBack })

  return (
    <MobileShell background={background} insetBottom={insetBottom}>
      {behind}
      {isWide ? children : <div className="relative mx-auto flex min-h-0 w-full max-w-[34rem] flex-1 flex-col">{children}</div>}
    </MobileShell>
  )
}

/** The part of a screen that scrolls. */
export function ScreenBody({ children, className = '' }: { children: ReactNode, className?: string }) {
  return <main className={`relative flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-[1.125rem] pb-4 pt-2 ${className}`}>{children}</main>
}

/** What a screen is for, in buttons, under the part that scrolls. */
export function ScreenActions({ children }: { children: ReactNode }) {
  return <div className="z-10 flex shrink-0 flex-col gap-2 px-[1.125rem] pb-5 pt-2 short:pb-2.5">{children}</div>
}
