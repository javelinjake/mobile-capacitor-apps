// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { guardHeldControls } from '../src/held-controls'

/** Puts a finger on this, and says whether the phone was told to leave it alone. */
function touch(on: Element) {
  const event = new Event('touchstart', { bubbles: true, cancelable: true })
  on.dispatchEvent(event)
  return event.defaultPrevented
}

describe('a control that is held down', () => {
  afterEach(() => document.body.replaceChildren())

  it('is not taken for a long press, and everything else is left as it was', () => {
    // 1. Set up: an arrow in a pad that is held, and an ordinary button beside it
    document.body.innerHTML = '<div data-hold><button><svg></svg></button></div><button>Settings</button>'
    const [arrow, ordinary] = [document.querySelector('svg')!, document.querySelector('body > button')!]
    const before = touch(arrow)

    // 2. Do one thing: switch the guard on, and off again after two touches
    const stop = guardHeldControls()
    const during = [touch(arrow), touch(ordinary)]
    stop()

    // 3. Check: only the arrow, and only while it was on
    expect([before, ...during, touch(arrow)]).toEqual([false, true, false, false])
  })
})
