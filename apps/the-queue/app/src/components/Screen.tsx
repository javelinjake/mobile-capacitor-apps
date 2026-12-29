import type { ReactNode } from 'react'
import { MobileShell } from '@ld/mobile-ui'
import { setStatusBarAppearance } from '@ld/native'
import { useBackButton } from '@ld/native/react'
import { useEffect } from 'react'
import { STATUS_BAR } from '@/config/theme.config'
import { BackIcon } from './icons'

/** A round white button with a picture on it: Settings, Back, Close. */
export function RoundButton({ label, onPress, children, className = '' }: { label: string, onPress: () => void, children: ReactNode, className?: string }) {
  return <button type="button" aria-label={label} className={`btn btn-secondary h-12 min-h-0 w-12 shrink-0 rounded-full p-0 shadow-none ${className}`} onClick={onPress}>{children}</button>
}

/** Closes the dialog on top, if there is one. Each of them already closes on Escape. */
function closeTopDialog(): boolean {
  const dialog = [...document.querySelectorAll('[aria-modal="true"]')].at(-1)
  dialog?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  return dialog !== undefined
}

/**
 * A whole screen, no wider than a phone, on yellow or on ink. Android's Back button closes an open dialog first, then does the same as the one
 * at the top. With nowhere to go back to, the app goes to the background.
 */
export function Screen({ children, onBack, isDark = false }: { children: ReactNode, onBack?: () => void, isDark?: boolean }) {
  function goBack() {
    if (closeTopDialog())
      return true
    onBack?.()
    return onBack !== undefined
  }
  useEffect(() => void setStatusBarAppearance(isDark ? STATUS_BAR.dark : STATUS_BAR.yellow), [isDark])
  useBackButton({ onBack: () => void goBack(), onExit: goBack })

  return (
    <MobileShell background={isDark ? 'bg-ink' : 'bg-queue'}>
      <div className="relative mx-auto flex min-h-0 w-full max-w-[30rem] flex-1 flex-col">{children}</div>
    </MobileShell>
  )
}

/** The name of a screen, with Back on the left. */
export function TitleBar({ title, onBack }: { title: string, onBack: () => void }) {
  return (
    <header className="z-10 flex shrink-0 items-center gap-3.5 px-5 pb-3" style={{ paddingTop: 'calc(var(--safe-top) + 1.25rem)' }}>
      <RoundButton label="Back" onPress={onBack}><BackIcon /></RoundButton>
      <h1 className="min-w-0 flex-1 text-[1.8125rem] font-black leading-[1.05]">{title}</h1>
    </header>
  )
}

/** The part of a screen that scrolls. */
export function ScreenBody({ children, className = '' }: { children: ReactNode, className?: string }) {
  return <main className={`relative flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-5 pb-5 ${className}`}>{children}</main>
}
