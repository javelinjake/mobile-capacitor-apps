import { getTheme } from '@ld/roomsnug-content/themes'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Logo } from '../../src/components/boxlid/Logo'

describe('the logo', () => {
  it('is read as the name, and leans the second d into the first', () => {
    const { container } = render(<Logo />)
    expect(screen.getByRole('img', { name: 'Muddle Club' })).toBeTruthy()
    expect(container.textContent).toBe('muddleclub')
    expect(container.querySelector('[data-lean]')?.textContent).toBe('d')
    expect(container.querySelector('[data-lean]')?.previousElementSibling?.textContent).toBe('mud')
  })

  it('pins a theme\'s emblem to the large logo only', () => {
    const emblem = getTheme('christmas').emblem
    expect(emblem).toBe('santa-hat')
    expect(render(<Logo size="lg" emblem={emblem} />).container.querySelector('svg')).not.toBeNull()
    expect(render(<Logo size="md" emblem={emblem} />).container.querySelector('svg')).toBeNull()
  })
})
