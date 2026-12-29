import type { FieldEvent, KitType, Weekend } from '@ld/mudfest-core'
import type { Group, Mesh } from 'three'
import type { Look, Picture, WorldOptions } from './picture'
import type { RouteEnd } from './route'
import type { Insets, Shot } from './view'
import { bladeOf, FIELDS, onStage, raining, TRACTOR } from '@ld/mudfest-core'
import { Group as Holder, NeutralToneMapping, PCFShadowMap, Scene, Vector3, WebGLRenderer } from 'three'
import { Actors } from './actors'
import { Boards } from './boards'
import { Crowd } from './crowd'
import { Grass } from './grass'
import { Ground } from './ground'
import { GroundBake } from './ground-bake'
import { KitModels } from './kit-models'
import { mudMaterial, TractorModel } from './machines'
import { Marks } from './marks'
import { createClods, createNoise } from './noise'
import { PALETTE } from './palette'
import { Particles } from './particles'
import { Rain } from './rain'
import { createRiver } from './river'
import { Route } from './route'
import { createMaterials } from './shapes'
import { createShared } from './shared'
import { ShowStage } from './showstage'
import { Signs } from './signs'
import { Sky } from './sky'
import { createDome } from './skydome'
import { surroundings } from './surround'
import { takeThumbs } from './thumbs'
import { Tracks } from './tracks'
import { View } from './view'

/** The most pixels drawn for each of the screen's own points, each way. */
const MAX_PIXEL_RATIO = { full: 2, less: 1.4 }
/** How far the hill leans, in radians: enough to see, and nobody rolls off it. */
const HILL = 0.105
/** Beats a second. */
const TEMPO = 2.1

/**
 * The festival in 3D. It is handed a weekend and draws it; it decides nothing. Nothing about the graphics is remade while a
 * day is on: the drawing buffer changes size only with the screen, and every shader is built before the first frame.
 */
export class World implements Picture {
  readonly renderer: WebGLRenderer
  readonly view = new View()
  private readonly scene = new Scene()
  private readonly field = new Holder()
  private readonly noise = createNoise()
  private readonly clods = createClods()
  private readonly shared = createShared(this.noise, this.clods)
  private readonly materials = createMaterials(this.shared)
  private readonly mud = mudMaterial(this.shared)
  private readonly tracks = new Tracks()
  private readonly bake: GroundBake
  private readonly ground: Ground
  private readonly grass: Grass
  private readonly crowd: Crowd
  private readonly actors: Actors
  private readonly boards: Boards
  private readonly kit: KitModels
  private readonly tractor: TractorModel
  private readonly stage: ShowStage
  private readonly signs = new Signs()
  private readonly route = new Route()
  private readonly particles = new Particles()
  private readonly rain: Rain
  private readonly sky: Sky
  private readonly dome: Mesh
  private readonly marks: Marks
  private around: Group | null = null
  private river: Group | null = null
  private weekend: Weekend | null = null
  private fieldShown = -1
  private tilt = 0
  private rainShown = 0
  private grid = 0
  private building = false
  private drawing: { line: readonly (readonly [number, number])[], end: RouteEnd } | null = null
  private lastTractor = [0, 0]
  /** How far the tractor has gone since it last threw mud up. */
  private churned = 0
  private sign = 'Mudfest'
  /** Pictures of everything there is to buy, once it is ready to draw. */
  thumbs: Partial<Record<KitType, string>> = {}
  private readonly spare = new Vector3()

