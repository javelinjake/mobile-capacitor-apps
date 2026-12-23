import type { CSSProperties, ReactNode } from 'react'
import { useVisibleViewport } from '@ld/react-utils'
import { Icon, IconButton } from '@ld/ui'
import { createContext, use, useRef } from 'react'
import { Link, useMatch } from 'react-router'
import { KeepPlaceContext, TAB_LINK_STATE, useKeptPlace } from './kept-place'

export interface TabBarItem {
  to: string
  label: string
  /** A count shown on the tab, such as things waiting. Nothing is shown for 0 or when left out. */
  badge?: number
  /** Drawn above the label. Decorative: the label names the tab. */
  icon?: ReactNode
  /**
   * Why the tab cannot be opened yet ("Opens after your first move"). The tab stays in its place, dimmed with a lock,
   * and tapping it calls the bar's `onLockedPress` instead of going anywhere, so the player learns how to open it.
   */
  locked?: string
  /** Where tapping the tab goes when it is already the open one. Leave out to stay. A docked sheet uses this to close. */
  activeTo?: string
}

/** Whether the shell around a footer keeps the bottom inset clear itself (`MobileShell` with `insetBottom`). */
const ShellInsetContext = createContext(false)

/**
 * The style for a bar at the very bottom of a screen (a tab bar) whose own colour should run down behind the home
 * indicator or gesture bar. It pads the bar by the bottom inset; inside a `MobileShell` that already keeps the inset
 * clear, it also pulls the bar down over the shell's spacer, so the inset is counted once. `BottomTabBar` uses it;
 * use it for an app's own tab bar too.
 */
export function useBottomInsetStyle(): CSSProperties {
  const shellInset = use(ShellInsetContext)
  return shellInset
    ? { paddingBottom: 'var(--safe-bottom)', marginBottom: 'calc(var(--safe-bottom) * -1)' }
    : { paddingBottom: 'var(--safe-bottom)' }
}

/**
 * A screen with a fixed height: the header and footer (the tab bar) stay put and only `ScreenContent` scrolls. With
 * a minimum height instead, a long screen grew the page and pushed the tab bar off the bottom. The shell is also the
 * box that absolutely positioned things are placed in and clipped to (a visually hidden label deep in a long list,
 * say): placed against the page instead, they made the page itself taller than the screen, so a drag on the tab bar
 * or past the end of a list scrolled the whole app.
 *
 * `column`: on a tablet or desktop browser the screen stays a phone-width column in the middle (header, content and
 * tab bar together) instead of stretching edge to edge. For apps designed portrait-first, such as games.
 *
 * The shell ends at the on-screen keyboard while a text field has focus (`useVisibleViewport`), so a field docked at
 * the bottom of a screen stays above it.
 *
 * `insetBottom` (on by default): keeps the last thing on screen clear of the home indicator or gesture bar, on every
 * screen, tab bar or not. `BottomTabBar` (and anything using `useBottomInsetStyle`) paints its own colour into that
 * space instead of adding to it. Pass `false` only for a screen that handles the bottom inset itself: a full-bleed
 * canvas, or a footer that already pads by `--safe-bottom`.
 *
 * `keepPlace`: a screen left part-way down opens there again on Back or on a return to its tab, instead of at the top
 * (`useKeptPlace`). Set it on both the tabs' shell and the stack's.
 */
export function MobileShell({ children, footer, column = false, background = 'bg-base-200', insetBottom = true, keepPlace = false }: {
  children: ReactNode
  footer?: ReactNode
  column?: boolean
  /** The page colour class. Default `bg-base-200`; a theme whose page is its darkest colour can pass `bg-base-100`. */
  background?: string
  insetBottom?: boolean
  keepPlace?: boolean
}) {
  useVisibleViewport()
  const height = { height: 'var(--ld-visible-height, 100dvh)' }
  const content = <KeepPlaceContext value={keepPlace}>{children}</KeepPlaceContext>
  const bar = <ShellInsetContext value={insetBottom}>{footer}</ShellInsetContext>
  const inset = insetBottom ? <div aria-hidden="true" className="shrink-0" style={{ height: 'var(--safe-bottom)' }} /> : null
  if (!column) {
    return (
      <div className={`relative flex flex-col overflow-hidden ${background}`} style={height}>
        <div className="flex min-h-0 flex-1 flex-col">{content}</div>
        {bar}
        {inset}
      </div>
    )
  }
  return (
    <div className="relative overflow-hidden bg-base-300" style={height}>
      <div className={`mx-auto flex h-full w-full max-w-xl flex-col ${background} sm:border-x sm:border-base-content/10`}>
        <div className="flex min-h-0 flex-1 flex-col">{content}</div>
        {bar}
        {inset}
      </div>
    </div>
  )
}

