import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { AboutSettings } from '../../src'

describe('aboutSettings', () => {
  it('lists the pages whose address is set, opens them, and ends with the version', () => {
    const onOpen = vi.fn()
    render(
      <AboutSettings
        links={[
          { label: 'Privacy policy', url: ' https://example.com/privacy ' },
          { label: 'Terms of use', url: '' },
          { label: 'Help and support' },
        ]}
        version="1.4.0"
        build="37"
        platform="ios"
        onOpen={onOpen}
      />,
    )
    expect(screen.getByRole('region', { name: 'About' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Terms of use/ })).toBeNull()
    expect(screen.queryByRole('button', { name: /Help and support/ })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /Privacy policy/ }))
    expect(onOpen).toHaveBeenCalledWith('https://example.com/privacy')
    expect(screen.getByText('1.4.0 (37) · ios')).toBeTruthy()
  })

  it('leaves out a build number and platform it was not given', () => {
    render(<AboutSettings links={[]} version="0.1.0" build="" platform="web" onOpen={vi.fn()} />)
    expect(screen.getByText('0.1.0 · web')).toBeTruthy()
    expect(screen.getAllByRole('listitem')).toHaveLength(1)
  })

  it('shows notes under the block, such as a credit for the app\'s data', () => {
    render(<AboutSettings links={[]} version="0.1.0" notes={['Facts from Wikipedia, CC BY-SA 4.0.']} onOpen={vi.fn()} />)
    expect(screen.getByText('Facts from Wikipedia, CC BY-SA 4.0.')).toBeTruthy()
  })
})
