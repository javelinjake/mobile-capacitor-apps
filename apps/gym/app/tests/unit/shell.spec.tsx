import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { RouterProvider } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { WorkoutProvider } from '@/app/WorkoutProvider'
import { createWorkoutController } from '@/lib/workout/controller'
import { router } from '@/routes/router'
import { fixture } from './workout-fixtures'

const saved = new Map<string, string>()

// The first-run cards, seen already, except in the test about them.
beforeEach(() => {
  saved.set('gym-welcome', 'seen')
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => saved.set(key, value),
  })
})

afterEach(() => {
  cleanup()
  saved.clear()
  vi.unstubAllGlobals()
})

function open(db = fixture()) {
  render(<WorkoutProvider controller={createWorkoutController(db.repository())}><RouterProvider router={router} /></WorkoutProvider>)
  return db
}

it('opens the picker without creating a session; saves a set and recovers and corrects it after reopening', async () => {
  await router.navigate('/')
  const db = open()
  fireEvent.click(await screen.findByRole('link', { name: 'Start empty workout' }))
  expect(await db.repository().read()).toBeNull()
  fireEvent.click(await screen.findByRole('button', { name: 'Barbell Bench press' }))
  const weight = await screen.findByRole('textbox', { name: 'Total load (kg)' })
  fireEvent.change(weight, { target: { value: '40' } })
  fireEvent.click(screen.getByRole('button', { name: 'Log set 1' }))
  expect(await screen.findByText('8 × 40 kg')).toBeTruthy()
  cleanup()

  await router.navigate('/')
  open(db)
  expect(await screen.findByText('8 × 40 kg')).toBeTruthy()
  fireEvent.click(screen.getByRole('link', { name: 'Edit set 1, Bench press' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Decrease reps' }))
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
  expect(await screen.findByText('7 × 40 kg')).toBeTruthy()
  expect((await db.repository().read())?.moves[0]?.sets).toHaveLength(1)
})

it('preserves form input when storage fails, then saves on retry', async () => {
  await router.navigate('/')
  const db = open()
  fireEvent.click(await screen.findByRole('link', { name: 'Start empty workout' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Barbell Bench press' }))
  const weight = await screen.findByRole('textbox', { name: 'Total load (kg)' })
  fireEvent.change(weight, { target: { value: '42.5' } })
  db.failNext()
  fireEvent.click(screen.getByRole('button', { name: 'Log set 1' }))
  expect((await screen.findByRole('alert')).textContent).toContain('Could not save')
  expect((weight as HTMLInputElement).value).toBe('42.5')
  fireEvent.click(screen.getByRole('button', { name: 'Log set 1' }))
  expect(await screen.findByText('8 × 42.5 kg')).toBeTruthy()
})

it('keeps the original design illustration separate from training records', async () => {
  await router.navigate('/preview')
  const db = open()
  expect(await screen.findByText('20 kg bar + 10 kg each side')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Back to Today' }))
  expect(await screen.findByRole('link', { name: 'Start empty workout' })).toBeTruthy()
  expect(await db.repository().read()).toBeNull()
})

it('keeps the device preference separate from other apps', async () => {
  await router.navigate('/settings')
  open()
  fireEvent.click(await screen.findByRole('switch', { name: 'Vibration' }))
  expect(saved.get('gym-haptics')).toBe('off')
  expect([...saved.keys()]).toEqual(['gym-welcome', 'gym-haptics'])
})

it('finishes, saves and starts a fresh draft from History', async () => {
  await router.navigate('/')
  const db = open()
  fireEvent.click(await screen.findByRole('link', { name: 'Start empty workout' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Barbell Bench press' }))
  fireEvent.change(await screen.findByRole('textbox', { name: 'Total load (kg)' }), { target: { value: '40' } })
  fireEvent.click(screen.getByRole('button', { name: 'Log set 1' }))
  expect(await screen.findByText('8 × 40 kg')).toBeTruthy()
  fireEvent.click(screen.getByRole('link', { name: 'Finish workout' }))
  fireEvent.click(await screen.findByRole('button', { name: /^Finish/ }))
  const dialog = await screen.findByRole('dialog')
  fireEvent.click(within(dialog).getByRole('button', { name: 'Finish' }))
  expect(await screen.findByText('320 kg')).toBeTruthy()
  fireEvent.change(await screen.findByPlaceholderText('Push day'), { target: { value: 'Push day' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save workout' }))
  expect(await screen.findByRole('button', { name: 'Workout saved' })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: /^Finish/ }))
  fireEvent.click(await screen.findByRole('button', { name: 'Start Push day' }))
  expect((await screen.findByRole('textbox', { name: 'Total load (kg)' }) as HTMLInputElement).value).toBe('40')
  const lib = await db.repository().readLibrary()
  expect(lib.history).toHaveLength(1)
  expect(lib.active?.moves[0]?.sets).toHaveLength(0)
})