export function SafeAreaView({ children, className = '' }: { children: ReactNode, className?: string }) {
  return (
    <div
      className={className}
      style={{
        paddingTop: 'var(--safe-top)',
        paddingBottom: 'var(--safe-bottom)',
        paddingLeft: 'var(--safe-left)',
        paddingRight: 'var(--safe-right)',
      }}
    >
      {children}
    </div>
  )
}

const SCREEN_CONTENT = 'relative flex-1 overflow-y-auto overscroll-contain px-4 py-4'

function KeptScreenContent({ children }: { children: ReactNode }) {
  const screen = useRef<HTMLElement>(null)
  useKeptPlace(screen)
  return <main ref={screen} className={SCREEN_CONTENT}>{children}</main>
}

/**
 * The part of a screen that scrolls. A scroll that reaches its end stops there instead of passing to the page. In a
 * `MobileShell` with `keepPlace` it opens where it was left on Back or on a return to its tab.
 */
export function ScreenContent({ children }: { children: ReactNode }) {
  return use(KeepPlaceContext) ? <KeptScreenContent>{children}</KeptScreenContent> : <main className={SCREEN_CONTENT}>{children}</main>
}

/**
 * A bar under `ScreenContent` that never scrolls: the screen's actions (Share, League table) stay in reach however
 * long the screen is. Put it after `ScreenContent`. Unlike `BottomActions` it is outside the scroll, so nothing
 * scrolls behind it.
 */
export function ScreenFooter({ children, className = '' }: { children: ReactNode, className?: string }) {
  return (
    <div className={`z-10 flex shrink-0 gap-2 border-t border-base-300 bg-base-100 px-4 py-3 ${className}`}>
      {children}
    </div>
  )
}

/**
 * The screen's main actions, pinned to the bottom of `ScreenContent` while everything above them scrolls. Put it last
 * in the screen. It stays in the flow when the screen is short, and sticks to the bottom when the screen is long, so
 * the button is always in reach without scrolling to find it.
 */
export function BottomActions({ children, className = '' }: { children: ReactNode, className?: string }) {
  return (
    <div className={`sticky -bottom-4 z-10 -mx-4 -mb-4 mt-2 flex flex-col gap-2 border-t border-base-300 bg-base-200 px-4 py-3 ${className}`}>
      {children}
    </div>
  )
}

/** Home's look: an outline in the text colour on a see-through ground, so it reads as a button beside the banner. */
const HOME_TILE = 'border-2 border-base-content bg-transparent'

/**
 * The screen header. `default`: a plain bar with the title. `banner`: the title as a slanted bar in the primary colour
 * filling the width (a broadcast caption), with `sub` and `end` on the page background at the right.
 *
 * `onHome` puts a Home button at the left, after Back when there is one: a few screens deep, a row of Backs is how
 * people get lost (docs/mobile-ux.md, "Screen and safe areas"). Leave it off a screen with the tab bar: the tabs are
 * already the way home. Home is an outlined button and Back a bare one the same size, apart, so neither is hit for the
 * other.
 */
export function AppBar({
  title,
  onBack,
  onHome,
  end,
  variant = 'default',
  sub,
}: {
  title: string
  onBack?: () => void
  onHome?: () => void
  end?: ReactNode
  variant?: 'default' | 'banner'
  /** A second line: under the title (default), or the small text at the right (banner). */
  sub?: string
}) {
  if (variant === 'banner') {
    return (
      <header
        className="sticky top-0 z-20 flex items-stretch bg-base-100"
        style={{ paddingTop: 'var(--safe-top)', minHeight: 'calc(3.5rem + var(--safe-top))' }}
      >
        {onBack || onHome
          ? (
              // Back and Home are the same square, the full height of the banner, with a gap between, so a thumb lands on
              // the one it meant. Home has an outline (it leaves the screen); Back has none, the lighter of the two.
              <div className="flex shrink-0 items-stretch gap-2 pl-2 pr-3">
                {onBack
                  ? <button type="button" className="btn btn-ghost btn-square h-auto min-h-14 w-14 text-xl" onClick={onBack} aria-label="Back">←</button>
                  : null}
                {onHome
                  ? <button type="button" className={`btn btn-square h-auto min-h-14 w-14 ${HOME_TILE}`} onClick={onHome} aria-label="Home" title="Home"><Icon name="home" /></button>
                  : null}
              </div>
            )
          : null}
        {/* 30px from a 375px screen up, 23px at 320: on a smaller phone the type steps down with the width, so a title
            still fits beside Back, Home and an action rather than being cut. */}
        <h1 className="ld-banner ld-display ld-slide flex min-w-0 flex-1 items-center truncate bg-primary text-[clamp(1.25rem,calc(12.7vw_-_1.1rem),1.875rem)] text-primary-content">
          <span className="truncate">{title}</span>
        </h1>
        {sub || end
          ? (
              <div className="flex shrink-0 flex-col items-end justify-center gap-0.5 pl-2 pr-4">
                {sub ? <span className="ld-label text-xs text-base-content/70">{sub}</span> : null}
                {end}
              </div>
            )
          : null}
      </header>
    )
  }

  return (
    <header
      className="sticky top-0 z-20 flex items-center gap-2 border-b border-base-300 bg-base-100 px-2"
      style={{ paddingTop: 'var(--safe-top)', minHeight: 'calc(3.25rem + var(--safe-top))' }}
    >
      {onBack
        ? <button type="button" className="btn btn-ghost btn-circle min-h-11 min-w-11" onClick={onBack} aria-label="Back">←</button>
        // No back button: keep the title off the edge. A full button's width only when nothing sits on the right, so a
        // header with buttons there still has room for its title.
        : onHome ? null : <span className={end ? 'w-2' : 'w-11'} />}
      {onHome ? <IconButton icon="home" label="Home" className={HOME_TILE} onClick={onHome} /> : null}
      {sub
        ? (
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-lg">{title}</h1>
              <p className="truncate text-xs opacity-70">{sub}</p>
            </div>
          )
        : <h1 className="flex-1 truncate text-lg">{title}</h1>}
      {end}
    </header>
  )
}

