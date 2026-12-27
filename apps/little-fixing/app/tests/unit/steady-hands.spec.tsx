import type { Save } from '@ld/little-fixing-core'
import { rooms, scenes, village, wakingGame } from '@ld/little-fixing-core'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getGame, openVillage } from '@/game/game'
import { newGame } from '@/game/store'
import { updatePrefs } from '@/lib/prefs'
import { standInCanvas } from './canvas'
import { heldFrames } from './frames'
import { openPage } from './page'
import { playerOf } from './play'

/** "Steady hands" is for somebody who would sooner not be quick, or in time. Every page that has a choice begins the other way. */

let frames: ReturnType<typeof heldFrames>
beforeEach(() => {
  standInCanvas()
  frames = heldFrames()
  updatePrefs({ hasSteadyHands: true })
})
afterEach(() => {
  cleanup()
  updatePrefs({ hasSteadyHands: false })
  vi.restoreAllMocks()
})

const EVERYWHERE: Partial<Save> = { open: village.areas.map(({ id }) => id), hasTicket: true }
const button = (name: string | RegExp) => screen.getByRole('button', { name })
const isLit = (name: string) => button(name).classList.contains('btn-primary')

describe('steady hands', () => {
  it('holds the water still at the pond, and says who is under the hook', () => {
    // 1. Set up: a pond with today's go still to be had
    const mended = { day: 1, plastic: 'PLA' as const, pieces: 1 }

    // 2. Do one thing: open it, and let a second go by
    openPage({ kind: 'pond' }, { save: { day: 20, minute: 12 * 60, fitted: { 'hook-a-duck-rings': mended, 'stall-pegs': mended } } })
    frames.pass(1)

    // 3. Check: it is held, with a way along to the next duck, and a way to let it run for anybody who wants to
    expect(button('Let it run')).toBeTruthy()
    expect(button('The next duck').classList.contains('invisible')).toBe(false)
  })

  it('leans in at the hoopla before the first throw, so there is no sway to wait for', () => {
    // 1. Set up: the Fete, on the Saturday
    const save = { ...EVERYWHERE, day: 20, minute: 13 * 60 + 5 }

    // 2. Do one thing: walk up to the hoopla
    openPage({ kind: 'big-day', day: 'fete', thing: 'hoopla' }, { save })

    // 3. Check: leaning already, and it can still be let go of
    expect(screen.getAllByRole('button', { pressed: true })).toHaveLength(1)
  })

  it('lights walking and not running at the pancake race, and leaves both there', () => {
    // 1. Set up: the start of the race
    openPage({ kind: 'big-day', day: 'pancake-race' }, { save: { ...EVERYWHERE, day: 65, minute: 11 * 60 + 5 } })

    // 2. Do one thing: look at which of the two is lit
    const lit = ['Walk it', 'Run it'].map(isLit)

    // 3. Check: the one with nothing to catch
    expect(lit).toEqual([true, false])
  })

  it('asks which beat it was, and lights no button that has to be pressed in time', () => {
    // 1. Set up: the first tree, and its beat heard
    const { shown } = openPage({ kind: 'big-day', day: 'waking-the-trees' }, { save: { ...EVERYWHERE, day: 62, minute: 17 * 60 + 5 } })
    const [tree] = wakingGame.treesFor(shown().save)
    fireEvent.click(button('Hear the beat'))
    frames.pass(6)
    const isKnockLit = isLit('Knock')

    // 2. Do one thing: go along to the right one with the arrows, and press A
    const right = tree!.choices.indexOf(tree!.beat)
    const beats = screen.getByRole('dialog').querySelector<HTMLElement>('[data-arrows]')!
    for (let step = 0; step < 6 && !document.querySelector(`#lf-way-beat-${right}[data-picked]`); step++)
      fireEvent.keyDown(beats, { key: step === 0 ? 'ArrowUp' : 'ArrowRight' })
    fireEvent.click(document.querySelector(`#lf-way-beat-${right}`)!)

    // 3. Check: knocking was never the lit one, and the tree is awake
    expect(isKnockLit).toBe(false)
    expect(button('On to the next one')).toBeTruthy()
  })

  it('is asked about by the game that is running, so the cable car rides level for you', async () => {
    // 1. Set up: the real game, not one made for a test, opened by the cable car
    const platform = rooms['great-wobbling']
    const fresh = newGame(7)
    await openVillage({ ...fresh, save: { ...fresh.save, ...EVERYWHERE, day: 45, minute: 600, seen: scenes.map(({ id }) => id) }, here: { room: 'great-wobbling', at: platform.entrances['off-the-cable-car']!.at, facing: 'down' } })
    const { session } = getGame()!

    // 2. Do one thing: get in
    session.hold('test', 'up')
    playerOf(session).pass(0.1)
    session.hold('test', null)

    // 3. Check: there is no stepping about in this one, and nothing to be told about it
    expect(session.cableCar.trip?.ride.isSteady).toBe(true)
    expect(session.cableCar.goal).toBeNull()
    expect(session.cableCar.words).toBe('You’re in the cable car, going up.')
  })
})
