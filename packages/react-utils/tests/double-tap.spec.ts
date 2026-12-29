// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { guardDoubleTaps } from '../src/double-tap'

let stop: () => void
beforeEach(() => {
  stop = guardDoubleTaps()
})
afterEach(() => {
  stop()
  document.body.innerHTML = ''
})

function button(attributes = '') {
  document.body.insertAdjacentHTML('beforeend', `<button type="button" ${attributes}><span>Go</span></button>`)
  const element = document.body.lastElementChild as HTMLButtonElement
  const pressed = vi.fn()
  element.addEventListener('click', pressed)
  return { element, pressed }
}

function send(type: string, on: Element, at: number, [clientX, clientY]: [number, number], detail: number, pointerType = 'touch') {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX, clientY, detail })
  Object.defineProperties(event, { timeStamp: { value: at }, pointerType: { value: pointerType } })
  on.dispatchEvent(event)
}

function tap(on: Element, at: number, place: [number, number] = [100, 500]) {
  send('pointerdown', on, at, place, 0)
  send('click', on, at + 20, place, 1)
}

describe('guardDoubleTaps', () => {
  it('drops a second tap that lands on what has just appeared', () => {
    const [first, next] = [button(), button()]
    tap(first.element, 1000)
    tap(next.element, 1150)
    expect(first.pressed).toHaveBeenCalledOnce()
    expect(next.pressed).not.toHaveBeenCalled()
  })

  it('keeps dropping them until the tapping stops', () => {
    const [first, next] = [button(), button()]
    tap(first.element, 1000)
    for (const at of [1200, 1450, 1700])
      tap(next.element, at)
    expect(next.pressed).not.toHaveBeenCalled()
    tap(next.element, 2200)
    expect(next.pressed).toHaveBeenCalledOnce()
  })

  it('lets the same button be pressed as fast as you like, wherever in it the finger lands', () => {
    const { element, pressed } = button()
    tap(element, 1000)
    tap(element.firstElementChild!, 1100)
    tap(element, 1200)
    expect(pressed).toHaveBeenCalledTimes(3)
  })

  it('presses a button marked data-one-tap once', () => {
    const { element, pressed } = button('data-one-tap')
    tap(element, 1000)
    tap(element, 1150)
    expect(pressed).toHaveBeenCalledOnce()
    tap(element, 2000)
    expect(pressed).toHaveBeenCalledTimes(2)
  })

  it('leaves two quick taps in different places alone', () => {
    const [first, next] = [button(), button()]
    tap(first.element, 1000)
    tap(next.element, 1100, [180, 500])
    expect(next.pressed).toHaveBeenCalledOnce()
  })

  it('leaves a mouse alone', () => {
    const [first, next] = [button(), button()]
    tap(first.element, 1000)
    send('pointerdown', next.element, 1100, [100, 500], 0, 'mouse')
    send('click', next.element, 1110, [100, 500], 1)
    expect(next.pressed).toHaveBeenCalledOnce()
  })

  it('leaves keys, screen readers and a label’s own click on its field alone', () => {
    const [first, next] = [button(), button()]
    tap(first.element, 1000)
    send('click', next.element, 1050, [0, 0], 0)
    // What a browser does for a label: one tap, and a second click in the same place.
    send('click', next.element, 1051, [100, 500], 1)
    expect(next.pressed).toHaveBeenCalledTimes(2)
  })
})
