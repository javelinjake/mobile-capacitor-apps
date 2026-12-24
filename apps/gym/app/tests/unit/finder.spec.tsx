import type { Profile } from '@/lib/workout/profile'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { WorkoutProvider } from '@/app/WorkoutProvider'
import { createWorkoutController } from '@/lib/workout/controller'
import { findExercise } from '@/lib/workout/exercises'
import { estimateMinutes, findWorkouts, fitToTime, focusOf } from '@/lib/workout/finder'
import { emptyLibrary } from '@/lib/workout/library'
import { oneOffWorkouts } from '@/lib/workout/library-programmes'
import { defaultProfile, kitAllows } from '@/lib/workout/profile'
import { resolveSlot } from '@/lib/workout/setup'
import { router } from '@/routes/router'
import { fixture } from './workout-fixtures'

const answers = (patch: Partial<Profile>): Profile => ({ ...defaultProfile, ...patch })

describe('finder rules', () => {
  it('returns exact matches that fit the time and kit, single workouts before programmes', () => {
    const r = findWorkouts(emptyLibrary(), answers({ level: 'some', goal: 'muscle', minutes: 60, kit: 'gym', focus: 'upper' }))
    expect(r.relaxed).toBe('none')
    expect(r.workouts.length).toBeGreaterThan(0)
    expect(r.workouts.every(w => w.focus === 'upper' && w.minutes <= 60)).toBe(true)
    expect(r.programmes.map(p => p.programme.id)).toContain('upper-lower')
  })

  it('trims to fit before relaxing, then relaxes time first and says so', () => {
    const slots = [1, 2, 3, 4, 5].map(() => resolveSlot({ exercise: 'bench-press', swaps: [], sets: 4, min: 8, max: 10 }, 'gym'))
    const fit = fitToTime(slots, 20, 'muscle')
    expect(fit.slots.length).toBeGreaterThanOrEqual(3)
    expect(fit.slots.every(s => s.sets <= 2)).toBe(true)
    expect(estimateMinutes(slots, 'strength')).toBeGreaterThan(estimateMinutes(slots, 'general'))
    const r = findWorkouts(emptyLibrary(), answers({ level: 'experienced', goal: 'strength', minutes: 20, kit: 'gym', focus: 'push' }))
    expect(r.relaxed).toBe('time')
    expect(r.note).toMatch(/fits 20 minutes/)
    expect(r.workouts[0]!.focus).toBe('push')
  })

  it('relaxes focus when nothing matches it, and never relaxes equipment', () => {
    const r = findWorkouts(emptyLibrary(), answers({ level: 'new', kit: 'bodyweight', focus: 'push', minutes: 30 }))
    expect(r.relaxed).toBe('focus')
    expect(r.note).toMatch(/No push workout/)
    expect(r.workouts.flatMap(w => w.slots).every(s => kitAllows('bodyweight', findExercise(s.exercise.id)!))).toBe(true)
    // Foundations has a bodyweight swap for every slot; the dumbbell programme's lateral raises have none.
    expect(r.programmes.map(p => p.programme.id)).toEqual(['bodyweight-basics', 'foundations'])
  })

  it('finds the core one-off, breaks ties the same way every time and reads a saved workout\'s focus', () => {
    const core = findWorkouts(emptyLibrary(), answers({ focus: 'core', kit: 'bodyweight', minutes: 20 }))
    expect(core.workouts[0]!.name).toBe('Core circuit')
    const a = findWorkouts(emptyLibrary(), answers({ level: 'experienced' }))
    expect(findWorkouts(emptyLibrary(), answers({ level: 'experienced' })).workouts.map(w => w.key)).toEqual(a.workouts.map(w => w.key))
    const focus = (...ids: string[]) => focusOf(ids.map(id => findExercise(id)!))
    expect(focus('bench-press', 'overhead-press')).toBe('push')
    expect(focus('bench-press', 'barbell-row')).toBe('upper')
    expect(focus('back-squat', 'deadlift')).toBe('lower')
    expect(focus('back-squat', 'bench-press')).toBe('full')
    expect(focus('cardio-exercise-bike', 'back-squat')).toBe('lower')
    expect(focus('cardio-exercise-bike')).toBe('cardio')
    expect(focusOf([{ id: 'mine', name: 'Sled thing', equipment: 'machine' }])).toBe('full')
    for (const slot of oneOffWorkouts.flatMap(w => w.slots))
      expect(findExercise(slot.exercise)).toBeDefined()
  })

  it('keeps a beginner away from programmes written only for experienced lifters', () => {
    const r = findWorkouts(emptyLibrary(), answers({ level: 'new', kit: 'gym' }))
    expect(r.programmes.every(p => p.programme.levels.includes('new'))).toBe(true)
  })
})

describe('finder screen', () => {
  beforeEach(() => vi.stubGlobal('localStorage', { getItem: (key: string) => key === 'gym-welcome' ? 'seen' : null, setItem: () => {} }))
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('goes from Today to a started workout in a few taps, keeps the answers and leaves history alone', async () => {
    const db = fixture()
    await router.navigate('/')
    render(<WorkoutProvider controller={createWorkoutController(db.repository())}><RouterProvider router={router} /></WorkoutProvider>)
    fireEvent.click(await screen.findByRole('link', { name: 'Find a workout' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Bodyweight only' }))
    fireEvent.click(screen.getByRole('button', { name: '20 min' }))
    // The answer just tapped is being saved, and Start now is locked until that ends: a tap before then does nothing.
    const start = () => within(screen.getAllByRole('article')[0]!).getByRole<HTMLButtonElement>('button', { name: 'Start now' })
    await waitFor(async () => {
      expect((await db.repository().readLibrary()).profile).toMatchObject({ kit: 'bodyweight', minutes: 20 })
      expect(start().disabled).toBe(false)
    })
    fireEvent.click(start())
    expect(await screen.findByRole('button', { name: 'Log set 1' })).toBeTruthy()
    expect(screen.getByTestId('suggestion').textContent).toMatch(/First time/)
    const lib = await db.repository().readLibrary()
    expect(lib.active?.source).toBe('finder')
    expect(lib.history).toEqual([])
    expect(lib.profile).toMatchObject({ kit: 'bodyweight', minutes: 20 })
  })
})
