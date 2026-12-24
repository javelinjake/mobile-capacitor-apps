import type { ReactNode } from 'react'
import { MobileShell } from '@ld/mobile-ui'
import { useBackButton } from '@ld/native/react'
import { closeTopDialog } from '@ld/react-utils'
import { BackIcon } from './icons'

/** The name of a screen, with Back on the left. */
export function TitleBar({ title, onBack }: { title: string, onBack: () => void }) {
  return (
    <header className="z-10 flex shrink-0 items-center gap-1 pb-1 pl-2 pr-5" style={{ paddingTop: 'calc(var(--safe-top) + 0.625rem)' }}>
      <button type="button" className="btn btn-ghost h-12 min-h-0 w-12 shrink-0 p-0" aria-label="Back" onClick={onBack}><BackIcon /></button>
      <h1 className="big-words min-w-0 flex-1 text-[1.5625rem]">{title}</h1>
    </header>
  )
}

/**
 * A whole screen of striped wall, with what is on it no wider than a big phone. Android’s Back button closes an open
 * sheet first, then does the same as the one at the top.
 */
export function Screen({ children, onBack, insetBottom = true }: { children: ReactNode, onBack?: () => void, insetBottom?: boolean }) {
  function goBack() {
    if (closeTopDialog())
      return true
    onBack?.()
    // With nowhere to go back to, the app goes to the background.
    return onBack !== undefined
  }
  useBackButton({ onBack: () => void goBack(), onExit: goBack })

  return (
    <div data-theme="wall" className="text-base-content">
      <MobileShell background="striped" insetBottom={insetBottom}>
        <div className="mx-auto flex min-h-0 w-full max-w-[32rem] flex-1 flex-col">{children}</div>
      </MobileShell>
    </div>
  )
}

/** The part of a screen that scrolls. With nothing in it to press, a keyboard has to be able to reach it to scroll it. */
export function ScreenBody({ children, isOnlyWords = false, className = '' }: { children: ReactNode, isOnlyWords?: boolean, className?: string }) {
  return <main tabIndex={isOnlyWords ? 0 : undefined} className={`relative flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-5 pb-4 pt-3 ${className}`}>{children}</main>
}

/** What a screen is for, in buttons, under the part that scrolls. */
export function ScreenActions({ children }: { children: ReactNode }) {
  return <div className="z-10 flex shrink-0 flex-col gap-2 px-5 pb-4 pt-3 short:pb-2.5">{children}</div>
}

/** The gold heading over a part of a screen. */
export function PartHeading({ children }: { children: ReactNode }) {
  return <h2 className="big-words text-[1.1875rem] text-gold">{children}</h2>
}
