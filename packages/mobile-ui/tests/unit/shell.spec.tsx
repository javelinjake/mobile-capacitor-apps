import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, useLocation, useNavigate } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { ActionSheet, AppBar, BottomSheet, BottomTabBar, MobileShell, ScreenContent, ScreenFooter } from '../../src'

describe('mobileShell bottom inset', () => {
  it('keeps the inset clear by default, and a tab bar paints into it instead of adding to it', () => {
    const { container } = render(
      <MemoryRouter>
        <MobileShell footer={<BottomTabBar items={[{ to: '/a', label: 'A' }]} />}>
          <p>Body</p>
        </MobileShell>
      </MemoryRouter>,
    )
    const nav = screen.getByRole('navigation', { name: 'Primary' })
    expect(nav.style.paddingBottom).toBe('var(--safe-bottom)')
    expect(nav.style.marginBottom).toBe('calc(var(--safe-bottom) * -1)')
    expect(container.querySelector('[aria-hidden="true"][style*="--safe-bottom"]')).not.toBeNull()
  })

  it('leaves the inset to the screen when switched off', () => {
    const { container } = render(
      <MemoryRouter>
        <MobileShell insetBottom={false} footer={<BottomTabBar items={[{ to: '/a', label: 'A' }]} />}>
          <p>Body</p>
        </MobileShell>
      </MemoryRouter>,
    )
    expect(screen.getByRole('navigation', { name: 'Primary' }).style.marginBottom).toBe('')
    expect(container.querySelector('[aria-hidden="true"][style*="--safe-bottom"]')).toBeNull()
  })
})

describe('appBar home button', () => {
  it.each(['default', 'banner'] as const)('puts Home after Back in the %s bar, and calls it', (variant) => {
    const onHome = vi.fn()
    render(<AppBar variant={variant} title="The Lads" onBack={() => {}} onHome={onHome} />)
    const buttons = screen.getAllByRole('button')
    expect(buttons.map(button => button.getAttribute('aria-label'))).toEqual(['Back', 'Home'])
    fireEvent.click(screen.getByRole('button', { name: 'Home' }))
    expect(onHome).toHaveBeenCalledOnce()
  })

  it('draws no Home button unless asked', () => {
    render(<AppBar variant="banner" title="Today" />)
    expect(screen.queryByRole('button', { name: 'Home' })).toBeNull()
  })
})

describe('bottomTabBar labels', () => {
  it.each(['default', 'bold'] as const)('keeps a two-word label on one line in the %s bar', (variant) => {
    render(
      <MemoryRouter>
        <BottomTabBar variant={variant} items={[{ to: '/a', label: 'Today' }, { to: '/b', label: 'Leagues' }, { to: '/c', label: 'Past days' }, { to: '/d', label: 'Profile' }]} />
      </MemoryRouter>,
    )
    const tab = screen.getByRole('link', { name: 'Past days' })
    expect(tab.className).toContain('whitespace-nowrap')
    // Four equal columns, none wider than its share.
    expect(screen.getByRole('navigation', { name: 'Primary' }).style.gridTemplateColumns).toBe('repeat(4, minmax(0, 1fr))')
  })
})

