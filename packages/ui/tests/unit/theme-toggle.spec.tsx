import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ThemeToggle } from '../../src/primitives'

describe('themeToggle', () => {
  it('takes the dark theme name from the caller', () => {
    render(<ThemeToggle theme="night" darkTheme="night" onToggle={() => {}} />)
    expect(screen.getByRole('button', { name: 'Switch to light theme' }).textContent).toBe('Light')
  })

  it('offers dark from any other theme', () => {
    render(<ThemeToggle theme="dracula" darkTheme="night" onToggle={() => {}} />)
    expect(screen.getByRole('button', { name: 'Switch to dark theme' }).textContent).toBe('Dark')
  })
})