/**
 * The main tabs. `default`: a 2px primary bar over the active tab. `bold`: a thicker marker (`--ld-tab-marker`, 4px),
 * the active label in the primary colour, larger caps labels. Use `bold` only where the primary colour passes
 * contrast on the tab bar's background.
 */
export function BottomTabBar({ items, variant = 'default', onLockedPress, replace = false }: {
  items: TabBarItem[]
  variant?: 'default' | 'bold'
  /** Called when a locked tab is tapped, to say what opens it. */
  onLockedPress?: (item: TabBarItem) => void
  /**
   * Tabs replace the current history entry instead of adding one. For a dock whose tabs are layers over one screen (a
   * game's sheets), so Back closes the open layer instead of walking back through every tab tapped before.
   */
  replace?: boolean
}) {
  const bold = variant === 'bold'
  const insetStyle = useBottomInsetStyle()
  return (
    <nav
      aria-label="Primary"
      className={`grid border-t border-base-300 ${bold ? 'border-t-2 bg-base-100' : 'bg-base-100'}`}
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))`, ...insetStyle }}
    >
      {items.map(item => <TabBarLink key={item.to} item={item} bold={bold} replace={replace} onLockedPress={onLockedPress} />)}
    </nav>
  )
}

function TabBarLink({ item, bold, replace, onLockedPress }: { item: TabBarItem, bold: boolean, replace: boolean, onLockedPress?: (item: TabBarItem) => void }) {
  // Open on its own path and below it (a tab's child screens), except a tab for the root, which would match everything.
  const active = useMatch({ path: item.to, end: item.to === '/' }) !== null
  const content = (
    <span className={`relative flex flex-col items-center ${item.icon ? 'gap-0.5' : ''}`}>
      {item.icon ? <span aria-hidden="true" className="flex size-6 items-center justify-center">{item.icon}</span> : null}
      <span className="flex items-center gap-1">
        {item.locked ? <span aria-hidden="true" className="text-[0.8em]">🔒</span> : null}
        {item.label}
      </span>
      {item.badge && item.badge > 0 && !item.locked
        ? <span className="absolute -right-4 -top-2 min-w-4 bg-secondary px-1 text-center text-[10px] leading-4 text-secondary-content" aria-label={`${item.badge} waiting`}>{item.badge > 9 ? '9+' : item.badge}</span>
        : null}
    </span>
  )
  // The active tab is marked by a bar in the theme's primary colour, not by coloured text: a brand colour on the page
  // background often fails contrast, and the bar carries no text-contrast requirement.
  const look = (isActive: boolean) => bold
    // One line whatever the phone: four tabs on a 320px screen leave 80px each, so the type steps down with the width
    // rather than a two-word label ("Past days") breaking in two and making its tab taller.
    ? `ld-label flex min-h-16 items-center justify-center whitespace-nowrap text-[clamp(0.8125rem,4.8vw,1.125rem)] ${isActive ? 'text-primary shadow-[inset_0_var(--ld-tab-marker,4px)_0_var(--color-primary)]' : 'text-base-content/70'}`
    : `flex min-h-11 items-center justify-center whitespace-nowrap border-t-2 text-sm ${isActive ? 'border-primary font-semibold' : 'border-transparent opacity-70'}`
  if (item.locked) {
    return (
      <button
        type="button"
        aria-disabled="true"
        aria-label={`${item.label}, locked. ${item.locked}`}
        className={`${look(false)} opacity-50`}
        onClick={() => onLockedPress?.(item)}
      >
        {content}
      </button>
    )
  }
  return (
    <Link to={active && item.activeTo !== undefined ? item.activeTo : item.to} replace={replace} state={TAB_LINK_STATE} aria-current={active ? 'page' : undefined} className={look(active)}>
      {content}
    </Link>
  )
}

export function StackTransition({ children }: { children: ReactNode }) {
  return <div className="ld-fade-in flex min-h-0 flex-1 flex-col">{children}</div>
}
