import { act, render, screen } from '@testing-library/react'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import { useGoBack } from '../../src/router'

function Settings() {
  return <button type="button" onClick={useGoBack()}>Back</button>
}

function openAt(url: string) {
  window.history.replaceState(null, '', url)
  const router = createBrowserRouter([
    { path: '/', element: <p>Home</p> },
    { path: '/meeting', element: <p>Meeting</p> },
    { path: '/settings', element: <Settings /> },
  ])
  render(<RouterProvider router={router} />)
  return router
}

async function pressBack() {
  await act(async () => screen.getByRole('button', { name: 'Back' }).click())
}

beforeEach(() => {
  document.body.innerHTML = ''
})

describe('useGoBack', () => {
  it('goes home from the first screen opened, and cannot be sent back to it', async () => {
    const router = openAt('/settings')
    const entries = window.history.length
    await pressBack()
    expect(router.state.location.pathname).toBe('/')
    expect(window.history.length).toBe(entries)
  })

  it('goes back to where they came from', async () => {
    const router = openAt('/meeting')
    await act(() => router.navigate('/settings'))
    await pressBack()
    await screen.findByText('Meeting')
    expect(router.state.location.pathname).toBe('/meeting')
  })
})
