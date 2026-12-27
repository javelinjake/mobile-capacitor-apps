import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FirstScreen } from '@/app/FirstScreen'
import { Opening } from '@/app/Opening'
import { DEFAULTS, updatePrefs } from '@/lib/prefs'
import page from '../../index.html?raw'

/** The rest of the game, which comes, or not, when a test says so. And what was asked for or done, in order. */
const rest = vi.hoisted(() => ({ done: [] as string[], come: () => {}, fail: () => {}, waiting: null as Promise<void> | null }))
vi.mock('@/app/the-game', () => ({ App: () => <h1>The title page</h1>, openGame: () => rest.waiting }))
vi.mock('@/world/world', () => ({}))
vi.mock('@ld/native', async original => ({
  ...await original<typeof import('@ld/native')>(),
  hideSplashScreen: async () => void rest.done.push('launch screen away'),
}))
vi.mock('@ld/native/orientation', () => ({ lockOrientation: async (way: string) => void rest.done.push(`held ${way}`) }))

const reload = vi.fn()

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  rest.done.length = 0
  rest.waiting = new Promise((resolve, reject) => {
    rest.come = resolve
    rest.fail = () => reject(new Error('Failed to fetch dynamically imported module'))
  })
  reload.mockClear()
  vi.stubGlobal('location', { ...window.location, href: 'http://localhost/', reload })
})
afterEach(() => {
  cleanup()
  localStorage.clear()
  updatePrefs(DEFAULTS)
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

/** Lets whatever has been asked for be answered. */
const settle = () => act(async () => void await vi.dynamicImportSettled())
const wait = (seconds: number) => act(async () => void await vi.advanceTimersByTimeAsync(seconds * 1000))
const name = () => screen.getByRole('heading', { level: 1 })
const words = () => screen.getByRole('status').textContent

describe('the first screen', () => {
  it('has the game’s name on it before anything has come, and lets go of the phone’s launch screen', async () => {
    // 1. Set up: the rest of the game still on its way

    // 2. Do one thing: open the game
    render(<Opening />)
    const drawn = name().getAttribute('aria-label')
    await settle()

    // 3. Check: the name was there at once, and the launch screen went without waiting for the game
    expect(drawn).toBe('Little Fixing, with the F missing')
    expect(rest.done).toContain('launch screen away')
    expect(name().className).toBe('lf-title-name')
  })

  it('gives way to the game once your village has been read, and not before', async () => {
    // 1. Set up: the game is here, and is still reading your village
    render(<Opening />)
    await settle()
    const before = name().className

    // 2. Do one thing: finish reading
    await act(async () => rest.come())

    // 3. Check: the first screen until then, so nothing is ever empty, and then the title page
    expect(before).toBe('lf-title-name')
    expect(name().textContent).toBe('The title page')
  })

  it('has the F if it was there when you last played', () => {
    // 1. Set up: a phone where the F has been fitted
    localStorage.setItem('lf-has-f', 'yes')

    // 2. Do one thing: open the game
    render(<Opening />)

    // 3. Check: the whole name, with no hole in it to be filled a moment later
    expect(name().getAttribute('aria-label')).toBe('Little Fixing')
    expect(document.querySelector('.lf-title-socket')).toBeNull()
  })

  it('is in the letters you chose, and the way up you chose', () => {
    // 1. Set up: the phone's own letters, held upright
    render(<Opening />)

    // 2. Do one thing: choose them
    act(() => updatePrefs({ words: 'plain', wayUp: 'portrait' }))

    // 3. Check: on the page itself, and only there, so a question drawn over the village has them too
    expect(document.querySelectorAll('[data-words="plain"]')).toHaveLength(1)
    expect(document.body.dataset.words).toBe('plain')
    expect(rest.done.at(-1)).toBe('held portrait')
  })
})

describe('what index.html draws before there is any JavaScript', () => {
  const first = (state: 'coming' | 'slow' | 'missing' | 'trying' = 'coming', misses = 0) => renderToStaticMarkup(<FirstScreen state={state} misses={misses} tryAgain={() => {}} />)
  /** The page as a browser has it once its own few lines have run. */
  function open() {
    const [, root] = page.match(/<div id="root">(.*)<\/div>\n/)!
    const scripts = [...page.matchAll(/<script>(.*?)<\/script>/gs)].map(([, script]) => script)
    document.body.innerHTML = root!
    // eslint-disable-next-line no-new-func -- it is the page's own, and there is no other way to run it here
    new Function(scripts.join('\n'))()
    return document.body.innerHTML
  }
  afterEach(() => {
    document.body.innerHTML = ''
    delete document.body.dataset.words
    delete document.body.dataset.slow
  })
  /** The first file of all does not come, so there is no React. */
  const loseTheFirstFile = async () => {
    const script = document.head.appendChild(document.createElement('script'))
    script.dispatchEvent(new Event('error'))
    script.remove()
    await vi.advanceTimersByTimeAsync(0)
  }
  const press = async () => {
    document.querySelector('button')!.click()
    await vi.advanceTimersByTimeAsync(0)
  }

  it.each([
    ['somebody new', {}, 'normal'],
    ['somebody with the F fitted and larger words', { 'lf-has-f': 'yes', 'lf-prefs': '{"words":"large"}' }, 'large'],
  ])('is the first screen to the letter, for %s', (_, kept, letters) => {
    // 1. Set up: what is on the phone
    for (const [key, value] of Object.entries(kept))
      localStorage.setItem(key, value)

    // 2. Do one thing: open the page
    const drawn = open()

    // 3. Check: the same as the app draws a moment later, so nothing moves or changes when it does
    expect(drawn).toBe(first())
    expect(document.body.dataset.words).toBe(letters)
  })

  it('has the F you fitted even when your settings cannot be read', () => {
    // 1. Set up: the F fitted, and settings that are spoiled
    localStorage.setItem('lf-has-f', 'yes')
    localStorage.setItem('lf-prefs', '{')

    // 2. Do one thing: open the page
    const drawn = open()

    // 3. Check: the whole name, as the first screen will have it
    expect(drawn).toBe(first())
    expect(drawn).toContain('aria-label="Little Fixing"')
  })

  it('has the same words and button when not even the first file comes, and the same again with still no signal', async () => {
    // 1. Set up: a first visit that loses its signal straight after the page itself
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))))
    open()
    await loseTheFirstFile()
    const before = document.body.innerHTML

    // 2. Do one thing: try again
    await press()

    // 3. Check: what the app itself would have said, both times, and the page was kept
    expect(before).toBe(first('missing'))
    expect(document.body.innerHTML).toBe(first('missing', 1))
    expect(reload).not.toHaveBeenCalled()
  })

  it('opens the page again from that button once it can be reached, and looks once however often it is pressed', async () => {
    // 1. Set up: no first file, and an answer that is a while coming
    let answer = (_: { ok: boolean }) => {}
    const ask = vi.fn(() => new Promise(resolve => void (answer = resolve)))
    vi.stubGlobal('fetch', ask)
    open()
    await loseTheFirstFile()

    // 2. Do one thing: press it twice, and let the answer come
    await press()
    await press()
    const looking = document.body.innerHTML
    answer({ ok: true })
    await vi.advanceTimersByTimeAsync(0)

    // 3. Check: it said it was looking, looked once, and opened the page once
    expect(looking).toBe(first('trying'))
    expect(ask).toHaveBeenCalledTimes(1)
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('says it is slow if the first file is, and the first screen goes on saying it, so it is only heard once', async () => {
    // 1. Set up: a first file that takes three seconds
    open()
    await vi.advanceTimersByTimeAsync(2400)
    const early = document.body.innerHTML
    await vi.advanceTimersByTimeAsync(600)
    const late = document.body.innerHTML

    // 2. Do one thing: let it come, and draw the first screen
    document.body.innerHTML = ''
    render(<Opening />)

    // 3. Check: quiet, then a few words, and the same words there from the start when the app takes over
    expect(early).not.toContain('Still printing')
    expect(late).toContain('<p role="status">Still printing the village…</p>')
    expect(words()).toBe('Still printing the village…')
  })
})

