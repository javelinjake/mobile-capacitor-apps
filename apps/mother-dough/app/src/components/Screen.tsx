import type { ReactNode } from 'react'
import { MobileShell } from '@ld/mobile-ui'
import { useBackButton } from '@ld/native/react'
import { closeTopDialog } from '@ld/react-utils'
import { BackIcon } from './icons'

/** As wide as anything gets, in the middle of a tablet. */
export const COLUMN = 'mx-auto w-full max-w-[32rem]'

/** Back, in its corner. */
export function BackButton({ onBack }: { onBack: () => void }) {
  return <button type="button" className="btn btn-corner shrink-0" aria-label="Back" onClick={onBack}><BackIcon /></button>
}

/** The name of a screen, with Back on the left. */
export function TitleBar({ title, onBack }: { title: string, onBack: () => void }) {
  return (
    <header className={`z-10 flex shrink-0 items-center gap-3.5 px-5 pb-2 ${COLUMN}`} style={{ paddingTop: 'calc(var(--safe-top) + 1.25rem)' }}>
      <BackButton onBack={onBack} />
      <h1 className="min-w-0 flex-1 text-[1.75rem]">{title}</h1>
    </header>
  )
}

/**
 * A whole screen. Android’s Back button closes an open sheet first, then does the same as the one at the top. With
 * nowhere to go back to, the app goes to the background.
 */
export function Screen({ children, onBack }: { children: ReactNode, onBack?: () => void }) {
  function goBack() {
    if (closeTopDialog())
      return true
    onBack?.()
    return onBack !== undefined
  }
  useBackButton({ onBack: () => void goBack(), onExit: goBack })

  return <MobileShell background="bg-gingham" insetBottom={false}>{children}</MobileShell>
}

/** The part of a screen that scrolls. With nothing in it to press, a keyboard has to be able to reach it to scroll it. */
export function ScreenBody({ children, isOnlyWords = false, className = '' }: { children: ReactNode, isOnlyWords?: boolean, className?: string }) {
  return (
    <main tabIndex={isOnlyWords ? 0 : undefined} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain">
      <div className={`flex min-h-full flex-col px-5 pt-2 ${COLUMN} ${className}`} style={{ paddingBottom: 'calc(var(--safe-bottom) + 1.25rem)' }}>{children}</div>
    </main>
  )
}

/** What a screen is for, in buttons, under the part that scrolls. */
export function ScreenActions({ children }: { children: ReactNode }) {
  return <div className={`z-10 flex shrink-0 flex-col gap-2.5 px-5 pt-3 ${COLUMN}`} style={{ paddingBottom: 'calc(var(--safe-bottom) + 1.25rem)' }}>{children}</div>
}
