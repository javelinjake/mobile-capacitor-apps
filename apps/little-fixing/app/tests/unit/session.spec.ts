import { gateIsOpen, lines } from '@ld/little-fixing-core'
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

  it('stops while you choose a plastic, and on the card at the end of the lane', () => {
    // 1. Set up: the plastic page is open
    const { session, pass, listen, goTo, waitOnTheBed, shown } = newGame()
    listen()
    goTo(DOORMAT)
    goTo(GATE)
    listen()
    goTo(FRONT_DOOR)
    goTo(PRINTER)
    const choosing = shown().save.minute
    pass(5)
    const chose = shown().save.minute

    // 2. Do one thing: play on to the high street, and stand on the card
    session.choosePlastic('ASA')
    listen()
    waitOnTheBed()
    goTo(PRINTER)
    listen()
    goTo(DOORMAT)
    goTo(GATE)
    pass(1)
    listen()
    goTo(HIGH_STREET)
    const out = shown().save.minute
    pass(5)

    // 3. Check: neither moved
    expect(shown().isOut).toBe(true)
    expect([chose, shown().save.minute]).toEqual([choosing, out])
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

  it('finishes a walk you tapped when the phone is turned, and drops it when the app goes away', () => {
    // 1. Set up: the same tap across the room in two games, one step into the walk
    const games = [newGame(), newGame()] as const
    const to = { x: 9, y: 8 }
    for (const { session, pass, listen } of games) {
      listen()
      session.tap(to)
      pass(0.2)
    }

    // 2. Do one thing: turn one phone, and take a call on the other
    games[0].session.letGo()
    games[1].session.stop()
    for (const { pass } of games)
      pass(4)

    // 3. Check: the first got there, and the second stopped on the next tile
    expect(games[0].shown().at).toEqual(to)
    expect(games[1].shown().at).not.toEqual(to)
    expect(games[1].session.walker.isMoving).toBe(false)
  })

  it('moves the talk on when you tap the village, and does not walk there', () => {
    // 1. Set up: Bex is on her first line
    const { session, pass, shown } = newGame()
    const { at, line } = shown()

    // 2. Do one thing: tap the floor
    session.tap({ x: 9, y: 8 })
    pass(1)

    // 3. Check: her second line, and you have not moved
    expect(shown().line).not.toBeNull()
    expect(shown().line).not.toBe(line)
    expect(shown().at).toEqual(at)
  })

  it('shows the little A only when there is something to press, and you are free to press it', () => {
    // 1. Set up: facing nothing, once Bex is done
    const { session, listen, goTo } = newGame()
    const talking = session.canPress
    listen()
    const facingNothing = session.canPress

    // 2. Do one thing: go and look at the plant, then hear about it
    goTo({ x: 0, y: 9 })
    const reading = session.canPress
    listen()

    // 3. Check: only at the end
    expect([talking, facingNothing, reading, session.canPress]).toEqual([false, false, false, true])
  })

  it('does not walk you off with an arrow you tried while Controls was open', () => {
    // 1. Set up: an arrow is held as Controls opens
    const { session, pass, listen, shown } = newGame()
    listen()
    session.hold('pad', 'left')
    pass(0.05)
    session.openControls()
    pass(1)
    const { at } = shown()

    // 2. Do one thing: press another one there and let go, then close Controls with B
    session.hold('pad', 'up')
    session.hold('pad', null)
    pass(0.1)
    session.pressB()
    pass(1)

    // 3. Check: you finished the step you were on, and took no other
    expect([shown().at, session.walker.isMoving]).toEqual([at, false])
  })

  it('walks on with an arrow you never let go of, once Controls is closed', () => {
    // 1. Set up: one thumb holds left, and the other opens Controls
    const { session, pass, listen, shown } = newGame()
    listen()
    session.hold('pad', 'left')
    pass(0.05)
    session.openControls()
    pass(0.5)
    const { at } = shown()

    // 2. Do one thing: close it with the first thumb still down
    session.closeControls()
    pass(0.5)

    // 3. Check: still walking left
    expect(shown().at.x).toBeLessThan(at.x)
  })

  it('lets go of everything when the app goes away', () => {
    // 1. Set up: a held arrow, and an A waiting for the next tile
    const { session, pass, listen, goTo, shown } = newGame()
    listen()
    goTo({ x: 2, y: 9 })
    session.hold('pad', 'left')
    pass(0.05)
    session.pressA()

    // 2. Do one thing: the app goes away
    session.stop()
    pass(1)

    // 3. Check: you finish the step beside the plant, and nothing is said about it
    expect([shown().at, shown().line]).toEqual([{ x: 1, y: 9 }, null])
  })

  it('will not open Controls before the click has been heard', () => {
    // 1. Set up: the handle has just gone in
    const { session, pass, shown } = atTheGateWithTheHandle()
    session.pressA()

    // 2. Do one thing: press Controls
    session.openControls()
    const early = shown().panel
    pass(CLICK_PAUSE + 0.1)

    // 3. Check: not yet, and the words came when they should
    expect(early).toBeNull()
    expect(shown().line?.words).toBe('Click. It fits.')
  })

  it('will not open Controls half way through a door', () => {
    // 1. Set up: just stepping out of the front door
    const { session, pass, listen, shown } = newGame()
    listen()
    session.tap(DOORMAT)
    for (let frame = 0; frame < 600 && session.dark === 0; frame++)
      pass(1 / 60)

    // 2. Do one thing: press Controls
    session.openControls()
    const inTheDoor = shown().panel
    pass(1)

    // 3. Check: nothing, and you are outside as if you had not
    expect(inTheDoor).toBeNull()
    expect([shown().room, session.dark]).toEqual(['garden', 0])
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

  it.each([0, 3, 6, 9])('turns first and then presses, when you do both in the same step, %s frames apart', (frames) => {
    // 1. Set up: walking right along the front of the printer
    const { session, pass, listen, goTo, shown } = newGame()
    listen()
    goTo({ x: 5, y: 1 })
    session.hold('pad', 'right')
    pass(0.2)
    expect([shown().at, session.walker.isMoving]).toEqual([{ x: 7, y: 1 }, true])

    // 2. Do one thing: steer up, and press A before the step is over
    session.hold('pad', 'up')
    for (let frame = 0; frame < frames; frame++)
      pass(1 / 60)
    expect(session.walker.isMoving).toBe(true)
    session.pressA()
    pass(0.5)

    // 3. Check: you face the printer, and hear about it
    expect([shown().at, shown().facing]).toEqual([{ x: 7, y: 1 }, 'up'])
    expect(shown().line).toEqual(lines.printerFirst[0])
  })

  it('presses once when A comes during the last step of a walk you tapped', () => {
    // 1. Set up: tap the printer, and walk to the last step
    const { session, pass, listen, shown } = newGame()
    listen()
    session.tap(PRINTER)
    for (let frame = 0; frame < 600 && !(shown().at.x === 7 && shown().at.y === 1); frame++)
      pass(1 / 60)
    expect(session.walker.isMoving).toBe(true)

    // 2. Do one thing: press A as well
    session.pressA()
    pass(1)

    // 3. Check: the line about the printer is up, and was not skipped by a second press
    expect(shown().line).toEqual(lines.printerFirst[0])
  })

  it('forgets that press when there is nothing on the next tile', () => {
    // 1. Set up: three steps from the pot plant, with left held down
    const { session, pass, listen, goTo, shown } = newGame()
    listen()
    goTo({ x: 4, y: 9 })
    session.hold('pad', 'left')
    pass(0.05)

    // 2. Do one thing: press A in the middle of the first step, and walk on to the plant
    session.pressA()
    pass(1.5)

    // 3. Check: you are at the plant, and nobody has said a word
    expect(shown().at).toEqual({ x: 1, y: 9 })
    expect([shown().hint, shown().line]).toEqual(['Look at the plant', null])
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
  it('goes back one thing at a time: the question, then the card, then the phone', () => {
    // 1. Set up: out on the high street, being asked whether to start again
    const { session, pass, listen, goTo, shown } = atTheGateWithTheHandle()
    session.pressA()
    pass(1)
    listen()
    goTo(HIGH_STREET)
    session.askAgain()
    const seen = [[shown().isOut, shown().isAskingAgain]]

    // 2. Do one thing: press Back three times
    const did = [1, 2, 3].map(() => {
      const closed = session.goBack()
      seen.push([shown().isOut, shown().isAskingAgain])
      return closed
    })

    // 3. Check: one at a time, and the third is the phone’s
    expect(seen).toEqual([[true, true], [true, false], [false, false], [false, false]])
    expect(did).toEqual([true, true, false])
  })

  it.each(['pressA', 'pressB'] as const)('closes the card with %s, but never answers the question for you with A', (press) => {
    // 1. Set up: out on the high street
    const { session, pass, listen, goTo, shown } = atTheGateWithTheHandle()
    session.pressA()
    pass(1)
    listen()
    goTo(HIGH_STREET)
    session.askAgain()
    session.pressA()
    const stillAsking = shown().isOut && shown().isAskingAgain
    session.goBack()

    // 2. Do one thing: press it
    session[press]()

    // 3. Check: the question waited, and the card is gone with the gate still open
    expect(stillAsking).toBe(true)
    expect([shown().isOut, gateIsOpen(shown().save)]).toEqual([false, true])
  })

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