describe('bottomTabBar states', () => {
  it('marks the open tab, and sends a tab with somewhere to go when open there instead', () => {
    render(
      <MemoryRouter initialEntries={['/garage/car/3']}>
        <BottomTabBar items={[{ to: '/garage', label: 'Garage', activeTo: '/' }, { to: '/track', label: 'Track', activeTo: '/' }]} />
      </MemoryRouter>,
    )
    const garage = screen.getByRole('link', { name: 'Garage' })
    expect(garage.getAttribute('aria-current')).toBe('page')
    expect(garage.getAttribute('href')).toBe('/')
    expect(screen.getByRole('link', { name: 'Track' }).getAttribute('href')).toBe('/track')
    expect(screen.getByRole('link', { name: 'Track' }).getAttribute('aria-current')).toBeNull()
  })

  it('keeps a locked tab in place and says what opens it when tapped', () => {
    const onLockedPress = vi.fn()
    render(
      <MemoryRouter>
        <BottomTabBar
          items={[{ to: '/garage', label: 'Garage', icon: <svg /> }, { to: '/research', label: 'Research', locked: 'Opens after your first move', badge: 2 }]}
          onLockedPress={onLockedPress}
        />
      </MemoryRouter>,
    )
    expect(screen.queryByRole('link', { name: /Research/ })).toBeNull()
    const locked = screen.getByRole('button', { name: 'Research, locked. Opens after your first move' })
    expect(locked.getAttribute('aria-disabled')).toBe('true')
    expect(screen.queryByLabelText('2 waiting')).toBeNull()
    fireEvent.click(locked)
    expect(onLockedPress).toHaveBeenCalledWith(expect.objectContaining({ to: '/research' }))
  })

  it('can replace the history entry, so Back closes a layer instead of walking back through tabs', () => {
    function Where() {
      const location = useLocation()
      const navigate = useNavigate()
      return (
        <>
          <output>{location.pathname}</output>
          <button type="button" onClick={() => void navigate(-1)}>Back</button>
        </>
      )
    }
    render(
      <MemoryRouter initialEntries={['/', '/garage']} initialIndex={1}>
        <Where />
        <BottomTabBar replace items={[{ to: '/garage', label: 'Garage', activeTo: '/' }, { to: '/track', label: 'Track', activeTo: '/' }]} />
      </MemoryRouter>,
    )
    fireEvent.click(screen.getByRole('link', { name: 'Track' }))
    expect(screen.getByRole('status').textContent).toBe('/track')
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.getByRole('status').textContent).toBe('/')
  })

  it('treats a root tab as open only at the root', () => {
    render(
      <MemoryRouter initialEntries={['/settings']}>
        <BottomTabBar items={[{ to: '/', label: 'Home' }, { to: '/settings', label: 'Settings' }]} />
      </MemoryRouter>,
    )
    expect(screen.getByRole('link', { name: 'Home' }).getAttribute('aria-current')).toBeNull()
    expect(screen.getByRole('link', { name: 'Settings' }).getAttribute('aria-current')).toBe('page')
  })
})

describe('bottomSheet and the keyboard', () => {
  it('ends at the visible height the shell sets while the keyboard is up', () => {
    render(<BottomSheet open title="Sheet" onClose={() => {}}><input aria-label="Field" /></BottomSheet>)
    const overlay = screen.getByRole('dialog', { name: 'Sheet' }).parentElement!
    expect(overlay.style.height).toBe('var(--ld-visible-height, 100%)')
  })
})

describe('bottomSheet inside an animated block', () => {
  it('is drawn at the top of the page, so a moved or animated parent cannot box it in', () => {
    const { container } = render(
      <div style={{ transform: 'translateY(0)' }}>
        <BottomSheet open title="Which league?" onClose={() => {}}><p>Choices</p></BottomSheet>
      </div>,
    )
    const overlay = screen.getByRole('dialog', { name: 'Which league?' }).parentElement!
    expect(overlay.parentElement).toBe(document.body)
    expect(container.contains(overlay)).toBe(false)
  })
})

describe('actionSheet', () => {
  it('draws each choice as a solid button with its second line, and closes on a pick', () => {
    const onSelect = vi.fn()
    const onClose = vi.fn()
    render(
      <ActionSheet
        open
        title="Which league?"
        onClose={onClose}
        actions={[
          { label: 'The Lads', description: '2 of 4 played', onSelect },
          { label: 'Leave', destructive: true, onSelect: () => {} },
        ]}
      />,
    )
    const league = screen.getByRole('button', { name: 'The Lads 2 of 4 played' })
    expect(league.className).toContain('min-h-14')
    expect(league.className).toContain('btn-neutral')
    expect(league.className).not.toContain('btn-ghost')
    expect(screen.getByRole('button', { name: 'Leave' }).className).toContain('btn-error')
    fireEvent.click(league)
    expect(onSelect).toHaveBeenCalledOnce()
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('keeps a choice that cannot be made in its place, saying why, and does nothing on a tap', () => {
    const onSelect = vi.fn()
    const onClose = vi.fn()
    render(<ActionSheet open title="Before the match" onClose={onClose} actions={[{ label: 'Scout them', description: 'Done for this match', disabled: true, onSelect }]} />)
    const scout = screen.getByRole<HTMLButtonElement>('button', { name: 'Scout them Done for this match' })
    expect(scout.disabled).toBe(true)
    fireEvent.click(scout)
    expect(onSelect).not.toHaveBeenCalled()
    expect(onClose).not.toHaveBeenCalled()
  })
})

describe('screenFooter', () => {
  it('sits after the scrolling content, outside it, and does not shrink', () => {
    render(
      <>
        <ScreenContent><p>Long table</p></ScreenContent>
        <ScreenFooter><button type="button">Invite a mate</button></ScreenFooter>
      </>,
    )
    const footer = screen.getByRole('button', { name: 'Invite a mate' }).parentElement!
    expect(footer.className).toContain('shrink-0')
    expect(screen.getByRole('main').contains(footer)).toBe(false)
    expect(screen.getByRole('main').className).toContain('overflow-y-auto')
  })
})
