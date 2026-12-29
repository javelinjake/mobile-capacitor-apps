import type { Person, Weekend } from '@ld/mudfest-core'
import type { Crowd } from './crowd'
import type { Tracks } from './tracks'
import { CREW, KIT, onStage, raining, STAGE } from '@ld/mudfest-core'
import { MOST_PEOPLE, POSE } from './crowd'
import { PALETTE } from './palette'
import { BAND_SPOTS, DECK } from './showstage'
import { slideAt } from './stalls'

/** Two hats to a crew, four to a band. */
const HELPERS = CREW.count * 2
const BAND = BAND_SPOTS.length
const MOST_CROWD = MOST_PEOPLE - HELPERS - BAND
const TURN = Math.PI * 2

function nearer(from: number, to: number, much: number) {
  const turn = ((to - from) % TURN + TURN * 1.5) % TURN - Math.PI
  return from + turn * much
}

/**
 * Puts everybody in the rules on the screen. The rules move people thirty times a second and the screen draws more often
 * than that, so each is drawn part-way between where they were and where they are.
 */
export class Actors {
  private readonly was = new Float32Array(MOST_PEOPLE * 2)
  private readonly is = new Float32Array(MOST_PEOPLE * 2)
  private readonly faces = new Float32Array(MOST_PEOPLE)
  private readonly steps = new Float32Array(MOST_PEOPLE)
  private readonly walks = new Float32Array(MOST_PEOPLE)
  private readonly dances = new Float32Array(MOST_PEOPLE)
  private readonly prints = new Float32Array(MOST_PEOPLE)
  private readonly drawnX = new Float32Array(MOST_PEOPLE)
  private readonly drawnY = new Float32Array(MOST_PEOPLE)
  private readonly drawnHeight = new Float32Array(MOST_PEOPLE)
  private readonly clouds: number[] = []
  private hoods = 0
  private hats = 0
  private dressed = -1

  constructor(private readonly crowd: Crowd, private readonly tracks: Tracks) {}

  /** Straight to where everybody is, for a field that has just been put on show. */
  reset(w: Weekend) {
    this.remember(w)
    this.was.set(this.is)
    this.hoods = raining(w) && w.phase === 'live' ? 1 : 0
    this.hats = w.marks.includes('hats') ? 1 : 0
    this.dances.fill(0)
    this.walks.fill(0)
    this.dress(w)
  }

  /** After each step of the rules. */
  remember(w: Weekend) {
    this.was.set(this.is)
    for (let i = 0; i < Math.min(MOST_CROWD, w.people.length); i++) {
      const { x, y } = w.people[i]!
      this.is[i * 2] = x
      this.is[i * 2 + 1] = y
    }
    for (let i = 0; i < HELPERS; i++) {
      const { x, y } = w.crews[Math.floor(i / 2)]!
      this.is[(MOST_CROWD + i) * 2] = x + (i % 2 ? 0.2 : -0.2)
      this.is[(MOST_CROWD + i) * 2 + 1] = y + (i % 2 ? 0.1 : -0.1)
    }
  }

  /** What everybody is wearing, which goes by who they are and never changes. */
  private dress(w: Weekend) {
    const { coats, skins, hair, wellies } = PALETTE
    const wears = this.crowd.wears
    for (let i = 0; i < MOST_PEOPLE; i++)
      wears.setXYZW(i, (i * 7 + w.seed) % coats.length, (i * 5 + Math.floor(i / 3)) % skins.length, (i * 11 + Math.floor(i / 5)) % hair.length, (i * 3 + Math.floor(i / 7)) % wellies.length)
    for (let i = 0; i < HELPERS; i++)
      wears.setX(MOST_CROWD + i, 3)
    this.dressed = -1
    wears.needsUpdate = true
  }

  /** The band changes clothes with the band. */
  private dressBand(band: number) {
    if (band === this.dressed)
      return
    this.dressed = band
    const { coats, skins, hair } = PALETTE
    for (let i = 0; i < BAND; i++)
      this.crowd.wears.setXYZW(MOST_CROWD + HELPERS + i, (band * 2 + (band % 3 ? 0 : i)) % coats.length, (band + i * 2) % skins.length, (band * 3 + i * 5) % hair.length, 5)
    this.crowd.wears.needsUpdate = true
  }

