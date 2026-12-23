import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { RouterProvider } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { WorkoutProvider } from '@/app/WorkoutProvider'
import { createWorkoutController } from '@/lib/workout/controller'
import { findExercise } from '@/lib/workout/exercises'
import { router } from '@/routes/router'
import { fixture } from './workout-fixtures'

// Findings from the 20 December quick-log UX review, each reproduced as it was found.

beforeEach(() => {
  vi.stubGlobal('localStorage', { getItem: (key: string) => key === 'gym-welcome' ? 'seen' : null, setItem: () => {} })
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function open(db = fixture()) {
  render(<WorkoutProvider controller={createWorkoutController(db.repository())}><RouterProvider router={router} /></WorkoutProvider>)
  return db
}

async function pick(name: string) {
  fireEvent.click(await screen.findByRole('link', { name: 'Start empty workout' }))
  fireEvent.click(await screen.findByRole('button', { name }))
}

it('search filters the page itself, with no popup, and Enter picks the first match', async () => {
  await router.navigate('/')
  open()
  fireEvent.click(await screen.findByRole('link', { name: 'Start empty workout' }))
  const search = await screen.findByRole('searchbox', { name: 'Search exercises' })
  fireEvent.change(search, { target: { value: 'press ups' } })
  expect(screen.queryByRole('listbox')).toBeNull()
  expect(document.getElementById(search.getAttribute('aria-describedby')!)?.textContent).toBe('1 found')
  fireEvent.keyDown(search, { key: 'Enter' })
  expect(await screen.findByRole('button', { name: 'Log set 1' })).toBeTruthy()
  expect(screen.getByRole('heading', { name: /Push-ups/ })).toBeTruthy()
})

it('keeps the entered weight when reps are cleared and the load stepper is used', async () => {
  await router.navigate('/')
  open()
  await pick('Barbell Bench press')
  const weight = await screen.findByRole('textbox', { name: 'Total load (kg)' })
  const reps = screen.getByRole('textbox', { name: 'Reps' })
  fireEvent.change(weight, { target: { value: '40' } })
  fireEvent.change(reps, { target: { value: '' } })
  fireEvent.click(screen.getByRole('button', { name: 'Increase load' }))
  expect((weight as HTMLInputElement).value).toBe('42.5')
  fireEvent.change(weight, { target: { value: '4o' } })
  fireEvent.click(screen.getByRole('button', { name: 'Increase load' }))
  expect((weight as HTMLInputElement).value).toBe('4o')
})

it('focuses the invalid field and puts its error beside it', async () => {
  await router.navigate('/')
  open()
  await pick('Barbell Bench press')
  fireEvent.click(await screen.findByRole('button', { name: 'Log set 1' }))
  const weight = screen.getByRole('textbox', { name: 'Total load (kg)' })
  expect(document.activeElement).toBe(weight)
  expect(weight.getAttribute('aria-invalid')).toBe('true')
  expect(document.getElementById(weight.getAttribute('aria-describedby')!)?.textContent).toContain('Enter a load')
})

it('says a skipped set was skipped, and Today and the logger agree on the next set', async () => {
  await router.navigate('/')
  open()
  await pick('Bodyweight Push-ups')
  fireEvent.click(await screen.findByRole('link', { name: 'Plan' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Skip set' }))
  fireEvent.click(await screen.findByRole('link', { name: /Resume workout/ }))
  expect(await screen.findByRole('heading', { name: /Set 1 skipped/ })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: /Next set/ }))
  expect(await screen.findByRole('button', { name: 'Log set 2' })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Home' }))
  expect(await screen.findByText('Set 2 ready')).toBeTruthy()
})

it('saves an edited session note on the way out of a finished workout', async () => {
  await router.navigate('/')
  const db = open()
  await pick('Bodyweight Push-ups')
  fireEvent.click(await screen.findByRole('button', { name: 'Log set 1' }))
  fireEvent.click(await screen.findByRole('link', { name: 'Finish workout' }))
  fireEvent.click(await screen.findByRole('button', { name: /^Finish/ }))
  fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Finish' }))
  fireEvent.change(await screen.findByRole('textbox', { name: 'Session note' }), { target: { value: 'Felt strong' } })
  fireEvent.click(screen.getByRole('button', { name: /Save note and finish/ }))
  expect(await screen.findByRole('link', { name: 'Start empty workout' })).toBeTruthy()
  expect((await db.repository().readLibrary()).history[0]!.note).toBe('Felt strong')
})

it('saves the training switches as soon as they change', async () => {
  await router.navigate('/settings')
  const db = open()
  fireEvent.click(await screen.findByRole('switch', { name: 'Show the bar' }))
  fireEvent.click(await screen.findByRole('switch', { name: 'Rest finished vibration' }))
  await vi.waitFor(async () => {
    const { settings } = await db.repository().readLibrary()
    expect(settings).toMatchObject({ showBar: false, restFeedback: false })
  })
})

it('returns to Finish after correcting a set from there', async () => {
  await router.navigate('/')
  open()
  await pick('Bodyweight Push-ups')
  fireEvent.click(await screen.findByRole('button', { name: 'Log set 1' }))
  fireEvent.click(await screen.findByRole('link', { name: 'Finish workout' }))
  fireEvent.click(await screen.findByRole('link', { name: 'Edit set 1, Push-ups' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Increase reps' }))
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
  expect(await screen.findByRole('heading', { name: /All done/ })).toBeTruthy()
  expect(screen.getByText('9 reps')).toBeTruthy()
})

it('corrects an earlier timed set with its own time, not the clock of the open one', async () => {
  const db = fixture()
  const repo = db.repository()
  let lib = await repo.commitLibrary(0, { kind: 'add', exercise: findExercise('bodyweight-plank')! })
  const open1 = () => lib.active!.moves[0]!
  const setId = open1().pendingSetId!
  lib = await repo.commitLibrary(lib.revision, { kind: 'log', moveId: open1().id, setId, actual: { reps: null, loadGrams: null, seconds: 45 } })
  lib = await repo.commitLibrary(lib.revision, { kind: 'next', moveId: open1().id })
  lib = await repo.commitLibrary(lib.revision, { kind: 'timer-start', setId: open1().pendingSetId!, targetSeconds: null })
  db.advance(25_000)

  await router.navigate(`/sets/${setId}`)
  open(db)
  expect(await screen.findByRole('button', { name: 'Save changes' })).toHaveProperty('disabled', false)
  expect(screen.queryByRole('button', { name: 'Stop timer' })).toBeNull()
  expect(screen.getByRole('textbox', { name: /Seconds/i })).toHaveProperty('value', '45')
  fireEvent.click(screen.getByRole('button', { name: 'Too hard' }))
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
  await vi.waitFor(async () => expect((await repo.readLibrary()).active!.moves[0]!.sets[0]).toMatchObject({ actual: { seconds: 45 }, effort: 'hard' }))
  expect((await repo.readLibrary()).active!.timer).not.toBeNull()
})