describe('the rest of the game', () => {
  it('says nothing for a moment, and then a few quiet words, once', async () => {
    // 1. Set up: a slow connection
    render(<Opening />)
    await settle()
    await wait(2)
    const atFirst = words()

    // 2. Do one thing: wait a little longer
    await wait(1)
    const status = screen.getByRole('status')
    await wait(30)

    // 3. Check: the same words in the same place half a minute on, where a screen reader reads them out when they come
    expect(atFirst).toBe('')
    expect(words()).toBe('Still printing the village…')
    expect(screen.getByRole('status')).toBe(status)
    expect(status.closest('[aria-busy]')).toBeNull()
  })
})

describe('when the rest of the game does not come', () => {
  /** The first screen, with the game's file missing. */
  async function openWithout(answer: () => Promise<unknown>) {
    vi.stubGlobal('fetch', vi.fn(answer))
    render(<Opening />)
    await settle()
    await act(async () => rest.fail())
  }
  const noSignal = () => Promise.reject(new TypeError('Failed to fetch'))
  const press = () => act(async () => void fireEvent.click(screen.getByRole('button')))

  it('has kind words and one button under the name, and never an empty screen', async () => {
    // 1. Set up: a first visit with no signal

    // 2. Do one thing: open the game
    await openWithout(noSignal)

    // 3. Check: the name, what happened, and a way on
    expect(name().className).toBe('lf-title-name')
    expect(screen.getByRole('alert').textContent).toBe('The village hasn’t turned up. It might be the signal. Nothing’s lost.')
    expect(screen.getByRole('button').textContent).toBe('Try again')
  })

  it('keeps the page when there is still no signal, and says something new, so it is heard', async () => {
    // 1. Set up: no signal, and the words about it
    await openWithout(noSignal)
    const before = screen.getByRole('alert')

    // 2. Do one thing: try again
    await press()

    // 3. Check: other words in a new place, the button still there, and the page was not swapped for the browser's own
    expect(screen.getByRole('alert')).not.toBe(before)
    expect(screen.getByRole('alert').textContent).toBe('Still no sign of it. It only needs a signal this once, and then it plays anywhere.')
    expect(screen.getByRole('button').textContent).toBe('Try again')
    expect(reload).not.toHaveBeenCalled()
  })

  it('opens the page again once it can be reached, which is how an old page finds the new files', async () => {
    // 1. Set up: a page from before a release, whose file has gone
    await openWithout(async () => ({ ok: true }))

    // 2. Do one thing: try again
    await press()

    // 3. Check: a fresh page, and the button says it is at it until then
    expect(reload).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button').textContent).toBe('Having a look…')
  })
})
