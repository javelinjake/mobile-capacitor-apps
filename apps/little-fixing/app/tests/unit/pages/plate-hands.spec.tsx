import { spreadBox, spreadMoved, village } from '@ld/little-fixing-core'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { sound } from '@/lib/sound'
import { boxOf } from '../box'
import { standInCanvas } from '../canvas'
import { FingerEvent } from '../finger'
import { besideAt, block, drag, finger, GAME, labelOf, openPlate, press, squareAt, tap } from '../on-a-plate'
import { openPage } from '../page'

/** Five cubes, and only four of them fit on a plate five across. */
const CUBES = { ...GAME, boxes: [boxOf('box-1', Array.from({ length: 5 }, () => 'printer-feet'))] }

beforeEach(() => {
  vi.stubGlobal('PointerEvent', FingerEvent)
  standInCanvas()
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('a finger on the plate', () => {
  it('can tap a thing and then tap where it should go', () => {
    // 1. Set up: the crane switch, tapped twice, so that it lies the other way round
    openPlate()
    tap(besideAt(1))
    const turned = labelOf('Crane switch')

    // 2. Do one thing: tap the middle of the plate
    tap(squareAt(2, 2))

    // 3. Check: it was beside the plate, and is on it now, the same way round
    expect(turned).toMatch(/Beside the plate\.$/)
    expect(labelOf('Crane switch')).toBe(turned!.replace('Beside the plate.', labelOf('Crane switch')!.match(/On the plate.*$/)![0]))
  })

  it('turns a thing once for one tap, though the browser presses the button under it as well', () => {
    // 1. Set up: how the cable clips lie after one tap, in a game of their own
    openPlate()
    tap(besideAt(2))
    const once = labelOf('Cable clips')
    cleanup()
    openPlate()

    // 2. Do one thing: tap them, with the press that a browser makes after it
    tap(besideAt(2))
    fireEvent.click(block('Cable clips'))

    // 3. Check: just as far round as one tap goes
    expect(labelOf('Cable clips')).toBe(once)
  })

  it('leaves a thing where it was when there is no room where you let go', () => {
    // 1. Set up: four cubes on the plate, with no room for another
    openPlate(CUBES)
    press('Fill it for me')
    press(/^Plate 1/)
    const where = () => [1, 2, 3, 4].map(number => labelOf(`Printer feet ${number}`))
    const before = where()

    // 2. Do one thing: drag the one at the back left on top of the one at the front right
    drag(squareAt(0, 0), squareAt(3, 4))

    // 3. Check: none of them has moved, and none is beside the plate
    expect(before.every(label => /On the plate/.test(label!))).toBe(true)
    expect(where()).toEqual(before)
  })

  it('pays no attention to a second finger while the first is holding something', () => {
    // 1. Set up: the crane switch in the air, over the plate
    openPlate()
    drag(besideAt(1), squareAt(2, 3), false)

    // 2. Do one thing: touch the cable clips with another finger, and then think again with the first and take it back
    finger('pointerdown', besideAt(2), 1)
    finger('pointerup', besideAt(2), 1)
    finger('pointermove', besideAt(1))
    finger('pointerup', besideAt(1))

    // 3. Check: the crane switch went with the first finger all the way, and nothing has happened to the clips
    expect(labelOf('Crane switch')).toMatch(/Beside the plate\.$/)
    expect(labelOf('Cable clips')).toMatch(/^Cable clips\. Lying down, 3 across.*Beside the plate\.$/)
  })

  it('can pick things up again after the phone has taken one away', () => {
    // 1. Set up: the crane switch in the air when a call comes in
    openPlate()
    drag(besideAt(1), squareAt(2, 3), false)
    finger('pointercancel', squareAt(2, 3))

    // 2. Do one thing: drag it on once more, which to a phone is another finger
    finger('pointerdown', besideAt(1), 1)
    finger('pointermove', squareAt(2, 3), 1)
    finger('pointerup', squareAt(2, 3), 1)

    // 3. Check: it is on
    expect(labelOf('Crane switch')).toMatch(/On the plate/)
  })
})

describe('the keys on the plate', () => {
  it('put a thing in your hand back with Escape, and leave the page open', () => {
    // 1. Set up: the crane switch in the air, over the plate
    const { shown } = openPlate()
    drag(besideAt(1), squareAt(2, 3), false)

    // 2. Do one thing: press Escape, and then let go, which a browser takes for a press as well
    const before = labelOf('Crane switch')
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    finger('pointerup', squareAt(2, 3))
    fireEvent.click(block('Crane switch'))

    // 3. Check: it is beside the plate just as it was, and you are still at it. With nothing in your hand it closes the page
    expect(before).toMatch(/Beside the plate\.$/)
    expect(labelOf('Crane switch')).toBe(before)
    expect(shown().page?.kind).toBe('plate')
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(shown().page).toBeNull()
  })

  it('belong to the block you are on, and the rest of them to the page or the browser', () => {
    // 1. Set up: a block, and somebody listening to the whole page
    openPlate()
    const heard: string[] = []
    const listen = ({ key }: KeyboardEvent) => heard.push(key)
    document.addEventListener('keydown', listen)
    const before = labelOf('Crane switch')

    // 2. Do one thing: undo something in the browser, go on to the next thing, and put this one on the plate
    fireEvent.keyDown(block('Crane switch'), { key: 'z', ctrlKey: true })
    const afterUndo = labelOf('Crane switch')
    for (const key of ['Tab', 'ArrowUp', 'x'])
      fireEvent.keyDown(block('Crane switch'), { key })
    document.removeEventListener('keydown', listen)

    // 3. Check: Control and Z turned nothing over, and only what the block has no use for went any further
    expect(afterUndo).toBe(before)
    expect(heard).toEqual(['z', 'Tab'])
  })

  it('are answered out loud, with where it went and how long it takes, and when there is no room', () => {
    // 1. Set up: four cubes on the plate and one beside it
    openPlate(CUBES)
    const said: string[] = []
    const hear = () => said.push(document.querySelector('[data-testid=plate] [aria-live]')!.textContent!)

    // 2. Do one thing: put each of the five on with an arrow
    for (const number of [1, 2, 3, 4, 5]) {
      fireEvent.keyDown(block(`Printer feet ${number}`), { key: 'ArrowUp' })
      hear()
    }

    // 3. Check: the first says where, and six hours. The last says why it did not go
    expect(said[0]).toMatch(/^Printer feet 1.* The plate takes 6 hours\.$/)
    expect(said[4]).toBe('Printer feet 5. There’s no room for it that way round.')
    expect(labelOf('Printer feet 5')).toMatch(/Beside the plate\.$/)
  })
})

describe('getting there', () => {
  it('has a little tune, once, and not for a plate that was neat when the page opened', () => {
    // 1. Set up: somebody listening, and a box laid out neatly on a page that has been opened before
    const play = vi.spyOn(sound, 'play')
    const tunes = () => play.mock.calls.filter(([name]) => name === 'neat').length
    const save = openPlate().shown().save
    const spread = spreadMoved(spreadBox(village, save, 'small', save.boxes[0]!), { do: 'fill', plate: 0 })
    cleanup()

    // 2. Do one thing: come back to that one, and then fill a new one
    openPage({ kind: 'plate', printer: 'printer-1', box: 'box-1', spread }, { save: GAME })
    const comingBack = tunes()
    cleanup()
    openPlate()
    press('Fill it for me')

    // 3. Check: nothing the first time, and one tune the second
    expect([comingBack, tunes()]).toEqual([0, 1])
  })

  it('leaves you in your room once it is printing, and not on the page for the printer', () => {
    // 1. Set up: the printer’s page, and the plate opened from there
    const { shown } = openPage({ kind: 'printer', printer: 'printer-1', item: 'box-1' }, { save: GAME })
    press('Lay it out')
    press('Fill it for me')

    // 2. Do one thing: print it
    press(/^Print it/)

    // 3. Check: it is printing, and there is nothing left to close
    expect(shown().save.printers[0]!.job).not.toBeNull()
    expect(shown().page).toBeNull()
  })
})
