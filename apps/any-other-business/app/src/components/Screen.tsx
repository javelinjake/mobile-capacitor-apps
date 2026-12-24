import type { ReactNode } from 'react'
import { MobileShell } from '@ld/mobile-ui'
import { useBackButton } from '@ld/native/react'
import { closeTopDialog } from '@ld/react-utils'
import { BackIcon, CloseIcon } from './icons'

interface ScreenProps {
  children: ReactNode
  onBack?: () => void
  /** The page’s colour. The blue of the chamber, with or without its floor, or a sheet of paper. */
  background?: 'bg-chamber' | 'bg-chamber-floor' | 'bg-paper'
}

/** A whole screen. Android's Back button closes an open sheet first, then does the same as the button at the top. */
export function Screen({ children, onBack, background = 'bg-chamber' }: ScreenProps) {
  function goBack() {
    if (closeTopDialog())
      return true
    onBack?.()
    // With nowhere to go back to, the app goes to the background.
    return onBack !== undefined
  }
  useBackButton({ onBack: () => void goBack(), onExit: goBack })

  return <MobileShell column background={background}>{children}</MobileShell>
}

/** The name at the top of a screen, with the way out on the left. */
export function TitleBar({ title, onBack, icon = 'back' }: { title?: string, onBack: () => void, icon?: 'back' | 'close' }) {
  return (
    <header className="z-10 flex shrink-0 items-center px-2 text-white" style={{ paddingTop: 'calc(var(--safe-top) + 0.5rem)' }}>
      <button type="button" className="btn btn-ghost btn-square h-12 w-12 shrink-0 p-0" aria-label={icon === 'back' ? 'Back' : 'Close'} onClick={onBack}>
        {icon === 'back' ? <BackIcon /> : <CloseIcon />}
      </button>
      {title ? <h1 className="shrink-0 grow whitespace-nowrap text-center text-[clamp(1.1875rem,5.7vw,1.375rem)] font-bold leading-tight">{title}</h1> : <span className="flex-1" />}
      {/* As wide as the button, so the name sits in the middle. A long name can use it up. */}
      <span className="w-12" />
    </header>
  )
}

/** The part of a screen that scrolls. It can be reached with a keyboard, which is how it is scrolled without a finger. */
export function ScreenBody({ children, className = '' }: { children: ReactNode, className?: string }) {
  return <main tabIndex={0} className={`relative flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-[1.125rem] pb-5 pt-3 text-white ${className}`}>{children}</main>
}

/** The buttons at the bottom of a screen. They never scroll away. */
export function ScreenFoot({ children, className = '' }: { children: ReactNode, className?: string }) {
  return <footer className={`flex shrink-0 gap-2.5 px-[1.125rem] pb-4 pt-3 short:pb-3 ${className}`}>{children}</footer>
}