  /** Where somebody was last drawn, for a hand to hang over them. */
  placeOf = (person: number): readonly [number, number, number] => [this.drawnX[person] ?? 0, this.drawnHeight[person] ?? 0, this.drawnY[person] ?? 0]

  /** `between` is how far the screen is from the last step of the rules to the next, 0 to 1. */
  update(w: Weekend, between: number, dt: number, height: (x: number, y: number) => number, moves: boolean) {
    const live = w.phase === 'live'
    const rain = live && raining(w)
    this.hoods += ((rain ? 1 : 0) - this.hoods) * Math.min(1, dt * 1.6)
    this.hats += ((w.marks.includes('hats') ? 1 : 0) - this.hats) * Math.min(1, dt * 2)
    const show = onStage(w)
    const beat = live && show.on ? 0.45 + Math.min(1, show.pull) * 0.55 : 0
    this.clouds.length = 0
    const count = Math.min(MOST_CROWD, w.people.length)
    for (let i = 0; i < MOST_CROWD; i++) {
      const person = i < count ? w.people[i]! : undefined
      if (!live || !person || !person.in || person.gone)
        this.hide(i)
      else
        this.person(w, i, person, between, dt, height, beat, moves)
    }
    for (let i = 0; i < HELPERS; i++)
      this.helper(w, i, between, dt, height)
    for (let i = 0; i < BAND; i++)
      this.player(i, live && show.on && show.band ? w.bill[show.slot]! : -1, moves)
    this.crowd.setClouds(this.clouds)
    this.crowd.show(MOST_PEOPLE)
  }

  private hide(i: number) {
    this.crowd.place.setXYZW(i, 0, -90, 0, 0)
  }

  private person(w: Weekend, i: number, person: Person, between: number, dt: number, height: (x: number, y: number) => number, beat: number, moves: boolean) {
    let x = this.was[i * 2]! + (this.is[i * 2]! - this.was[i * 2]!) * between
    let y = this.was[i * 2 + 1]! + (this.is[i * 2 + 1]! - this.was[i * 2 + 1]!) * between
    // From the top of the slide to the bottom is a jump, not a walk.
    if (Math.abs(this.is[i * 2 + 1]! - this.was[i * 2 + 1]!) > 1) {
      x = this.is[i * 2]!
      y = this.is[i * 2 + 1]!
    }
    let high = height(x, y)
    if (w.boards[Math.floor(y) * 15 + Math.floor(x)])
      high = 0.06
    let pose: number = POSE.up
    let face = Math.atan2(person.dx, person.dy)
    const watching = person.to === STAGE && !person.moving && beat > 0
    if (person.ride > 0) {
      const stall = w.stalls.find(({ id }) => id === person.to)
      if (stall) {
        pose = POSE.slide
        face = 0
        const [up, along] = slideAt(person.ride ** 1.5)
        x = stall.gx + 1 + (x < stall.gx + 1 ? -0.48 : 0.48)
        y = stall.gy + KIT.slide.h / 2 + along
        high = up + 0.02
      }
    }
    else if (person.flop > 0) {
      pose = POSE.flop
      high += Math.sin(Math.min(1, person.flop) * Math.PI) * 0.12
      this.tracks.press(x, y, Math.atan2(person.dy, person.dx), 0.42, 0.3, 0.5, 0.45)
    }
    else if (person.stuck > 0) {
      pose = POSE.stuck
      face = Math.sin(i) * 0.7
    }
    else if (watching || (person.to === STAGE && !person.moving)) {
      face = Math.PI + Math.sin(i * 3.1) * 0.35
    }
    else if (person.queued && !person.moving) {
      const stall = w.stalls.find(({ id }) => id === person.to)
      face = stall ? Math.atan2(stall.gx + 1 - x, stall.gy + (stall.type === 'slide' ? 1 : 0) - y) : face
    }
    this.faces[i] = nearer(this.faces[i]!, face, Math.min(1, dt * 9))
    const went = person.moving ? Math.hypot(this.is[i * 2]! - this.was[i * 2]!, this.is[i * 2 + 1]! - this.was[i * 2 + 1]!) * 30 : 0
    const walk = this.walks[i]! + (Math.min(1, went * 0.9) - this.walks[i]!) * Math.min(1, dt * 8)
    this.walks[i] = walk
    this.steps[i] = this.steps[i]! + went * dt * 8.5
    this.press(i, person, x, y, went * dt)
    // People having a bad time do not dance much.
    const fun = watching ? beat * (0.25 + person.mood * 0.9) : person.glad > 20 ? 0.4 : 0
    const dance = this.dances[i]! + ((moves ? fun : fun * 0.3) - this.dances[i]!) * Math.min(1, dt * 3)
    this.dances[i] = dance
    this.drawnX[i] = x
    this.drawnY[i] = y
    this.drawnHeight[i] = high
    this.crowd.place.setXYZW(i, x, high, y, this.faces[i]!)
    this.crowd.doing.setXYZW(i, this.steps[i]!, walk, pose === POSE.up ? dance : 0, pose)
    this.crowd.look.setXYZW(i, person.muck, i % 9 === 0 ? 0 : this.hoods, i % 7 === 0 ? 1 : this.hats, i)
    if (person.mood < 0.36 && this.clouds.length < 180)
      this.clouds.push(x, high + 1.12, y)
  }

