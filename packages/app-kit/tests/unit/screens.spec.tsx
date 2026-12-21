import { act, fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { ForgotPasswordScreen, RegisterScreen, ResetPasswordScreen } from '../../src/auth-screens'
import { NotFoundScreen, useRouteTitle } from '../../src/router'

function show(element: React.ReactNode, url = '/') {
  const router = createMemoryRouter([{ path: '*', element }, { path: '/login', element: <p>Sign-in screen</p> }], { initialEntries: [url] })
  render(<RouterProvider router={router} />)
  return router
}

async function type(label: RegExp, value: string) {
  await act(async () => {
    fireEvent.change(screen.getByLabelText(label), { target: { value } })
  })
}

async function press(name: RegExp) {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name }))
  })
}

describe('forgotPasswordScreen', () => {
  it('asks for a link and says to check the email, or shows why it failed', async () => {
    const requestReset = vi.fn().mockRejectedValueOnce(new TypeError('Failed to fetch')).mockResolvedValue(undefined)
    show(<ForgotPasswordScreen requestReset={requestReset} />)
    await type(/email/i, 'ada@example.com')
    await press(/send reset link/i)
    expect((await screen.findByRole('alert')).textContent).toMatch(/offline/)
    await press(/send reset link/i)
    expect(await screen.findByRole('status')).toBeTruthy()
    expect(requestReset).toHaveBeenLastCalledWith('ada@example.com')
  })
})

describe('resetPasswordScreen', () => {
  it('offers a new link when the token is missing', () => {
    show(<ResetPasswordScreen completeReset={vi.fn()} />, '/reset-password')
    expect(screen.getByRole('heading', { name: /link expired/i })).toBeTruthy()
  })

  it('saves the new password with the token, then goes to sign in', async () => {
    const completeReset = vi.fn(async () => undefined)
    show(<ResetPasswordScreen completeReset={completeReset} />, '/reset-password?token=abc')
    await type(/new password/i, 'long-enough-1')
    await press(/save password/i)
    expect(completeReset).toHaveBeenCalledWith('abc', 'long-enough-1')
    expect(await screen.findByText('Sign-in screen')).toBeTruthy()
  })
})

describe('registerScreen', () => {
  it('uses the app\'s words for a guest saving their progress, and gives it whether it is linking', async () => {
    const beforeForm = vi.fn((linking: boolean) => <p>{linking ? 'One tap' : 'Fresh'}</p>)
    show(<RegisterScreen register={vi.fn()} guest={false} linkingTitle="Save to the cloud" linkingIntro={<p>Keep your club</p>} beforeForm={beforeForm} />, '/register?link=1')
    expect(screen.getByRole('heading', { name: 'Save to the cloud' })).toBeTruthy()
    expect(screen.getByText('Keep your club')).toBeTruthy()
    expect(screen.getByText('One tap')).toBeTruthy()
  })

  it('creates an account and says where the confirmation went', async () => {
    const register = vi.fn(async () => ({ needsVerification: true }))
    show(<RegisterScreen register={register} guest={false} />, '/register')
    expect(screen.getByRole('heading', { name: 'Create an account' })).toBeTruthy()
    await type(/name/i, 'Ada')
    await type(/email/i, 'ada@example.com')
    await type(/^password/i, 'long-enough-1')
    await press(/create account/i)
    expect(register).toHaveBeenCalledWith({ name: 'Ada', email: 'ada@example.com', password: 'long-enough-1' })
    expect((await screen.findByRole('status')).textContent).toContain('ada@example.com')
  })
})

describe('router pieces', () => {
  function Title() {
    return <h1>{useRouteTitle('Home')}</h1>
  }

  it('titles the screen from the deepest route that names one', () => {
    const router = createMemoryRouter([
      { path: '/', element: <Title />, handle: { title: 'Outer' }, children: [{ path: 'inner', element: null, handle: { title: 'Inner' } }] },
      { path: '/plain', element: <Title /> },
    ], { initialEntries: ['/inner'] })
    render(<RouterProvider router={router} />)
    expect(screen.getByRole('heading', { name: 'Inner' })).toBeTruthy()
  })

  it('says a page was not found', () => {
    render(<NotFoundScreen />)
    expect(screen.getByRole('heading', { name: /page not found/i })).toBeTruthy()
  })
})
