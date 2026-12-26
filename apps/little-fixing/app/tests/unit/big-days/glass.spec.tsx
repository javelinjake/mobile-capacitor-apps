import { mendingGame as game, mendingThings } from '@ld/little-fixing-core'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { updatePrefs } from '@/lib/prefs'
import { standInCanvas } from '../canvas'
import { FingerEvent } from '../finger-event'
import { openPage } from '../page'

/** Len’s glass on Mending Morning, with a finger: whatever you drag it over is there to be read, and it never talks over anybody. */

beforeEach(() => {
  standInCanvas()
  vi.stubGlobal('PointerEvent', FingerEvent)
  updatePrefs({ isSteady: true })
})
afterEach(() => {
  cleanup()
  updatePrefs({ isSteady: false })
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const PAGE = { kind: 'big-day', day: 'mending-morning' } as const
const HERE = { room: 'street', at: { x: 16, y: 13 }, facing: 'up' } as const
const opened = () => openPage(PAGE, { save: { day: 6, minute: 9 * 60 + 5 }, here: HERE })
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const said = () => screen.getAllByRole('status')[0]!.textContent

/** Closer together than anything the glass has to come near. */
const STEP = 24

/** A finger, up and down the whole picture without lifting. What was said on the way, once each. */
function sweep(): Set<string | null> {
  const canvas = screen.getByTestId('big-day-picture').querySelector('canvas')!
  const [wide, high] = [canvas.style.width, canvas.style.height].map(Number.parseFloat)
  const heard = new Set<string | null>()
  for (let y = 0; y < high!; y += STEP) {
    for (let x = 0; x < wide!; x += STEP) {
      fireEvent.pointerMove(canvas, { clientX: x, clientY: y, buttons: 1 })
      heard.add(said())
    }
  }
  return heard
}

describe('the glass, under a finger', () => {
  it('has the break read out as it goes over it, and what is on the back once the thing is turned over', () => {
    // 1. Set up: the first thing out of its bag
    const page = opened()
    const [thing] = game.mendingMorningFor(page.shown().save)
    const { sign, clue } = mendingThings[thing!.id]
    press('Open the bag')

    // 2. Do one thing: go all over the front with it, and then all over the back
    const front = [...sweep()].join()
    press('Turn it over')
    press('Look closer')
    const back = [...sweep()].join()

    // 3. Check: the break from the front, and the label with where it lives only from the back
    expect([front.includes(sign), front.includes(clue)]).toEqual([true, false])
    expect(back).toContain(clue)
  }, 20_000)

  it('says nothing over whoever is thanking you, once it is settled', () => {
    // 1. Set up: the first one, settled
    opened()
    press('Open the bag')
    press('Snapped')
    press(/^PETG/)
    const thanks = said()

    // 2. Do one thing: go all over it with the glass
    const heard = sweep()

    // 3. Check: still the same words
    expect([...heard]).toEqual([thanks])
  }, 20_000)
})

describe('what you have been told', () => {
  it('is about this one, and not carried over from the last', () => {
    // 1. Set up: the first one turned over, heard about, and settled
    const page = opened()
    const second = game.mendingMorningFor(page.shown().save)[1]!
    press('Open the bag')
    press('Turn it over')
    press('Snapped')
    press(/^PETG/)
    press('Next, please')

    // 2. Do one thing: say what broke the next one without turning it over
    press('Open the bag')
    press('Snapped')

    // 3. Check: nobody has told you where it lives, so that is not what you are told now
    expect(said()).not.toContain(mendingThings[second.id].clue)
  })
})
