import type { ReactNode, Ref } from 'react'
import { MobileShell } from '@ld/mobile-ui'
import { useBackButton } from '@ld/native/react'
import { BackIcon } from './icons'

/** A round white button over the beach: Back, or Pause. */
export function RoundButton({ label, onPress, children }: { label: string, onPress: () => void, children: ReactNode }) {
  return <button type="button" aria-label={label} className="btn h-12 min-h-0 w-12 shrink-0 rounded-full bg-white p-0 text-ink shadow-none" onClick={onPress}>{children}</button>
}

/** The name of a screen on the panel's blue, with Back beside it. */
export function TitleBar({ title, onBack }: { title: string, onBack: () => void }) {
  return (
    <header className="mx-auto flex w-full max-w-[34rem] shrink-0 items-center gap-1 px-1.5 pb-1" style={{ paddingTop: 'calc(var(--safe-top) + 0.75rem)' }}>
      <button type="button" className="btn btn-ghost h-12 w-12 shrink-0 p-0" aria-label="Back" onClick={onBack}><BackIcon /></button>
      <h1 className="min-w-0 flex-1 truncate text-3xl">{title}</h1>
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
 * A whole screen. Android's Back button closes an open sheet first, then does the same as the one at the top. `onBack`
 * is left out only where there is nowhere to go back to, and then the app goes to the background.
 */
export function Screen({ children, onBack, background = 'bg-panel text-white', insetBottom = true }: { children: ReactNode, onBack?: () => void, background?: string, insetBottom?: boolean }) {
  function goBack() {
    if (closeTopSheet())
      return true
    onBack?.()
    return onBack !== undefined
  }
  useBackButton({ onBack: () => void goBack(), onExit: goBack })

  return <MobileShell background={background} insetBottom={insetBottom}>{children}</MobileShell>
}

/** The part of a screen that scrolls. */
export function ScreenBody({ children, className = '' }: { children: ReactNode, className?: string }) {
  return <main className={`mx-auto flex min-h-0 w-full max-w-[34rem] flex-1 flex-col overflow-y-auto overscroll-contain px-[1.125rem] pb-5 pt-2 ${className}`}>{children}</main>
}

/**
 * The deep blue panel at the bottom of a beach, where everything that can be pressed is. Its colour runs down behind the
 * home indicator.
 */
export function Panel({ children, ref, className = '', tone = 'bg-panel text-white' }: { children: ReactNode, ref?: Ref<HTMLDivElement>, className?: string, tone?: string }) {
  return (
    <div ref={ref} className={`absolute inset-x-0 bottom-0 rounded-t-[1.75rem] ${tone}`} style={{ paddingBottom: 'var(--safe-bottom)' }}>
      <div className={`mx-auto flex w-full max-w-[34rem] flex-col px-[1.125rem] ${className}`}>{children}</div>
    </div>
  )
}
