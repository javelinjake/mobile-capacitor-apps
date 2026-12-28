import { villages, villageStories } from '@ld/little-fixing-core'
import { act, cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { finaleFilm } from '@/features/finale/film'
import { finales } from '@/features/finale/villages'
import { sound } from '@/lib/sound'
import { standInCanvas } from '../canvas'
import { LANE, railcarSave, villageSave } from '../down-the-line'
import { gameWith, openPage } from '../page'

let isCalm = false

beforeEach(() => {
  isCalm = false
  standInCanvas()
  vi.stubGlobal('matchMedia', () => ({ matches: isCalm, addEventListener: () => {}, removeEventListener: () => {} }))
  vi.useFakeTimers()
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

const lines = villageStories['much-rattling'].finale
const open = () => openPage({ kind: 'finale', village: 'much-rattling' }, { save: railcarSave(11), here: LANE })
const dialog = () => screen.getByRole('dialog', { name: 'Much Rattling' })
const words = () => screen.getByRole('status').textContent!.replace(/A$/, '')
const touch = () => fireEvent.pointerDown(dialog())
const wait = (seconds: number) => act(() => void vi.advanceTimersByTime(seconds * 1000))

describe('the clock striking', () => {
  it('says every line once, in order, with a face for whoever says it, and waits for you each time', () => {
    // 1. Set up: from the start, and ten minutes of looking at the first picture
    open()
    wait(600)
    const first = words()

    // 2. Do one thing: touch the picture until the words run out
    const said = lines.slice(1).map(() => {
      touch()
      return { words: words(), hasFace: dialog().querySelector('img') !== null }
    })

    // 3. Check: all of them, and only people have faces
    expect(first).toBe(lines[0]!.words)
    expect(said).toEqual(lines.slice(1).map(({ who, words }) => ({ words: `${who ?? ''}${words}`, hasFace: who !== null })))
  })

  it('is heard: a train as it goes over, the bell as it strikes, and everybody in their own voice', () => {
    // 1. Set up: listening
    const played = vi.spyOn(sound, 'play').mockImplementation(() => {})
    const spoke = vi.spyOn(sound, 'speak').mockImplementation(() => {})
    open()

    // 2. Do one thing: go right through
    for (const _ of lines)
      touch()

    // 3. Check: two carriages’ worth of train, then the bell twice, and a voice for every line somebody says
    expect(played.mock.calls.map(([name]) => name).filter(name => name === 'train' || name === 'bong')).toEqual(['train', 'train', 'bong', 'bong'])
    expect(spoke.mock.calls).toEqual(lines.filter(({ who }) => who).map(({ who, words }) => [who, words]))
  })

  it.each(['Enter', ' ', 'z'])('goes on and then away with %j, but not before you have been able to read the last words', (key) => {
    // 1. Set up: all the way to the end by keyboard, and pressing on
    const { shown } = open()
    for (const _ of lines)
      fireEvent.keyDown(dialog(), { key })
    wait(1)
    fireEvent.keyDown(dialog(), { key })
    const tooSoon = shown().page?.kind
    wait(2)
    const focused = document.activeElement

    // 2. Do one thing: the same key again
    fireEvent.keyDown(focused!, { key })

    // 3. Check: still there while the words were new, then the way out was picked out, and now you are in the lane
    expect([tooSoon, focused?.textContent, shown().page]).toEqual(['finale', finales['much-rattling'].over, null])
  })

  it('cannot be run through by a key held down, or shut with Escape before it is over', () => {
    // 1. Set up: the first picture
    const { shown } = open()
    const first = words()

    // 2. Do one thing: lean on Enter, and press Escape at the start, at the last words, and once they have been up a while
    fireEvent.keyDown(dialog(), { key: 'Enter', repeat: true })
    const held = words()
    fireEvent.keyDown(dialog(), { key: 'Escape' })
    const atTheStart = shown().page?.kind
    for (const _ of lines)
      touch()
    fireEvent.keyDown(dialog(), { key: 'Escape' })
    const atTheEnd = shown().page?.kind
    wait(2)
    fireEvent.keyDown(dialog(), { key: 'Escape' })

    // 3. Check: nothing moved on by itself, nobody missed the end of it, and after that Escape is as good as the button
    expect(held).toBe(first)
    expect([atTheStart, atTheEnd, shown().page]).toEqual(['finale', 'finale', null])
  })

  it('comes round again if the app closes in the middle of it, and not once you have seen it out', () => {
    // 1. Set up: half way through
    const { session, shown } = open()
    touch()
    const isSeenHalfWay = session.kept().save.seen.includes('much-rattling-mended')

    // 2. Do one thing: see the rest
    for (const _ of lines)
      touch()
    wait(2)
    fireEvent.click(screen.getByRole('button', { name: finales['much-rattling'].over }))

    // 3. Check: it only counts once it is over
    expect(isSeenHalfWay).toBe(false)
    expect(shown().save.seen).toContain('much-rattling-mended')
  })
})

describe('the pictures of every village’s last scene', () => {
  it.each(villages.map(({ id }) => id))('are all there for %s, each with words for somebody who cannot see it', (id) => {
    // 1. Set up: the names the story uses
    const shots = [...new Set(villageStories[id].finale.map(({ shot }) => shot))]

    // 2. Do one thing: look for what is said about each
    const silent = shots.filter(shot => !finales[id].seen[shot])

    // 3. Check: none is missing
    expect(silent).toEqual([])
  })

  const SCREENS = [[195, 422], [180, 320], [160, 284], [422, 195], [334, 188], [295, 205]] as const
  it.each(villages.flatMap(({ id }) => SCREENS.map(size => [id, ...size] as const)))('can be painted for %s on a screen of %i by %i, moving or still', (id, width, height) => {
    // 1. Set up: a screen that size
    const { save } = gameWith(villageSave(id)).getShown()
    const canvas = Object.assign(document.createElement('canvas'), { width, height })
    const lines = villageStories[id].finale
    const film = finaleFilm(finales[id], lines, save)(canvas)

    // 2. Do one thing: watch four seconds of every line, both ways
    const watch = () => [false, true].forEach(still => lines.forEach((_, line) => Array.from({ length: 40 }, () => film.draw(line, 0.1, still))))

    // 3. Check: nothing goes wrong
    expect(watch).not.toThrow()
  })
})
