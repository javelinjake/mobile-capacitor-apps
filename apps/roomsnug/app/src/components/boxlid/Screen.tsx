import type { ReactNode } from 'react'
import type { LogoSize } from './Logo'
import { MobileShell, ScreenFooter } from '@ld/mobile-ui'
import { createContext, use, useLayoutEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router'
import { APP_NAME } from '@/config/app.config'
import { useRoomStore } from '@/stores/room.store'
import { Logo } from './Logo'

/** Plain words at the top right: the room code, the question count, the turn. Not boxed, so it is not mistaken for a button. */
export function HeaderChip({ children }: { children: ReactNode }) {
  return <span className="whitespace-nowrap text-[13px] font-bold">{children}</span>
}

/**
 * The small logo at the top of a screen: a link home, except while seated in a room, where a stray tap must not drop
 * someone out of the game. Its clear space is trimmed at the sides, so the tiles line up with the content.
 */
function HeaderLogo({ size }: { size: LogoSize }) {
  const seated = useRoomStore(state => state.phase === 'in' || state.phase === 'reconnecting')
  const mark = <Logo size={size} className="-mx-[0.5em] -my-[0.25em]" />
  if (seated)
    return <div data-wordmark-room="" className="min-w-0 flex-1">{mark}</div>
  return (
    <div data-wordmark-room="" className="min-w-0 flex-1">
      <Link to="/" aria-label={`${APP_NAME} home`} className="inline-block rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-base-content">{mark}</Link>
    </div>
  )
}

/** Where a screen's actions go: its footer, or nowhere while that part of the screen is covered. */
type FooterSlot = { target: HTMLElement | null, claim: () => () => void } | 'covered' | null

const FooterContext = createContext<FooterSlot>(null)

/**
 * One screen: the theme's ground and pattern, 20px of padding, 14px between blocks, the logo and a chip on top.
 * The content scrolls if it has to, so nothing is clipped at large text sizes. The screen's actions go in
 * `ScreenActions`, anywhere inside it: they are shown in a footer under the content that never scrolls.
 *
 * The shell keeps the bottom clear of the home indicator; a `banner` keeps the top clear itself.
 */
export function Screen({ chip, actions, header, banner, children, label, logoSize = 'sm' }: {
  /** Text for the chip beside the wordmark. */
  chip?: ReactNode
  /** A control after the chip: the game menu. */
  actions?: ReactNode
  /** Replaces the whole top row. Pass null for none (Home has its own big logo). */
  header?: ReactNode | null
  /** A line across the very top: "Reconnecting". It sits under the status bar, so it pads the top inset itself. */
  banner?: ReactNode
  label?: string
  /** The header logo: `md` in the lobby, `sm` elsewhere. */
  logoSize?: LogoSize
  children: ReactNode
}) {
  const [target, setTarget] = useState<HTMLDivElement | null>(null)
  const [claims, setClaims] = useState(0)
  const slot = useMemo<FooterSlot>(() => ({
    target,
    claim: () => {
      setClaims(count => count + 1)
      return () => setClaims(count => count - 1)
    },
  }), [target])
  const footer = (
    // Hidden while nothing is in it, so a screen with no actions has no empty bar.
    <div className={claims > 0 ? 'contents' : 'hidden'}>
      {/* On the screen's own ground, so the footer and the space under it for the home indicator are one. */}
      <ScreenFooter className="flex-col bg-transparent!">
        <div ref={setTarget} className="flex flex-col gap-2 px-1" />
      </ScreenFooter>
    </div>
  )
  return (
    <MobileShell column background="rs-ground" footer={footer}>
      {banner}
      <main
        aria-label={label}
        className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto overscroll-contain px-5"
        style={{ paddingTop: banner ? '20px' : 'calc(20px + var(--safe-top))', paddingBottom: '20px' }}
      >
        <FooterContext value={slot}>
          {header === undefined
            ? (
                <div className="flex min-h-11 shrink-0 flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
                  <HeaderLogo size={logoSize} />
                  <div className="flex items-center gap-2">
                    {chip ? <HeaderChip>{chip}</HeaderChip> : null}
                    {actions}
                  </div>
                </div>
              )
            : header}
          {children}
        </FooterContext>
      </main>
    </MobileShell>
  )
}

/**
 * The screen's main actions (Done, Lock in, Play again, the host's Next), in the footer that never scrolls, so they
 * are in reach however long the screen is. Put it anywhere inside a `Screen`. Outside one, it is drawn where it is.
 */
export function ScreenActions({ children }: { children: ReactNode }) {
  const slot = use(FooterContext)
  const footer = slot === 'covered' ? null : slot
  useLayoutEffect(() => footer?.claim(), [footer])
  if (slot === 'covered')
    return null
  if (!footer)
    return <div className="flex flex-col gap-2">{children}</div>
  return footer.target ? createPortal(children, footer.target) : null
}

/**
 * Part of a screen kept but covered, such as a paused game under the paused card: it stays mounted (strokes not yet
 * sent, a piece being placed), hidden and out of reach, and its actions leave the footer meanwhile.
 */
export function Covered({ covered, children }: { covered: boolean, children: ReactNode }) {
  const slot = use(FooterContext)
  return (
    <FooterContext value={covered ? 'covered' : slot}>
      <div className={covered ? 'hidden' : 'contents'} inert={covered}>{children}</div>
    </FooterContext>
  )
}

/** A small capitals label over a heading, inside a panel. */
export function Heading({ label, children, size = 'md' }: { label?: ReactNode, children: ReactNode, size?: 'sm' | 'md' | 'lg' | 'xl' }) {
  const type = { sm: 'text-[21px]', md: 'text-2xl', lg: 'text-[28px]', xl: 'text-[34px]' }[size]
  return (
    <div className="flex min-w-0 flex-col gap-1">
      {label ? <span className="rs-label">{label}</span> : null}
      <h1 className={`ld-display leading-[1.15] ${type}`}>{children}</h1>
    </div>
  )
}
