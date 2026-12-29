import type { FilmOptions, Moment, Shot } from '@ld/brick-car-core'
import type { GameView } from './game-view'
import type { WorldFrame } from '@/lib/sim/drive-world'
import { FILM, filmAt, planShots } from '@ld/brick-car-core'
import * as THREE from 'three'

interface Kept {
  time: number
  frame: WorldFrame
}

/** A crash or a jump, with every tick around it, ready to be watched from anywhere. */
export interface Footage {
  moment: Moment
  frames: Kept[]
}

type Happened = Omit<Moment, 'from' | 'to'>

/**
 * Remembers the last couple of seconds at full detail, and when something worth watching happens keeps them, and the
 * second after. Only the best of a run is kept: a harder hit takes the place of a softer one.
 */
export class MomentKeeper {
  private readonly recent: Kept[] = []
  private filming: { happened: Happened, frames: Kept[], until: number } | null = null
  best: Footage | null = null

  push(time: number, frame: WorldFrame) {
    this.recent.push({ time, frame })
    while (this.recent[0]!.time < time - FILM.before)
      this.recent.shift()
    if (!this.filming)
      return
    this.filming.frames.push({ time, frame })
    if (time >= this.filming.until)
      this.finish()
  }

  mark(happened: Happened) {
    if (this.filming) {
      // The same crash still going on: a harder knock in it is the one to look at.
      if (happened.kind === this.filming.happened.kind && happened.strength > this.filming.happened.strength * 1.3)
        Object.assign(this.filming, { happened, until: happened.at + FILM.after })
      return
    }
    if (this.best && happened.strength < this.best.moment.strength)
      return
    this.filming = { happened, frames: [...this.recent], until: happened.at + FILM.after }
  }

  /** Stop here, with whatever there is: the run is over. */
  finish(): Footage | null {
    if (this.filming && this.filming.frames.length > 2) {
      const { happened, frames } = this.filming
      this.best = { moment: { ...happened, from: frames[0]!.time, to: frames.at(-1)!.time }, frames }
    }
    this.filming = null
    return this.best
  }

  clear() {
    this.recent.length = 0
    this.filming = null
    this.best = null
  }
}

/** Plays the film of a moment in the same place it happened, from several sides, in slow motion. */
export class Film {
  private readonly shots: Shot[]
  private seconds = 0
  private shot = -1
  private readonly look = new THREE.Vector3()

  constructor(private readonly view: GameView, private readonly footage: { moment: Moment, showAt: (time: number) => void }, options: FilmOptions, private readonly onCut: (index: number, count: number) => void) {
    this.shots = planShots(footage.moment, options)
  }

  /** Draw the next moment of it. False once it is over. */
  advance(dt: number): boolean {
    const now = filmAt(this.shots, this.seconds)
    this.seconds += dt
    if (!now)
      return false
    this.footage.showAt(now.time)
    const { camera } = this.view
    const car = this.view.cars[0]!.root.position
    // The car leads, but the place it happened stays in the picture.
    const point = this.footage.moment.point
    const wanted = new THREE.Vector3(car.x * 0.75 + point[0] * 0.25, car.y * 0.75 + point[1] * 0.25, car.z * 0.75 + point[2] * 0.25)
    if (now.index !== this.shot) {
      this.shot = now.index
      this.look.copy(wanted)
      this.onCut(now.index, this.shots.length)
    }
    else {
      this.look.lerp(wanted, 1 - Math.exp(-dt * 6))
    }
    camera.position.set(...now.eye)
    if (camera.fov !== now.fov) {
      camera.fov = now.fov
      camera.updateProjectionMatrix()
    }
    camera.lookAt(this.look)
    this.view.render()
    return true
  }
}

/** Put everything where it was at a time, blended between the two ticks either side. */
export function showAt(view: GameView, frames: readonly Kept[], time: number) {
  let after = frames.findIndex(kept => kept.time > time)
  if (after < 0)
    after = frames.length - 1
  const [from, to] = [frames[Math.max(0, after - 1)]!, frames[after]!]
  const span = to.time - from.time
  view.pose(from.frame, to.frame, span > 0 ? Math.min(1, Math.max(0, (time - from.time) / span)) : 1)
}
