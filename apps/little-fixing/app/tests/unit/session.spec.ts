import { gateIsOpen } from '@ld/little-fixing-core'
import { describe, expect, it, vi } from 'vitest'
import { BED_SPEED, CLICK_PAUSE, CLOCK_SPEED } from '@/game/session'
import { atTheGateWithTheHandle, BED, DOORMAT, FRONT_DOOR, GATE, HIGH_STREET, newGame, PRINTER } from './play'

describe('the gate handle, played', () => {
  it('goes from Bex asking to the high street, with nothing but taps and A', () => {
    // 1. Set up: the first morning, with Bex talking
    const { session, listen, goTo, waitOnTheBed, shown } = newGame()
    listen()

    // 2. Do one thing: play the job
    goTo(DOORMAT)
    goTo(GATE)
    listen()
    goTo(FRONT_DOOR)
    goTo(PRINTER)
    session.choosePlastic('ASA')
    listen()
    waitOnTheBed()
    goTo(PRINTER)
    listen()
    goTo(DOORMAT)
    goTo(GATE)
    listen()
    goTo(HIGH_STREET)

    // 3. Check: the gate is open, you were paid, and you are out
    expect(gateIsOpen(shown().save)).toBe(true)
    expect(shown().save.cash).toBe(27)
    expect(shown().isOut).toBe(true)
  })

  it('lets the click be heard before anyone speaks', () => {
    // 1. Set up: at the gate with the handle
    const onFit = vi.fn()
    const { session, pass, shown } = atTheGateWithTheHandle({ onFit })
    expect(shown().hint).toBe('Fit the handle')

    // 2. Do one thing: fit it
    session.pressA()
    const straightAway = shown().line
    pass(CLICK_PAUSE + 0.1)

    // 3. Check: one click at once, and the words only after the pause
    expect(onFit).toHaveBeenCalledTimes(1)
    expect(straightAway).toBeNull()
    expect(shown().line?.words).toBe('Click. It fits.')
  })
})

describe('the clock', () => {
  it('goes at two village minutes a second, and stops while someone talks or Controls is open', () => {
    // 1. Set up: Bex is still talking
    const { session, pass, listen, shown } = newGame()
    const start = shown().save.minute
    pass(5)
    const talking = shown().save.minute - start

    // 2. Do one thing: ten seconds of standing about, then five with Controls open
    listen()
    pass(10.1)
    const standing = shown().save.minute - start
    session.openControls()
    pass(5)

    // 3. Check: 0, then 20, then still 20
    expect([talking, standing, shown().save.minute - start]).toEqual([0, 10 * CLOCK_SPEED, 10 * CLOCK_SPEED])
  })

  it('runs fast on the bed, and stands you up when the printer beeps', () => {
    // 1. Set up: a 40 minute print has started, and you sit down
    const { session, pass, listen, goTo, shown } = newGame()
    listen()
    goTo(DOORMAT)
    goTo(GATE)
    listen()
    goTo(FRONT_DOOR)
    goTo(PRINTER)
    session.choosePlastic('ASA')
    listen()
    goTo(BED)
    listen()
    expect(shown().isSitting).toBe(true)
    const { minute, printers } = shown().save
    const doneAt = minute + printers[0]!.job!.left

    // 2. Do one thing: sit for a second, which is 45 minutes
    pass(1)

    // 3. Check: it stopped on the minute the print finished, and you are up
    expect(BED_SPEED).toBeGreaterThan(40)
    expect(shown().save.minute).toBe(doneAt)
    expect(shown().isSitting).toBe(false)
    expect(shown().line).not.toBeNull()
  })

  it('does not jump when you come back to the app', () => {
    // 1. Set up: standing about
    const { session, listen, shown } = newGame()
    listen()
    const before = shown().save.minute

    // 2. Do one thing: one frame that lasted an hour
    session.tick(3600)

    // 3. Check: no time has gone by in the village
    expect(shown().save.minute).toBe(before)
  })
})

describe('the buttons', () => {
  it('keeps your save, the clock and the speech when the phone is turned, and lets go of the arrows', () => {
    // 1. Set up: walking right, with Bex’s words up
    const { session, pass, shown } = newGame()
    session.hold('pad', 'right')
    pass(0.5)
    const before = shown()

    // 2. Do one thing: turn the phone, which lets go, and then hear Bex out
    session.letGo()
    const turned = shown()
    while (shown().line)
      session.pressA()
    pass(1)

    // 3. Check: the very same picture, and you have not walked off
    expect(turned).toBe(before)
    expect(shown().at).toEqual(before.at)
  })

  it('does not walk you off with a press you made while someone was talking', () => {
    // 1. Set up: Bex is talking, and an arrow is pressed and let go
    const { session, pass, listen, shown } = newGame()
    const { at } = shown()
    session.hold('pad', 'left')
    session.hold('pad', null)
    pass(0.1)

    // 2. Do one thing: hear Bex out
    listen()
    pass(1)

    // 3. Check: you have not moved
    expect(shown().at).toEqual(at)
  })

  it('waits for the next tile when A is pressed part way to it', () => {
    // 1. Set up: one step from the pot plant, walking towards it
    const { session, pass, listen, goTo, shown } = newGame()
    listen()
    goTo({ x: 2, y: 9 })
    session.hold('pad', 'left')
    pass(0.05)
    expect(session.walker.isMoving).toBe(true)

    // 2. Do one thing: press A in the middle of the step
    session.pressA()
    session.hold('pad', null)
    const partWay = shown().line
    pass(0.5)

    // 3. Check: nothing until you arrived, then the plant
    expect(partWay).toBeNull()
    expect(shown().at).toEqual({ x: 1, y: 9 })
    expect(shown().line).not.toBeNull()
  })

  it('backs out of one thing at a time with B, and opens the notebook when nothing is open', () => {
    // 1. Set up: choosing a plastic, with Controls opened on top
    const { session, listen, goTo, shown } = newGame()
    listen()
    goTo(DOORMAT)
    goTo(GATE)
    listen()
    goTo(FRONT_DOOR)
    goTo(PRINTER)
    session.openControls()
    const seen = [shown().panel]

    // 2. Do one thing: press B three times
    for (let press = 0; press < 3; press++) {
      session.pressB()
      seen.push(shown().panel)
    }

    // 3. Check: Controls, back to the plastics, then nothing, then the notebook
    expect(seen).toEqual(['controls', 'plastic', null, null])
    expect(shown().line?.words).toContain('Gate handle')
  })

  it('closes what is open with Android’s Back, and says when there is nothing left to close', () => {
    // 1. Set up: Controls is open
    const { session, listen } = newGame()
    listen()
    session.openControls()

    // 2. Do one thing: go back twice
    const did = [session.goBack(), session.goBack()]

    // 3. Check: the first closed Controls, and the second leaves it to the phone
    expect(did).toEqual([true, false])
  })
})

describe('the end of the lane', () => {
  it('lets you stay with everything you have done, or start the morning again', () => {
    // 1. Set up: out on the high street
    const { session, pass, listen, goTo, shown } = atTheGateWithTheHandle()
    session.pressA()
    pass(1)
    listen()
    goTo(HIGH_STREET)
    expect(shown().isOut).toBe(true)

    // 2. Do one thing: stay, and then start again
    session.stayHere()
    const stayed = shown()
    session.startAgain()

    // 3. Check: staying kept the open gate, and starting again shut it
    expect([stayed.isOut, gateIsOpen(stayed.save)]).toEqual([false, true])
    expect([shown().room, shown().save.cash, gateIsOpen(shown().save)]).toEqual(['room', 22, false])
  })
})