  /** A footprint every so often. */
  private press(i: number, person: Person, x: number, y: number, went: number) {
    this.prints[i] = this.prints[i]! + went
    if (this.prints[i]! < 0.24)
      return
    this.prints[i] = 0
    const side = i % 2 ? 0.06 : -0.06
    this.tracks.press(x - person.dy * side, y + person.dx * side, Math.atan2(person.dy, person.dx), 0.17, 0.1, 0.55)
  }

  private helper(w: Weekend, i: number, between: number, dt: number, height: (x: number, y: number) => number) {
    const slot = MOST_CROWD + i
    const crew = w.crews[Math.floor(i / 2)]!
    const x = this.was[slot * 2]! + (this.is[slot * 2]! - this.was[slot * 2]!) * between
    const y = this.was[slot * 2 + 1]! + (this.is[slot * 2 + 1]! - this.was[slot * 2 + 1]!) * between
    const dx = this.is[slot * 2]! - this.was[slot * 2]!
    const dy = this.is[slot * 2 + 1]! - this.was[slot * 2 + 1]!
    const went = Math.hypot(dx, dy) * 30
    const working = crew.job > 0 && crew.path.length === 0
    const face = went > 0.05 ? Math.atan2(dx, dy) : working ? (i % 2 ? -1.6 : 1.6) : 0.2
    this.faces[slot] = nearer(this.faces[slot]!, face, Math.min(1, dt * 9))
    this.steps[slot] = this.steps[slot]! + went * dt * 8
    this.crowd.place.setXYZW(slot, x, height(x, y), y, this.faces[slot]!)
    this.crowd.doing.setXYZW(slot, this.steps[slot]!, went > 0.05 ? 1 : 0, working ? 0.75 : 0, POSE.up)
    this.crowd.look.setXYZW(slot, 0.12, 0, 1, 1)
  }

  private player(i: number, band: number, moves: boolean) {
    const slot = MOST_CROWD + HELPERS + i
    if (band < 0) {
      this.hide(slot)
      return
    }
    this.dressBand(band)
    const [x, y] = BAND_SPOTS[i]!
    this.crowd.place.setXYZW(slot, x, DECK + 0.07, y, i === 1 ? 0.3 : i === 2 ? -0.3 : 0)
    this.crowd.doing.setXYZW(slot, 0, 0, moves ? 0.9 : 0.2, POSE.up)
    this.crowd.look.setXYZW(slot, 0, 0, (band + i) % 4 === 0 ? 1 : 0, band + i)
  }
}
