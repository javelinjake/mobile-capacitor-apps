import type { PlasticId, Tile } from '@ld/little-fixing-core'
import type { Session, SessionOptions } from '@/game/session'
import { village } from '@ld/little-fixing-core'
import { createSession } from '@/game/session'

export const PRINTER: Tile = { x: 7, y: 0 }
export const DOORMAT: Tile = { x: 5, y: 10 }
export const BED: Tile = { x: 1, y: 3 }
export const FRONT_DOOR: Tile = { x: 13, y: 6 }
export const GATE: Tile = { x: 13, y: 11 }
export const HIGH_STREET: Tile = { x: 25, y: 13 }

const FRAME = 1 / 60

/** A game with no screen, no sound and no luck in it, and the few things a test does to one. */
export function newGame(options: Partial<SessionOptions> = {}) {
  return playerOf(createSession({ village, roll: () => 0.5, onFit: () => {}, ...options }))
}

/** The same few things, done to a game that is already there. */
export function playerOf(session: Session) {
  /** Lets this many seconds go by, a frame at a time, as Phaser would. */
  function pass(seconds: number) {
    for (let frame = 0; frame < Math.round(seconds / FRAME); frame++)
      session.tick(FRAME)
  }
  /** Presses A until nobody is talking. */
  function listen() {
    const heard: string[] = []
    for (let line = session.getShown().line; line; line = session.getShown().line) {
      heard.push(line.words)
      session.pressA()
    }
    return heard
  }
  /** Taps a tile, and waits for the walk and any door on the way. */
  function goTo(tile: Tile) {
    session.tap(tile)
    pass(6)
  }
  /** Sits on the bed until the printer beeps. */
  function waitOnTheBed() {
    goTo(BED)
    listen()
    pass(1.5)
    return listen()
  }
  /** Lets the clock run, from wherever you are, to this minute of the village's day. */
  function waitUntil(minute: number) {
    for (let frame = 0; frame < 60 * 600 && session.getShown().save.minute < minute; frame++)
      session.tick(FRAME)
  }
  return { session, pass, listen, goTo, waitOnTheBed, waitUntil, shown: session.getShown }
}

/** A game where the handle is printed and in your pocket, and you are standing at the gate. */
export function atTheGateWithTheHandle(options: Partial<SessionOptions> = {}) {
  return bringTheHandle(newGame(options))
}

export function bringTheHandle(game: ReturnType<typeof playerOf>, plastic: PlasticId = 'ASA') {
  game.listen()
  game.goTo(DOORMAT)
  game.goTo(GATE)
  game.listen()
  game.goTo(FRONT_DOOR)
  game.goTo(PRINTER)
  game.session.choosePlastic(plastic)
  game.listen()
  game.waitOnTheBed()
  game.goTo(PRINTER)
  game.listen()
  game.goTo(DOORMAT)
  // Walked rather than tapped: a tap on the gate would fit the handle by itself.
  game.session.hold('test', 'down')
  game.pass(1.5)
  game.session.hold('test', null)
  return game
}
