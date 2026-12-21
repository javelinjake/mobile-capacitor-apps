import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { SubmitButton } from '../../src'

describe('submitButton', () => {
  it('shows a neutral word while pending, so it suits a sign-in as well as a save', () => {
    const { rerender } = render(<SubmitButton label="Sign in" />)
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeTruthy()
    rerender(<SubmitButton label="Sign in" pending />)
    const button = screen.getByRole('button', { name: 'Please wait…' }) as HTMLButtonElement
    expect(button.disabled).toBe(true)
  })

  it('takes the pending label from the caller', () => {
    render(<SubmitButton label="Save" pending pendingLabel="Saving…" />)
    expect(screen.getByRole('button', { name: 'Saving…' })).toBeTruthy()
  })
})
