import type { PlasticId, Save, Tile } from '@ld/little-fixing-core'
import type { Kept } from '@/game/kept'
import type { Session } from '@/game/session'
import type { SessionOptions } from '@/game/shown'
import { measured, printJob, village } from '@ld/little-fixing-core'
import { createSession } from '@/game/session'
import { newGame as firstMorning } from '@/game/store'

export const PRINTER: Tile = { x: 7, y: 0 }
export const STAIRS_DOWN: Tile = { x: 5, y: 10 }
export const STAIRS_UP: Tile = { x: 5, y: -1 }
export const INSIDE_THE_FRONT_DOOR: Tile = { x: 5, y: 7 }
export const BED: Tile = { x: 1, y: 3 }
export const FRONT_DOOR: Tile = { x: 13, y: 6 }
export const GATE: Tile = { x: 13, y: 11 }
export const HIGH_STREET: Tile = { x: 25, y: 13 }

const FRAME = 1 / 60

/** A game with no screen, no sound and no luck in it, and the few things a test does to one. */
export function newGame(options: Partial<SessionOptions> = {}) {
  return playerOf(createSession(firstMorning(1), { village, roll: () => 0.5, onFit: () => {}, ...options }))
}

/** A game with this much already done in it, standing here. */
export function gameFrom(patch: Partial<Save>, here: Kept['here'], options: Partial<SessionOptions> = {}) {
  const fresh = firstMorning(1)
  const save = { ...fresh.save, ...patch, seen: ['first-morning', ...(patch.seen ?? [])] }
  return playerOf(createSession({ ...fresh, save, here }, { village, roll: () => 0.5, onFit: () => {}, ...options }))
}

/** All of these mended, long ago, except the ones after `but`. */
export function mendedBut(...but: string[]): Save['fitted'] {
  return Object.fromEntries(village.parts.filter(({ id }) => !but.includes(id)).map(({ id, plastic, pieces = 1 }) => [id, { day: 1, plastic, pieces }]))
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
  /** From your bedroom, down the stairs and out into the garden. */
  function goOut() {
    goTo(STAIRS_DOWN)
    goTo(INSIDE_THE_FRONT_DOOR)
  }
  /** From the garden, in and up to your bedroom. */
  function goUp() {
    goTo(FRONT_DOOR)
    goTo(STAIRS_UP)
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
  /** Everything the callipers do, all at once, on the page that is open. */
  function measure() {
    const { page } = session.getShown()
    if (page?.kind !== 'measure')
      throw new Error('There is nothing to measure here')
    session.act(save => measured(save, page.part))
  }
  /** Chooses a plastic on the printer's page. */
  function print(plastic: PlasticId, part = 'gate-handle') {
    const { page } = session.getShown()
    if (page?.kind !== 'printer')
      throw new Error('You are not at a printer')
    session.act(save => printJob(village, save, page.printer, part, plastic, page.bench))
  }
  return { session, pass, listen, goTo, goOut, goUp, waitOnTheBed, waitUntil, measure, print, shown: session.getShown }
}

/** A game where the handle is printed and in your pocket, and you are standing at the gate. */
export function atTheGateWithTheHandle(options: Partial<SessionOptions> = {}) {
  return bringTheHandle(newGame(options))
}

export function bringTheHandle(game: ReturnType<typeof playerOf>, plastic: PlasticId = 'ASA') {
  game.listen()
  game.goOut()
  game.goTo(GATE)
  game.measure()
  game.listen()
  game.goUp()
  game.goTo(PRINTER)
  game.print(plastic)
  game.listen()
  game.waitOnTheBed()
  game.goTo(PRINTER)
  game.listen()
  game.goOut()
  // Walked rather than tapped: a tap on the gate would fit the handle by itself.
  game.session.hold('test', 'down')
  game.pass(1.5)
  game.session.hold('test', null)
  return game
}