  constructor(canvas: HTMLCanvasElement, private options: WorldOptions) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, MAX_PIXEL_RATIO[options.sharpness ?? 'full']))
    this.renderer.toneMapping = NeutralToneMapping
    this.renderer.toneMappingExposure = 1.12
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = PCFShadowMap
    this.renderer.shadowMap.autoUpdate = false

    this.bake = new GroundBake(this.shared, this.tracks.target)
    this.ground = new Ground(this.shared)
    this.grass = new Grass(this.shared)
    this.crowd = new Crowd(this.shared)
    this.actors = new Actors(this.crowd, this.tracks)
    this.boards = new Boards(this.materials)
    this.kit = new KitModels(this.materials, this.mud)
    this.tractor = new TractorModel(this.materials, this.mud)
    this.stage = new ShowStage(this.shared, this.materials)
    this.marks = new Marks(this.materials)
    this.rain = new Rain(this.shared)
    this.sky = new Sky(this.scene, this.shared)
    this.dome = createDome(this.shared)

    this.field.add(this.ground.mesh, this.grass.mesh, this.boards.planks, this.boards.wellies, this.kit.group, this.tractor.group, this.stage.group, this.crowd.group, this.marks.group, this.signs.group, this.route.group, this.particles.mesh)
    this.scene.add(this.dome, this.field, this.rain.lines)
  }

  /** Puts a weekend on show. The world keeps hold of it and reads it every frame. */
  setWeekend(w: Weekend) {
    this.weekend = w
    if (w.field !== this.fieldShown)
      this.buildField(w)
    this.bake.reset()
    this.tracks.clear()
    this.kit.clear()
    this.kit.update(w, 0, 0, false, true)
    this.actors.reset(w)
    this.particles.clear()
    this.marks.clear()
    this.rainShown = w.phase === 'live' && raining(w) ? 1 : 0
    this.lastTractor = [w.tractor.x, w.tractor.y]
  }

  private buildField(w: Weekend) {
    this.fieldShown = w.field
    for (const old of [this.around, this.river]) {
      if (old)
        this.drop(old)
    }
    this.around = surroundings(w.field, this.materials)
    this.river = createRiver(w.field, this.shared, this.materials)
    this.field.add(this.around)
    if (this.river)
      this.field.add(this.river)
    this.tilt = FIELDS[w.field].slope > 0 ? HILL : 0
    // Leans about its middle, the stage end up.
    this.field.rotation.x = this.tilt
    this.field.position.set(0, 10 * Math.sin(this.tilt), 10 - 10 * Math.cos(this.tilt))
    this.kit.changed = true
  }

  private drop(group: Group) {
    this.field.remove(group)
    group.traverse((child) => {
      if ('geometry' in child)
        (child as Mesh).geometry.dispose()
    })
  }

  setOptions(options: Partial<WorldOptions>) {
    this.options = { ...this.options, ...options }
  }

  setSize(width: number, height: number) {
    this.renderer.setSize(width, height, false)
    this.view.setSize(width, height)
  }

  setInsets(insets: Insets) {
    this.view.setInsets(insets)
  }

  setShot(shot: Shot, cut = false) {
    this.building = shot === 'build'
    this.view.setShot(shot, cut)
  }

  /** The line being drawn for the tractor, or null. */
  setLine(line: readonly (readonly [number, number])[] | null, end: RouteEnd = 'heap') {
    this.drawing = line ? { line, end } : null
  }

  showGhost(type: KitType, gx: number, gy: number, fits: boolean) {
    this.kit.showGhost(type, gx, gy, fits)
  }

  hideGhost() {
    this.kit.hideGhost()
  }

  /** Two fingers on the field: how much further apart they are, how far their middle has moved, and where it is. */
  pinch(by: number, dx: number, dy: number, px: number, py: number) {
    this.view.pinch(by, dx, dy, px, py)
  }

  resetZoom() {
    this.view.resetZoom()
  }

  /** What the sign over the stage says while nobody is on. */
  setSign(words: string) {
    this.sign = words
  }

  /** The place on the field under a point on the screen. */
  fieldAt(px: number, py: number): [number, number] {
    return this.view.fieldAt(px, py, this.tilt)
  }

  /** Where a place on the field is on the screen, `high` squares up. */
  screenAt(x: number, y: number, high = 0): [number, number] {
    return this.view.screenAt(this.field.localToWorld(this.spare.set(x, high, y)))
  }

  /** How many squares up the field a sign's picture looks to be from the job it stands over. */
  get signsAbove() {
    return 1.1
  }

  /** After every step of the rules, so the screen can glide between one and the next. */
  stepped() {
    if (this.weekend)
      this.actors.remember(this.weekend)
  }

  /** Something happened: throw the right things in the air. */
  happened(event: FieldEvent) {
    const { particles, tracks } = this
    const { mud, mudLight, hedge, hedgeLight, chip, white, yellow, bunting } = PALETTE
    switch (event.kind) {
      case 'pop':
        particles.mud(event.x, 0.15, event.y, 0.5 + Math.min(event.run, 6) * 0.14)
        tracks.press(event.x, event.y, 0, 0.5, 0.5, 0.9, 0.2)
        if (event.wellie)
          particles.burst(event.x, 0.4, event.y, { count: 1, colours: [PALETTE.red], out: 0.4, up: 4.6, size: 0.13, lasts: 1.4 })
        if (event.run >= 3)
          particles.burst(event.x, 0.9, event.y, { count: 8 + event.run * 3, colours: bunting, out: 1.6, up: 3.4, size: 0.05, falls: 5, drag: 1.2, lasts: 1.6 })
        break
      case 'flop':
        particles.mud(event.x, 0.1, event.y, 0.9)
        break
      case 'ride':
        particles.mud(event.x, 0.25, event.y - 0.4, 0.9, [0, 1.2])
        break
      case 'splat':
        particles.mud(event.x, 0.05, event.y, event.amount)
        tracks.press(event.x, event.y, 0, 0.5, 0.5, 0.8, 0.35)
        break
      case 'splosh':
        particles.burst(event.x, 1.1, event.y - 0.4, { count: 30 + Math.round(event.amount * 12), colours: [mud, mudLight], out: 1.9, up: 3.6, size: 0.1, spread: 0.6 })
        this.kit.splosh(event.stall)
        this.view.bump(0.06 + event.amount * 0.015)
        break
      case 'tip':
        particles.burst(event.x, 0.4, event.y, { count: 14 + Math.round(event.amount * 11), colours: event.gone ? [mud, hedge, hedgeLight, mudLight] : [mud, mudLight], out: 1.3 + event.amount * 0.12, up: 2.5 + event.amount * 0.2, size: 0.09, spread: 0.35 })
        this.view.bump(0.03 + event.amount * 0.014)
        break
      case 'served':
        particles.burst(event.x, 1.05, event.y - 0.4, { count: 2, colours: [chip], out: 0.25, up: 2.2, size: 0.045, lasts: 0.6 })
        break
      case 'full':
        particles.burst(event.x, 1.3, event.y - 0.6, { count: 10, colours: [hedgeLight], out: 0.5, up: 0.7, size: 0.13, falls: -0.6, drag: 1.4, lasts: 1.8 })
        break
      case 'done':
        particles.burst(event.x, 0.8, event.y, { count: 14, colours: [white, yellow], out: 1.1, up: 2.8, size: 0.05, falls: 6 })
        break
      default:
    }
  }

  /** A shower of paper over the front of the stage. */
  confetti() {
    for (const x of [4.2, 7.5, 10.8])
      this.particles.burst(x, 3.6, 3, { count: 46, colours: PALETTE.bunting, out: 2.4, up: 4.2, size: 0.055, falls: 2.6, drag: 1.1, lasts: 3.2, towards: [0, 1.6], spread: 0.5 })
  }

  render({ now, dt, between }: Look) {
    const w = this.weekend
    if (!w)
      return
    const moves = !this.options.reducedMotion
    const live = w.phase === 'live'
    const t = live ? w.t : w.phase === 'night' ? 200 : -20
    const show = onStage(w)
    const { shared } = this
    shared.uTime.value = now
    shared.uWet.value = w.wet
    if (live && show.on)
      shared.uBeat.value += dt * TEMPO
    this.rainShown += ((live && raining(w) ? 1 : 0) - this.rainShown) * Math.min(1, dt * 0.9)
    shared.uRain.value = this.rainShown
    this.rain.set(this.rainShown * (this.options.lessRain ? 0.22 : 1))
    if (this.sky.update(t, this.rainShown, this.view.far))
      this.renderer.shadowMap.needsUpdate = true
    this.crowd.setSun(shared.uSun.value)

    this.grid += ((this.building ? 1 : 0) - this.grid) * Math.min(1, dt * 6)
    this.ground.setGrid(this.grid)

    const height = (x: number, y: number) => this.bake.heightAt(x, y)
    this.driveTractor(w, dt, now, height)
    this.actors.update(w, live ? between : 1, dt, height, moves)
    this.tracks.update(this.renderer, now)
    this.bake.update(this.renderer, w, now)
    this.boards.update(w, height)
    this.kit.update(w, dt, now, moves, false, shared.uNight.value)
    if (this.kit.changed) {
      this.kit.changed = false
      this.renderer.shadowMap.needsUpdate = true
    }
    const name = show.band && show.on ? show.band.name : this.sign
    this.stage.setName(name, show.on)
    this.stage.update(now, live && show.on ? 0.5 + Math.min(1, show.pull) * 0.5 : 0, shared.uNight.value, moves)
    this.marks.update(w, now, moves)
    this.particles.update(Math.min(dt, 0.05), height)
    this.view.update(now, dt, moves)
    const gate = this.around?.getObjectByName('gate')
    if (gate)
      gate.visible = !this.view.isLow
    this.signs.group.visible = live && w.asking < 0
    this.signs.update(w, now, Math.min(1.25, this.view.squaresPerPixel() * 44), moves, this.actors.placeOf)
    this.showLine(w, height)
    this.route.update(now)
    this.dome.position.copy(this.view.camera.position)
    this.renderer.render(this.scene, this.view.camera)
  }

  private driveTractor(w: Weekend, dt: number, now: number, height: (x: number, y: number) => number) {
    const { tractor } = w
    const [lastX, lastY] = this.lastTractor as [number, number]
    // Eases after the rules rather than drawing between two steps of them: a tractor is heavy.
    const ease = Math.min(1, dt * 16)
    const x = lastX + (tractor.x - lastX) * ease
    const y = lastY + (tractor.y - lastY) * ease
    const moved = Math.hypot(x - lastX, y - lastY)
    this.lastTractor = [x, y]
    this.tractor.update({ ...tractor, x, y }, height(x, y) * 0.5, moved, dt, now, tractor.path.length === 0)
    if (moved < 0.002)
      return
    const cos = Math.cos(tractor.angle)
    const sin = Math.sin(tractor.angle)
    for (const side of [-0.36, 0.36])
      this.tracks.press(x - cos * 0.4 - sin * side, y - sin * 0.4 + cos * side, tractor.angle, 0.16, 0.2, 0.3)
    if (!tractor.ploughing)
      return
    const [bx, by] = bladeOf(w)
    this.tracks.press(bx, by, tractor.angle, 0.4, TRACTOR.blade, 0, 0.6)
    this.churned += moved
    if (this.churned > 0.22 && tractor.load > 0.3) {
      this.churned = 0
      this.particles.mud(bx + cos * 0.2, 0.1, by + sin * 0.2, Math.min(0.7, tractor.load * 0.15), [cos * 1.1, sin * 1.1])
    }
  }

  private showLine(w: Weekend, height: (x: number, y: number) => number) {
    if (this.drawing) {
      this.route.show(this.drawing.line, this.drawing.end, TRACTOR.blade, height)
      return
    }
    const { path } = w.tractor
    const left: [number, number][] = [[w.tractor.x, w.tractor.y]]
    for (let i = 0; i < path.length; i += 2)
      left.push([path[i]!, path[i + 1]!])
    this.route.show(w.phase === 'live' ? left : [], 'heap', TRACTOR.blade * 0.8, height, 0.4)
  }

  /** Builds every shader, so the first frame of anything costs no more than the hundredth. */
  async prepare() {
    this.renderer.shadowMap.needsUpdate = true
    await this.renderer.compileAsync(this.scene, this.view.camera)
    this.thumbs = takeThumbs(this.renderer, this.materials, this.mud)
  }

  /** What the last frame cost, for the playtest tools. */
  get cost() {
    const { calls, triangles } = this.renderer.info.render
    return { calls, triangles }
  }

  dispose() {
    for (const old of [this.around, this.river]) {
      if (old)
        this.drop(old)
    }
    for (const part of [this.bake, this.tracks, this.ground, this.grass, this.crowd, this.boards, this.kit, this.stage, this.signs, this.route, this.particles, this.rain])
      part.dispose()
    this.marks.clear()
    for (const material of [this.materials.solid, this.materials.lit, this.mud])
      material.dispose()
    this.noise.dispose()
    this.clods.dispose()
    this.renderer.dispose()
  }
}
