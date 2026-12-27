import type { Save } from '@ld/little-fixing-core'
import { gapWords, isLitAt, messages, messageWords, signsOf, SPRAY, throughTheSpray } from '@ld/little-fixing-core'
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { helloSave, LENS_ROOM } from '../after-the-light'
import { standInCanvas } from '../canvas'
import { goneIn } from '../down-the-line'
import { heldFrames } from '../frames'
import { openPage } from '../page'

let isCalm = false

beforeEach(() => {
  isCalm = false
  standInCanvas()
  vi.stubGlobal('matchMedia', () => ({ matches: isCalm, addEventListener: () => {}, removeEventListener: () => {} }))
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const openLight = (patch: Partial<Save> = {}) => openPage({ kind: 'light' }, { save: helloSave(patch), here: LENS_ROOM })
/** In April, with the last message waiting, and every letter known that was in the ones before it, and these. */
function comingOver(found = '') {
  return helloSave({
    day: 100,
    fitted: { ...helloSave().fitted, ...goneIn(['pump-flap', 'fog-horn-reed'], 80) },
    flashes: { letters: `HELOWISTAURBK${found}`, said: Object.fromEntries((['hello', 'who-is-that', 'ours-broke'] as const).map(id => [id, { day: 81, answer: messageWords[id].answers[0].words }])) },
  })
}
const dialog = () => screen.getByRole('dialog', { name: 'The other light' })
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const flashed = () => within(screen.getByRole('list', { name: 'What it’s saying' })).getAllByRole('listitem').filter(({ className }) => className === 'lf-letter').map(item => item.querySelector('.sr-only')!.textContent)
const byButton = { '.': () => press('Short'), '-': () => press('Long') }
const byKey = { '.': () => fireEvent.keyDown(dialog(), { key: 'ArrowLeft' }), '-': () => fireEvent.keyDown(dialog(), { key: 'ArrowRight' }) }
const HELLO = ['H', 'E', 'L', 'O']

describe('reading the other light', () => {
  it('has every flash written down, for the eye and out loud, before you have touched anything', () => {
    // 1. Set up: the first message there is

    // 2. Do one thing: open the page, and leave it alone
    openLight()

    // 3. Check: all five letters are there in shorts and longs, and the first is the one you are on
    expect(flashed()).toEqual(['short, short, short, short.', 'short.', 'short, long, short, short.', 'short, long, short, short.', 'long, long, long.'])
    expect(document.querySelectorAll('.lf-letter[aria-current="step"]')).toHaveLength(1)
  })

  it.each([['the buttons', byButton], ['the arrow keys', byKey]])('can be read all the way with %s and nothing else', (_, turn) => {
    // 1. Set up: standing at the light
    const { shown } = openLight()

    // 2. Do one thing: follow each letter round the wheel, once
    for (const letter of HELLO)
      signsOf(letter).forEach(sign => turn[sign]())

    // 3. Check: it says hello, those four letters are yours, and there are three things to say back
    expect(flashed().join('')).toBe('HELLO')
    expect([...shown().save.flashes.letters]).toEqual(expect.arrayContaining(HELLO))
    expect(within(screen.getByRole('list', { name: 'Say something back' })).getAllByRole('button')).toHaveLength(3)
  })

  it('says which letter you went to by mistake, and lets you go back one, with nothing lost', () => {
    // 1. Set up: H is four short, and you have gone short and then long, which is A
    const { shown } = openLight()
    byButton['.']()
    byButton['-']()
    const said = screen.getByRole('status').textContent
    byButton['.']()

    // 2. Do one thing: go back one, and do the rest
    press('Back')
    for (let short = 0; short < 3; short++)
      byButton['.']()

    // 3. Check: it named the letter, a turn past there did nothing, and H is found
    expect(said).toMatch(/That’s A/)
    expect(shown().save.flashes.letters).toBe('H')
  })

  it('can be left half way, and still knows the letters you had found', () => {
    // 1. Set up: H and E, and then your tea is ready
    const { shown, session } = openLight()
    signsOf('H').forEach(sign => byButton[sign]())
    signsOf('E').forEach(sign => byButton[sign]())
    press('Later')
    const wasShut = shown().page === null
    cleanup()

    // 2. Do one thing: come back to it
    openPage({ kind: 'light' }, { save: session.kept().save, here: LENS_ROOM })

    // 3. Check: both are filled in, and you are on L
    expect(wasShut).toBe(true)
    expect(flashed().slice(0, 3)).toEqual(['H', 'E', 'short, long, short, short.'])
  })

  it('can be read out by Dev, who does not mind', () => {
    // 1. Set up: somebody who does not care for wheels
    openLight()

    // 2. Do one thing: ask him
    press('Ask Dev')

    // 3. Check: all of it, and you can answer
    expect(flashed().join('')).toBe('HELLO')
    screen.getByRole('list', { name: 'Say something back' })
  })

  it.each([0, 1, 2])('shows what you said and what came back, and keeps it at once (answer %i)', (index) => {
    // 1. Set up: it has been read
    const { shown } = openLight()
    press('Ask Dev')
    const { words, reply, after } = messageWords.hello.answers[index]!

    // 2. Do one thing: say something back
    press(words)

    // 3. Check: both are on the page with what you make of it, and it is in the save before the page is shut
    expect([...document.querySelectorAll('.lf-exchange dd')].map(({ textContent }) => textContent)).toEqual([words, reply])
    expect(screen.getByRole('status').textContent).toBe(after)
    expect(shown().save.flashes.said.hello?.answer).toBe(words)
    press('Good night')
    expect(shown().page).toBeNull()
  })

  it('has two letters behind some spray in the last message, which come after the rest and are worked out from what would make sense', () => {
    // 1. Set up: April, with the first three messages answered, and everything new in the last one but those two letters found on the wheel
    const { shown } = openPage({ kind: 'light' }, { save: comingOver(), here: LENS_ROOM })
    const first = [screen.getByRole('status').textContent, flashed()[2]]
    for (const letter of ['C', 'N', 'G'])
      signsOf(letter).forEach(sign => byButton[sign]())
    const isOffTheWheel = screen.queryByRole('button', { name: 'Short' }) === null

    // 2. Do one thing: try each letter it could be, wrong ones first
    const heard = ['O', 'D', 'M', 'F', 'S'].map((letter) => {
      press(new RegExp(`^${letter}:`))
      return screen.getByRole('status').textContent
    })
    const before = shown().save.flashes.letters
    press(/^V:/)

    // 3. Check: you were told about the spray, the wrong ones had something to say and cost nothing, and it says what it always said
    expect(first).toEqual([SPRAY, 'long, and then spray.'])
    expect(isOffTheWheel).toBe(true)
    expect(heard).toEqual([gapWords.M!.wrong.O, gapWords.M!.wrong.D, `${gapWords.M!.right} ${gapWords.V!.asks}`, gapWords.V!.wrong.F, gapWords.V!.wrong.S])
    expect(before).not.toMatch(/[DFSV]$/)
    expect(flashed().join('')).toBe('COMINGOVER')
    expect(screen.getByRole('status').textContent).toBe(messageWords['coming-over'].read)
    expect(within(screen.getByRole('list', { name: 'Say something back' })).getAllByRole('button')).toHaveLength(3)
  })

  it('goes dark for the letters in the spray, so nobody can read them off the light itself', () => {
    // 1. Set up: the last message with nothing new in it found, and somebody counting how often the light comes on
    const last = messages.find(({ gaps }) => gaps)!
    const save = comingOver()
    const paint = vi.mocked(HTMLCanvasElement.prototype.getContext).getMockImplementation()!
    let flashes = 0
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockImplementation(function (this: HTMLCanvasElement) {
      const brush = paint.call(this, '2d') as CanvasRenderingContext2D
      // The dark goes over the whole picture, from the corner. The shine goes on after it, further in.
      if (this.getAttribute('role') === 'img')
        brush.drawImage = (_: CanvasImageSource, x: number) => void (flashes += x > 0 ? 1 : 0)
      return brush as never
    })
    const frames = heldFrames()
    openPage({ kind: 'light' }, { save, here: LENS_ROOM })

    // 2. Do one thing: watch it for half a minute
    frames.pass(30)

    // 3. Check: it came on as often as it does without those two letters, which is not as often as with them
    const comesOn = (words: string) => Array.from({ length: 30 * 60 }, (_, frame) => isLitAt(words, frame * 1000 / 60)).filter((isLit, frame, all) => isLit && !all[frame - 1]).length
    const [seen, all] = [throughTheSpray(last, save.flashes!.letters), last.words].map(comesOn)
    expect(flashes).toBe(seen)
    expect(seen).not.toBe(all)
  })

  it('keeps room for everything it will say about the spray, so the wheel never moves', () => {
    // 1. Set up: the last message
    openPage({ kind: 'light' }, { save: comingOver('CNG'), here: LENS_ROOM })
    const room = () => [...screen.getByRole('status').parentElement!.querySelectorAll('.invisible')].map(({ textContent }) => textContent!)
    const before = room()

    // 2. Do one thing: try every letter it could be
    const said = ['O', 'D', 'M', 'F', 'S'].map((letter) => {
      press(new RegExp(`^${letter}:`))
      return screen.getByRole('status').textContent!
    })

    // 3. Check: there was room for each of them from the start, and it is the same room at the end
    expect(before).toEqual(expect.arrayContaining(said))
    expect(room()).toEqual(before)
  })

  it('lets Dev help with the spray as well, and picks up there if you come back later', () => {
    // 1. Set up: everything but the V, and then it was time for bed
    const { shown } = openPage({ kind: 'light' }, { save: comingOver('CNGM'), here: LENS_ROOM })
    const asks = screen.getByRole('status').textContent

    // 2. Do one thing: ask Dev
    press('Ask Dev')

    // 3. Check: it was still asking about the V, and now it is all there to answer
    expect(asks).toBe(gapWords.V!.asks)
    expect(shown().save.flashes.letters).toContain('V')
    expect(flashed().join('')).toBe('COMINGOVER')
  })

  it('only shines when things are kept still, and says so to anybody who cannot see it', () => {
    // 1. Set up: somebody who has asked for less movement
    isCalm = true
    const frames = vi.spyOn(globalThis, 'requestAnimationFrame')

    // 2. Do one thing: open the page
    openLight()

    // 3. Check: no frame is ever asked for, and the picture is described as it is
    expect(frames).not.toHaveBeenCalled()
    screen.getByRole('img', { name: 'The sea at night, and one light a long way out, shining.' })
  })
})
