import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { createElement } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/** The app from cold, reading whatever is on this phone. */
async function openTheApp() {
  vi.resetModules()
  const [game, aside, { STORED, openStored }] = await Promise.all([import('@/game/game'), import('@/features/playtest/aside'), import('@/features/playtest/villages')])
  await game.openGame()
  return {
    ...aside,
    get session() { return game.getGame()!.session },
    /** Writes down what is there now, as going away does. */
    async close() {
      game.getGame()!.session.stop()
      await new Promise(resolve => setTimeout(resolve, 20))
    },
    stored: (id: string) => openStored(STORED.find(one => one.id === id)!)!,
  }
}

beforeEach(() => localStorage.clear())
afterEach(() => {
  cleanup()
  localStorage.clear()
})

/** A village somebody has really played: £7 more than it began with, and the first morning heard out. */
async function playedALittle() {
  const app = await openTheApp()
  app.session.begin()
  while (app.session.getShown().line)
    app.session.pressA()
  app.session.act(save => ({ save: { ...save, cash: save.cash + 7 }, says: [] }))
  await app.close()
  return { app, mine: app.session.kept() }
}

describe('your own village, while you skip about', () => {
  it('comes back as you left it, after skipping twice and closing the app each time', async () => {
    // 1. Set up: a village you have played, then July, the app closed, November, and the app closed again
    const { app, mine } = await playedALittle()
    await app.skipTo(app.stored('july'))
    await app.close()
    const second = await openTheApp()
    const wasIn = second.session.save.day
    await second.skipTo(second.stored('november'))
    await second.close()
    const third = await openTheApp()
    const wasInNext = third.session.save.day

    // 2. Do one thing: go back to your own
    await third.goBack()
    await third.close()

    // 3. Check: the stored ones were kept while you were in them, and yours is what opens from now on
    expect([wasIn, wasInNext]).toEqual([15, 43])
    expect(third.session.kept().save).toEqual(mine.save)
    const last = await openTheApp()
    expect(last.session.save).toEqual(mine.save)
    expect(last.session.kept().here).toEqual(mine.here)
    expect(await last.ownVillage()).toBeNull()
  })

  it('stops you skipping when it cannot be put to one side', async () => {
    // 1. Set up: a village you have played, on a phone that will not write anything else down
    const { app, mine } = await playedALittle()
    const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full')
    })

    // 2. Do one thing: try to skip
    const didSkip = await app.skipTo(app.stored('july')).catch(() => false)

    // 3. Check: you are still in yours
    full.mockRestore()
    expect(didSkip).toBe(false)
    expect(app.session.save).toEqual(mine.save)
  })

  it('stops you skipping while there is one to one side that cannot be read', async () => {
    // 1. Set up: a village you have played, and something to one side from a newer build
    const { app, mine } = await playedALittle()
    await app.skipTo(app.stored('july'))
    await app.goBack()
    const key = Object.keys(localStorage).find(name => name.endsWith('village.a'))!
    localStorage.setItem(key.replace('lf', 'lf-own'), JSON.stringify({ v: 99, seq: 1 }))
    const again = await openTheApp()

    // 2. Do one thing: try to skip
    const didSkip = await again.skipTo(again.stored('july'))

    // 3. Check: you are still in yours, which might be the only one there is
    expect(didSkip).toBe(false)
    expect(again.session.save).toEqual(mine.save)
  })
})

describe('the Playtest page', () => {
  it('asks first, and then offers the way back', async () => {
    // 1. Set up: the page, open over a village you have played
    const { app } = await playedALittle()
    const { PlaytestPanel } = await import('@/pages/PlaytestPanel')
    const page = () => createElement(PlaytestPanel, { page: { kind: 'playtest' }, shown: app.session.getShown(), shape: 'upright', style: {}, play: app.session })
    await act(async () => void render(page()))
    const offeredBefore = screen.queryByText('Back to my own village')

    // 2. Do one thing: press July, and then say yes
    fireEvent.click(screen.getByText('July begins'))
    const dayWhileAsking = app.session.save.day
    await act(async () => {
      fireEvent.click(screen.getByText('Skip to it'))
      await new Promise(resolve => setTimeout(resolve, 50))
    })

    // 3. Check: nothing happens until you say so, and the way back is there from then on
    expect([offeredBefore, dayWhileAsking]).toEqual([null, 1])
    expect(app.session.save.day).toBe(15)
    cleanup()
    await act(async () => void render(page()))
    expect(screen.getByText('Back to my own village')).toBeTruthy()
  })

  it('goes to a month when you press its button, and back up to the months from there', async () => {
    // 1. Set up: the page, open over a village you have played
    const { app } = await playedALittle()
    const { PlaytestPanel } = await import('@/pages/PlaytestPanel')
    await act(async () => void render(createElement(PlaytestPanel, { page: { kind: 'playtest' }, shown: app.session.getShown(), shape: 'upright', style: {}, play: app.session })))
    const buttons = within(screen.getByRole('navigation', { name: 'Go to a month' })).getAllByRole('button')

    // 2. Do one thing: press each of the twelve, and then "Months"
    const cameTo = buttons.map((button) => {
      fireEvent.click(button)
      return document.activeElement?.textContent
    })
    fireEvent.click(screen.getByRole('button', { name: 'Months' }))

    // 3. Check: each took you to its own heading, and the last press to the buttons again
    expect(cameTo).toEqual(buttons.map(button => button.getAttribute('aria-label')))
    expect(new Set(cameTo).size).toBe(12)
    expect(document.activeElement).toBe(screen.getByRole('navigation', { name: 'Go to a month' }))
  })
})
