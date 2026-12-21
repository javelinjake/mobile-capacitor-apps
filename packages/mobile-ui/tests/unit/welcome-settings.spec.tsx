import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { SwitchRow } from '../../src/settings'
import { WelcomeSettings } from '../../src/welcome-settings'

function Sample({ onDone }: { onDone: () => void }) {
  const [sound, setSound] = useState(true)
  return (
    <WelcomeSettings title="Before you start" intro="A few choices." onDone={onDone}>
      <SwitchRow label="Sound effects" checked={sound} onChange={setSound} />
    </WelcomeSettings>
  )
}

describe('welcomeSettings', () => {
  it('shows the choices as they are, lets them change, and goes on with one tap', () => {
    const onDone = vi.fn()
    render(<Sample onDone={onDone} />)
    expect(screen.getByRole('region', { name: 'Before you start' })).toBeTruthy()
    const sound = screen.getByRole('switch', { name: 'Sound effects' }) as HTMLInputElement
    expect(sound.checked).toBe(true)
    fireEvent.click(sound)
    expect(sound.checked).toBe(false)
    expect(screen.getByText('You can change these any time in Settings.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(onDone).toHaveBeenCalledOnce()
  })

  it('keeps Continue in a footer outside the scrolling choices', () => {
    render(<Sample onDone={() => {}} />)
    const button = screen.getByRole('button', { name: 'Continue' })
    expect(screen.getByRole('region', { name: 'Before you start' }).contains(button)).toBe(false)
  })
})
