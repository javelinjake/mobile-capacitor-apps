import type { ReactNode } from 'react'
import { MobileShell } from '@ld/mobile-ui'
import { useBackButton } from '@ld/native/react'
import { closeTopDialog } from '@ld/react-utils'
import { BackIcon } from './icons'

interface ScreenProps {
  children: ReactNode
  onBack?: () => void
  /** What is behind it all. */
  background?: string
  /** A screen whose own bottom goes down behind the home bar pads itself. */
  insetBottom?: boolean
}

/**
 * A whole screen, with what is on it no wider than a big phone. Android’s Back button closes an open sheet first, then
 * does the same as the one at the top.
 */
export function Screen({ children, onBack, background = 'cloth', insetBottom = true }: ScreenProps) {
  function goBack() {
    if (closeTopDialog())
      return true
    onBack?.()
    // With nowhere to go back to, the app goes to the background.
    return onBack !== undefined
  }
  useBackButton({ onBack: () => void goBack(), onExit: goBack })

  return (
    <div className="text-base-content">
      <MobileShell background={background} insetBottom={insetBottom}>{children}</MobileShell>
    </div>
  )
}

/** Keeps something in a column down the middle on an iPad. */
export const COLUMN = 'mx-auto w-full max-w-[32rem]'

/** The red board across the top, with the awning’s edge under it. */
export function TopBoard({ children }: { children: ReactNode }) {
  return (
    <header className="on-red relative z-10 shrink-0 bg-awning text-cream" style={{ paddingTop: 'var(--safe-top)' }}>
      <div className={`${COLUMN} flex h-[4.5rem] items-center gap-3.5 px-3 short:h-16`}>{children}</div>
      <div aria-hidden="true" className="awning absolute inset-x-0 top-full" />
    </header>
  )
}

/** The name of a screen, with Back on the left. */
export function TitleBar({ title, onBack }: { title: string, onBack: () => void }) {
  return (
    <TopBoard>
      <button type="button" className="btn h-12 min-h-0 w-12 shrink-0 bg-awning-dark p-0 text-cream" aria-label="Back" onClick={onBack}><BackIcon /></button>
      <h1 className="big-words min-w-0 flex-1 text-[1.75rem]">{title}</h1>
    </TopBoard>
  )
}

/** The part of a screen that scrolls. With nothing in it to press, a keyboard has to be able to reach it to scroll it. */
export function ScreenBody({ children, isOnlyWords = false, className = '' }: { children: ReactNode, isOnlyWords?: boolean, className?: string }) {
  return (
    <main tabIndex={isOnlyWords ? 0 : undefined} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain">
      <div className={`${COLUMN} flex min-h-full flex-col px-3 pb-4 pt-8 ${className}`}>{children}</div>
    </main>
  )
}

/** What a screen is for, in buttons, under the part that scrolls. */
export function ScreenActions({ children }: { children: ReactNode }) {
  return <div className={`${COLUMN} z-10 flex shrink-0 flex-col gap-2 px-4 pb-4 pt-3 short:pb-2.5`}>{children}</div>
}
